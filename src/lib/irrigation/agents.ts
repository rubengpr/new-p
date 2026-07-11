import type {
  AgencyPersistence,
  Clock,
  IdGenerator,
  NotificationProvider,
  WeatherProvider,
} from '@/lib/irrigation/contracts'
import { createPlan } from '@/lib/irrigation/routing'
import {
  aggregateDecision,
  analyzeParcel,
  assertSafeOperationalLanguage,
  decideIrrigation,
} from '@/lib/irrigation/rules'
import type {
  AgencyPlan,
  AgencyRun,
  ExecutionCommit,
  ExistingAlert,
  ManagerReview,
  NotificationMessage,
  NotificationResult,
  ParcelAnalysis,
  ParcelSnapshot,
  Recommendation,
  RecommendationAction,
  TechnicianContext,
  TraceStep,
  WeatherForecast,
  Workflow,
} from '@/lib/irrigation/types'

export class FarmManager {
  constructor(private readonly ids: IdGenerator) {}

  plan(request: string): AgencyPlan {
    return createPlan(request, this.ids)
  }

  review(input: {
    workflow: Workflow
    parcelCount: number
    recommendations: Recommendation[]
    failedAgents: string[]
    summaryAvailable: boolean
  }): ManagerReview {
    const reasons = input.failedAgents.map(
      (agent) => `El agente ${agent} no produjo un resultado utilizable.`,
    )

    if (input.workflow === 'alerts_summary') {
      if (!input.summaryAvailable) {
        reasons.push('No se obtuvo un resumen verificable de alertas.')
      }
    } else {
      if (input.recommendations.length !== input.parcelCount) {
        reasons.push('No existe una recomendación por cada parcela analizada.')
      }

      for (const result of input.recommendations) {
        if (
          result.evidence.length === 0 ||
          result.explanation.trim() === '' ||
          result.nextStep.trim() === ''
        ) {
          reasons.push(
            `El resultado de ${result.parcelName} no incluye evidencia, explicación y siguiente paso.`,
          )
        }
      }
    }

    return {
      status: reasons.length === 0 ? 'approved' : 'insufficient',
      reasons,
    }
  }
}

export class ParcelAnalyst {
  analyze(
    parcel: ParcelSnapshot,
    workflow: Exclude<Workflow, 'alerts_summary'>,
  ): ParcelAnalysis {
    return analyzeParcel(parcel, {
      requirePreviousReading: workflow === 'sensor_diagnosis',
    })
  }
}

export class WeatherAnalyst {
  constructor(private readonly provider: WeatherProvider) {}

  async analyze(context: TechnicianContext): Promise<WeatherForecast[]> {
    const forecasts = await this.provider.getForecast({
      farmId: context.farm.id,
      location: context.farm.location,
      parcelIds: context.farm.parcels.map((parcel) => parcel.id),
    })
    const allowedIds = new Set(context.farm.parcels.map((parcel) => parcel.id))
    return forecasts.filter((forecast) => allowedIds.has(forecast.parcelId))
  }
}

export class IrrigationSpecialist {
  decide(input: {
    parcel: ParcelSnapshot
    analysis: ParcelAnalysis
    forecast?: WeatherForecast
    rainThresholdMm: number
    reviewAt: string
    workflow: Exclude<Workflow, 'alerts_summary'>
  }): Recommendation {
    const result = decideIrrigation(input)
    assertSafeOperationalLanguage([result.explanation, result.nextStep])
    return result
  }
}

export type OperationsPrepared = {
  actions: RecommendationAction[]
  messages: NotificationMessage[]
}

export class OperationsAgent {
  constructor(
    private readonly persistence: AgencyPersistence,
    private readonly notifier: NotificationProvider,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  async summarize(farmId: string): Promise<{
    alerts: ExistingAlert[]
    finalDecision: ReturnType<typeof aggregateDecision>
  }> {
    const alerts = await this.persistence.listAlerts(farmId)
    return {
      alerts,
      finalDecision: aggregateDecision(alerts.map((alert) => alert.decision)),
    }
  }

  prepare(input: {
    runId: string
    recipient: string
    recommendations: Recommendation[]
  }): OperationsPrepared {
    const createdAt = this.clock.now().toISOString()
    const actions = input.recommendations.map((result) => ({
      id: this.ids.create(),
      runId: input.runId,
      parcelId: result.parcelId,
      decision: result.decision,
      status: result.decision === 'no_regar' ? 'completed' : 'pending',
      explanation: result.explanation,
      nextStep: result.nextStep,
      confidence: result.confidence,
      scheduledFor: result.scheduledReviewAt,
      createdAt,
    })) satisfies RecommendationAction[]
    const messages = input.recommendations
      .filter((result) => result.decision !== 'no_regar')
      .map((result) => ({
        id: this.ids.create(),
        runId: input.runId,
        recipient: input.recipient,
        parcelId: result.parcelId,
        parcelName: result.parcelName,
        decision: result.decision,
        confidence: result.confidence,
        evidence: result.evidence,
        explanation: result.explanation,
        nextStep: result.nextStep,
      })) satisfies NotificationMessage[]

    for (const message of messages) {
      assertSafeOperationalLanguage([message.explanation, message.nextStep])
    }

    return { actions, messages }
  }

  async finalize(input: {
    run: AgencyRun
    steps: TraceStep[]
    operationStep: TraceStep
    prepared: OperationsPrepared
  }): Promise<{
    run: AgencyRun
    step: TraceStep
    results: NotificationResult[]
  }> {
    const execution: ExecutionCommit = {
      run: input.run,
      steps: [...input.steps, input.operationStep],
      actions: input.prepared.actions,
      notifications: input.prepared.messages.map((message) => ({
        ...message,
        status: 'pending' as const,
      })),
    }
    await this.persistence.commitExecution(execution)

    const results: NotificationResult[] = []
    for (const message of input.prepared.messages) {
      try {
        results.push(await this.notifier.send(message))
      } catch {
        results.push({
          notificationId: message.id,
          parcelId: message.parcelId,
          status: 'failed',
        })
      }
    }

    const completedAt = this.clock.now()
    const startedAt = new Date(input.operationStep.startedAt)
    const failed = results.some((result) => result.status === 'failed')
    const step: TraceStep = {
      ...input.operationStep,
      output: {
        ...input.operationStep.output,
        notificationResults: results,
      },
      status: failed ? 'failed' : input.operationStep.status,
      completedAt: completedAt.toISOString(),
      latencyMs: Math.max(0, completedAt.getTime() - startedAt.getTime()),
    }
    const run: AgencyRun = {
      ...input.run,
      status: failed ? 'failed' : input.run.status,
      completedAt: completedAt.toISOString(),
      latencyMs: Math.max(
        0,
        completedAt.getTime() - new Date(input.run.startedAt).getTime(),
      ),
    }

    await this.persistence.completeOperations({
      run,
      step,
      notificationResults: results,
    })
    return { run, step, results }
  }
}

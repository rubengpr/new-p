import {
  FarmManager,
  IrrigationSpecialist,
  OperationsAgent,
  ParcelAnalyst,
  WeatherAnalyst,
} from '@/lib/irrigation/agents'
import type {
  AgencyPersistence,
  Clock,
  IdGenerator,
  NotificationProvider,
  PlanningProvider,
  WeatherProvider,
} from '@/lib/irrigation/contracts'
import {
  aggregateDecision,
  assertSafeOperationalLanguage,
} from '@/lib/irrigation/rules'
import { createProvidedPlan } from '@/lib/irrigation/routing'
import type {
  AgentName,
  AgencyExecution,
  AgencyRun,
  Evidence,
  Recommendation,
  TraceStep,
  WeatherForecast,
} from '@/lib/irrigation/types'

const COST_BY_AGENT: Record<AgentName, number> = {
  farm_manager: 0.0004,
  parcel_analyst: 0.0002,
  weather_analyst: 0.0003,
  irrigation_specialist: 0.0003,
  operations_agent: 0.0002,
}

export class RunContextNotFoundError extends Error {}

type StepResult<T> = {
  value: T | null
  step: TraceStep
}

export type AgencyDependencies = {
  persistence: AgencyPersistence
  weather: WeatherProvider
  notifications: NotificationProvider
  planning?: PlanningProvider
  clock?: Clock
  ids?: IdGenerator
}

const systemClock: Clock = { now: () => new Date() }
const randomIds: IdGenerator = { create: () => crypto.randomUUID() }

function toOutput(value: unknown): Record<string, unknown> {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return { ...value }
  }
  return { result: value }
}

export class AgencyService {
  private readonly persistence: AgencyPersistence
  private readonly clock: Clock
  private readonly ids: IdGenerator
  private readonly manager: FarmManager
  private readonly planning?: PlanningProvider
  private readonly parcelAnalyst = new ParcelAnalyst()
  private readonly weatherAnalyst: WeatherAnalyst
  private readonly irrigationSpecialist = new IrrigationSpecialist()
  private readonly operations: OperationsAgent

  constructor(dependencies: AgencyDependencies) {
    this.persistence = dependencies.persistence
    this.clock = dependencies.clock ?? systemClock
    this.ids = dependencies.ids ?? randomIds
    this.manager = new FarmManager(this.ids)
    this.planning = dependencies.planning
    this.weatherAnalyst = new WeatherAnalyst(dependencies.weather)
    this.operations = new OperationsAgent(
      dependencies.persistence,
      dependencies.notifications,
      this.clock,
      this.ids,
    )
  }

  async execute(input: {
    userId: string
    request: string
    parcelId?: string
  }): Promise<AgencyExecution> {
    const context = await this.persistence.loadContext({
      userId: input.userId,
      parcelId: input.parcelId,
    })
    if (!context) {
      throw new RunContextNotFoundError('Run context not found')
    }

    const startedAt = this.clock.now()
    let runId = this.ids.create()
    const planning = await this.plan(input.request, runId)
    const plan = planning.plan
    const managerStepId = plan.steps[0].id
    let run: AgencyRun = {
      id: runId,
      userId: input.userId,
      farmId: context.farm.id,
      request: input.request,
      workflow: plan.workflow,
      plan: plan.steps,
      status: 'running',
      finalDecision: null,
      review: null,
      startedAt: startedAt.toISOString(),
      completedAt: null,
      latencyMs: null,
      estimatedCost: 0,
    }
    runId = await this.persistence.createRun(run)
    run = { ...run, id: runId }

    const steps: TraceStep[] = [
      {
        id: managerStepId,
        runId,
        agent: 'farm_manager',
        parentStepId: null,
        input: { request: input.request, parcelId: input.parcelId },
        output: {
          workflow: plan.workflow,
          plan: plan.steps,
          planningSource: planning.source,
          planningSummary: planning.summary,
        },
        evidence: [],
        status: 'completed',
        startedAt: startedAt.toISOString(),
        completedAt: this.clock.now().toISOString(),
        latencyMs: Math.max(
          0,
          this.clock.now().getTime() - startedAt.getTime(),
        ),
        estimatedCost: COST_BY_AGENT.farm_manager,
      },
    ]
    const recommendations: Recommendation[] = []
    const failedAgents: string[] = []

    try {
      if (plan.workflow === 'alerts_summary') {
        const operationStartedAt = this.clock.now()
        const summary = await this.operations.summarize(context.farm.id)
        const reviewResult = await this.runStep({
          runId,
          agent: 'farm_manager',
          parentStepId: managerStepId,
          input: { workflow: plan.workflow, alertCount: summary.alerts.length },
          evidence: summary.alerts.map((alert) => ({
            code: 'existing_alert',
            label: alert.parcelName,
            value: alert.decision,
            source: 'recorded_action',
          })),
          task: () =>
            this.manager.review({
              workflow: plan.workflow,
              parcelCount: 0,
              recommendations: [],
              failedAgents,
              summaryAvailable: Array.isArray(summary.alerts),
            }),
        })
        steps.push(reviewResult.step)
        const review = reviewResult.value ?? {
          status: 'insufficient' as const,
          reasons: ['El manager no pudo revisar el resumen.'],
        }
        run = {
          ...run,
          review,
          finalDecision:
            review.status === 'approved'
              ? (summary.finalDecision ?? 'no_regar')
              : 'escalar',
          status: review.status === 'approved' ? 'completed' : 'insufficient',
        }
        const operationStep = this.runningOperationsStep({
          runId,
          parentStepId: managerStepId,
          startedAt: operationStartedAt,
          input: { workflow: plan.workflow },
          output: { alerts: summary.alerts },
          evidence: reviewResult.step.evidence,
          status: review.status === 'approved' ? 'completed' : 'insufficient',
        })
        const finalized = await this.operations.finalize({
          run: this.withCost(run, [...steps, operationStep]),
          steps,
          operationStep,
          prepared: { actions: [], messages: [] },
        })
        return {
          run: finalized.run,
          steps: [...steps, finalized.step],
          recommendations,
          actions: [],
          notificationResults: finalized.results,
        }
      }

      const analysisWorkflow =
        plan.workflow === 'sensor_diagnosis'
          ? 'sensor_diagnosis'
          : 'full_analysis'
      let forecasts: WeatherForecast[] = []
      if (plan.workflow === 'full_analysis') {
        const weather = await this.runStep({
          runId,
          agent: 'weather_analyst',
          parentStepId: managerStepId,
          input: {
            farmId: context.farm.id,
            location: context.farm.location,
            parcelIds: context.farm.parcels.map((parcel) => parcel.id),
          },
          evidence: [],
          task: () => this.weatherAnalyst.analyze(context),
        })
        steps.push(weather.step)
        if (weather.value) {
          forecasts = weather.value
          weather.step.evidence = forecasts.flatMap(
            (forecast) => forecast.evidence,
          )
        } else {
          failedAgents.push('weather_analyst')
        }
      }

      for (const parcel of context.farm.parcels) {
        const analysis = await this.runStep({
          runId,
          agent: 'parcel_analyst',
          parentStepId: managerStepId,
          input: { parcel, workflow: plan.workflow },
          evidence: [],
          task: () => this.parcelAnalyst.analyze(parcel, analysisWorkflow),
        })
        steps.push(analysis.step)
        if (!analysis.value) {
          failedAgents.push(`parcel_analyst:${parcel.id}`)
          continue
        }
        const parcelAnalysis = analysis.value
        analysis.step.evidence = parcelAnalysis.evidence

        const reviewAt = new Date(
          this.clock.now().getTime() +
            context.farm.policy.reviewDelayMinutes * 60_000,
        ).toISOString()
        const forecast = forecasts.find(
          (candidate) => candidate.parcelId === parcel.id,
        )
        const decision = await this.runStep({
          runId,
          agent: 'irrigation_specialist',
          parentStepId: managerStepId,
          input: {
            parcelId: parcel.id,
            analysis: parcelAnalysis,
            forecast,
            policy: context.farm.policy,
          },
          evidence: parcelAnalysis.evidence,
          task: () =>
            this.irrigationSpecialist.decide({
              parcel,
              analysis: parcelAnalysis,
              forecast,
              rainThresholdMm: context.farm.policy.rainThresholdMm,
              reviewAt,
              workflow: analysisWorkflow,
            }),
        })
        steps.push(decision.step)
        if (decision.value) {
          recommendations.push(decision.value)
          decision.step.evidence = decision.value.evidence
        } else {
          failedAgents.push(`irrigation_specialist:${parcel.id}`)
        }
      }

      const managerReview = await this.runStep({
        runId,
        agent: 'farm_manager',
        parentStepId: managerStepId,
        input: {
          workflow: plan.workflow,
          recommendationCount: recommendations.length,
        },
        evidence: recommendations.flatMap((result) => result.evidence),
        task: () =>
          this.manager.review({
            workflow: plan.workflow,
            parcelCount: context.farm.parcels.length,
            recommendations,
            failedAgents,
            summaryAvailable: false,
          }),
      })
      steps.push(managerReview.step)
      const review = managerReview.value ?? {
        status: 'insufficient' as const,
        reasons: ['El manager no pudo revisar los resultados.'],
      }
      run = {
        ...run,
        review,
        finalDecision:
          review.status === 'approved'
            ? aggregateDecision(
                recommendations.map((result) => result.decision),
              )
            : 'escalar',
        status: review.status === 'approved' ? 'completed' : 'insufficient',
      }

      const operationStartedAt = this.clock.now()
      const prepared =
        review.status === 'approved'
          ? this.operations.prepare({
              runId,
              recipient: context.email,
              recommendations,
            })
          : { actions: [], messages: [] }
      const operationStep = this.runningOperationsStep({
        runId,
        parentStepId: managerStepId,
        startedAt: operationStartedAt,
        input: {
          workflow: plan.workflow,
          recommendationCount: recommendations.length,
        },
        output: {
          actionIds: prepared.actions.map((action) => action.id),
          notificationIds: prepared.messages.map((message) => message.id),
          safetyBoundary:
            'La actuación registra y comunica una recomendación; no controla infraestructura física.',
        },
        evidence: recommendations.flatMap((result) => result.evidence),
        status: review.status === 'approved' ? 'completed' : 'insufficient',
      })
      const finalized = await this.operations.finalize({
        run: this.withCost(run, [...steps, operationStep]),
        steps,
        operationStep,
        prepared,
      })
      return {
        run: finalized.run,
        steps: [...steps, finalized.step],
        recommendations,
        actions: prepared.actions,
        notificationResults: finalized.results,
      }
    } catch {
      const failedAt = this.clock.now()
      run = {
        ...this.withCost(run, steps),
        status: 'failed',
        completedAt: failedAt.toISOString(),
        latencyMs: Math.max(0, failedAt.getTime() - startedAt.getTime()),
      }
      await this.persistence.failRun(run, steps)
      throw new Error('Agency execution failed')
    }
  }

  getRun(runId: string, userId: string) {
    return this.persistence.getExecutionForUser(runId, userId)
  }

  private async plan(request: string, sessionId: string) {
    if (this.planning) {
      try {
        const proposal = await this.planning.plan({ request, sessionId })
        assertSafeOperationalLanguage([
          proposal.summary,
          ...proposal.steps.map((step) => step.objective),
        ])
        return {
          plan: createProvidedPlan(proposal.steps, this.ids),
          source: this.planning.source,
          summary: proposal.summary,
        }
      } catch {
        // Provider planning is optional. Deterministic routing remains safe.
      }
    }

    return {
      plan: this.manager.plan(request),
      source: 'deterministic_fallback',
      summary: 'safe_deterministic_routing',
    }
  }

  private async runStep<T>(input: {
    runId: string
    agent: AgentName
    parentStepId: string | null
    input: Record<string, unknown>
    evidence: Evidence[]
    task: () => T | Promise<T>
  }): Promise<StepResult<T>> {
    const id = this.ids.create()
    const startedAt = this.clock.now()
    try {
      const value = await input.task()
      const completedAt = this.clock.now()
      return {
        value,
        step: {
          id,
          runId: input.runId,
          agent: input.agent,
          parentStepId: input.parentStepId,
          input: input.input,
          output: toOutput(value),
          evidence: input.evidence,
          status: 'completed',
          startedAt: startedAt.toISOString(),
          completedAt: completedAt.toISOString(),
          latencyMs: Math.max(0, completedAt.getTime() - startedAt.getTime()),
          estimatedCost: COST_BY_AGENT[input.agent],
        },
      }
    } catch {
      const completedAt = this.clock.now()
      return {
        value: null,
        step: {
          id,
          runId: input.runId,
          agent: input.agent,
          parentStepId: input.parentStepId,
          input: input.input,
          output: { error: 'Agent execution failed' },
          evidence: input.evidence,
          status: 'failed',
          startedAt: startedAt.toISOString(),
          completedAt: completedAt.toISOString(),
          latencyMs: Math.max(0, completedAt.getTime() - startedAt.getTime()),
          estimatedCost: COST_BY_AGENT[input.agent],
        },
      }
    }
  }

  private runningOperationsStep(input: {
    runId: string
    parentStepId: string
    startedAt: Date
    input: Record<string, unknown>
    output: Record<string, unknown>
    evidence: Evidence[]
    status: 'completed' | 'insufficient'
  }): TraceStep {
    return {
      id: this.ids.create(),
      runId: input.runId,
      agent: 'operations_agent',
      parentStepId: input.parentStepId,
      input: input.input,
      output: input.output,
      evidence: input.evidence,
      status: input.status,
      startedAt: input.startedAt.toISOString(),
      completedAt: null,
      latencyMs: null,
      estimatedCost: COST_BY_AGENT.operations_agent,
    }
  }

  private withCost(run: AgencyRun, steps: TraceStep[]): AgencyRun {
    return {
      ...run,
      estimatedCost: steps.reduce(
        (total, step) => total + step.estimatedCost,
        0,
      ),
    }
  }
}

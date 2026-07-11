import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  AgencyPersistence,
  OperationsCompletion,
  RunContextQuery,
} from '@/lib/irrigation/contracts'
import type {
  AgencyPlanStep,
  AgencyRun,
  Evidence,
  ExecutionCommit,
  ExistingAlert,
  NotificationResult,
  RecommendationAction,
  StoredExecution,
  TechnicianContext,
  TraceStatus,
  TraceStep,
  Workflow,
} from '@/lib/irrigation/types'
import { getUserAccess } from '@/lib/db/access'
import { throwDatabaseError } from '@/lib/db/errors'
import { createClient } from '@/lib/supabase/server'
import type { Json, Tables } from '@/types/database'

const SHARED_POLICY = { rainThresholdMm: 5, reviewDelayMinutes: 360 }

function record(value: Json | null): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function records(value: Json | null): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) =>
    typeof item === 'object' && item !== null && !Array.isArray(item)
      ? [item as unknown as Record<string, unknown>]
      : [],
  )
}

function numberOrNull(value: number | string | null): number | null {
  if (value === null) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function databaseStepStatus(status: TraceStatus) {
  return status === 'insufficient' ? 'failed' : status
}

function databaseRunStatus(status: AgencyRun['status']) {
  return status === 'insufficient' ? 'failed' : status
}

function inferWorkflow(plan: AgencyPlanStep[]): Workflow {
  const agents = new Set(plan.map((step) => step.agent))
  if (!agents.has('parcel_analyst')) return 'alerts_summary'
  return agents.has('weather_analyst') ? 'full_analysis' : 'sensor_diagnosis'
}

function toEvidence(value: Json): Evidence[] {
  return records(value).map((item) => ({
    code: typeof item.code === 'string' ? item.code : 'evidence',
    label: typeof item.label === 'string' ? item.label : 'Evidencia',
    value: typeof item.value === 'string' ? item.value : '',
    source: typeof item.source === 'string' ? item.source : undefined,
  }))
}

function toPlan(value: Json): AgencyPlanStep[] {
  return records(value)
    .filter(
      (item) =>
        typeof item.id === 'string' &&
        typeof item.agent === 'string' &&
        typeof item.objective === 'string',
    )
    .map((item) => ({
      id: item.id as string,
      agent: item.agent as AgencyPlanStep['agent'],
      objective: item.objective as string,
      parentPlanStepId:
        typeof item.parentPlanStepId === 'string'
          ? item.parentPlanStepId
          : null,
    }))
}

function mapRun(row: Tables<'runs'>): AgencyRun {
  const plan = toPlan(row.plan)
  return {
    id: row.id,
    userId: row.user_id,
    farmId: row.farm_id,
    request: row.request,
    workflow: inferWorkflow(plan),
    plan,
    status: row.status === 'pending' ? 'running' : row.status,
    finalDecision: row.final_decision,
    review: null,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    latencyMs: row.latency_ms,
    estimatedCost: numberOrNull(row.estimated_cost) ?? 0,
  }
}

function mapStep(row: Tables<'run_steps'>): TraceStep {
  return {
    id: row.id,
    runId: row.run_id,
    agent: row.agent,
    parentStepId: row.parent_step_id,
    input: record(row.input),
    output: record(row.output),
    evidence: toEvidence(row.evidence),
    status: row.status,
    startedAt: row.started_at ?? row.created_at,
    completedAt: row.completed_at,
    latencyMs: row.latency_ms,
    estimatedCost: numberOrNull(row.estimated_cost) ?? 0,
  }
}

function mapAction(
  row: Tables<'actions'>,
  steps: TraceStep[],
): RecommendationAction {
  const specialist = steps.find(
    (step) =>
      step.agent === 'irrigation_specialist' &&
      step.output.parcelId === row.parcel_id,
  )
  return {
    id: row.id,
    runId: row.run_id,
    parcelId: row.parcel_id,
    decision: row.type,
    status: row.status,
    explanation: row.explanation,
    nextStep:
      typeof specialist?.output.nextStep === 'string'
        ? specialist.output.nextStep
        : 'Revisar la recomendación registrada.',
    confidence: numberOrNull(row.confidence) ?? 0,
    scheduledFor: row.scheduled_for,
    createdAt: row.created_at,
  }
}

export class SupabaseAgencyPersistence implements AgencyPersistence {
  async loadContext(query: RunContextQuery): Promise<TechnicianContext | null> {
    const client = await createClient()
    const access = await getUserAccess()
    if (access.user.id !== query.userId || !access.user.email) return null

    const [farmResult, parcelsResult] = await Promise.all([
      client.from('farms').select('*').eq('id', access.farmId).single(),
      client
        .from('parcels')
        .select('*')
        .eq('farm_id', access.farmId)
        .order('name'),
    ])
    if (farmResult.error || !farmResult.data) {
      throwDatabaseError('load agency farm', farmResult.error)
    }
    if (parcelsResult.error) {
      throwDatabaseError('load agency parcels', parcelsResult.error)
    }

    const parcels = query.parcelId
      ? parcelsResult.data.filter((parcel) => parcel.id === query.parcelId)
      : parcelsResult.data
    if (query.parcelId && parcels.length === 0) return null

    return {
      userId: access.user.id,
      email: access.user.email,
      farm: {
        id: farmResult.data.id,
        name: farmResult.data.name,
        location: farmResult.data.location,
        policy: SHARED_POLICY,
        parcels: parcels.map((parcel) => ({
          id: parcel.id,
          farmId: parcel.farm_id,
          name: parcel.name,
          crop: parcel.crop,
          moisture: numberOrNull(parcel.moisture),
          previousMoisture: numberOrNull(parcel.previous_moisture),
          minimumMoisture: numberOrNull(parcel.minimum_moisture),
          maximumMoisture: numberOrNull(parcel.maximum_moisture),
          lastIrrigatedAt: parcel.last_irrigated_at,
          updatedAt: parcel.updated_at,
          previousUpdatedAt: parcel.previous_reading_at,
        })),
      },
    }
  }

  async createRun(run: AgencyRun): Promise<string> {
    const client = await createClient()
    const { data, error } = await client.rpc('create_run', {
      p_request: run.request,
      p_plan: run.plan as unknown as Json,
      p_steps: [],
    })
    if (error || !data) throwDatabaseError('create agency run', error)
    return data
  }

  async commitExecution(execution: ExecutionCommit): Promise<void> {
    const client = (await createClient()) as unknown as SupabaseClient
    const notificationParcels = new Set(
      execution.notifications.map((notification) => notification.parcelId),
    )
    const { error } = await client.rpc('commit_agency_execution', {
      p_run_id: execution.run.id,
      p_final_decision: execution.run.finalDecision ?? 'escalar',
      p_steps: execution.steps.map((step) => ({
        ...step,
        status: databaseStepStatus(step.status),
      })),
      p_actions: execution.actions.map((action) => ({
        ...action,
        notify: notificationParcels.has(action.parcelId),
      })),
      p_estimated_cost: execution.run.estimatedCost,
    })
    if (error) throwDatabaseError('commit agency execution', error)
  }

  async completeOperations(completion: OperationsCompletion): Promise<void> {
    const client = (await createClient()) as unknown as SupabaseClient
    const { error } = await client.rpc('complete_agency_operations', {
      p_run_id: completion.run.id,
      p_status: databaseRunStatus(completion.run.status),
      p_operation_step: {
        ...completion.step,
        status: databaseStepStatus(completion.step.status),
      },
      p_notification_results: completion.notificationResults,
      p_latency_ms: completion.run.latencyMs,
      p_estimated_cost: completion.run.estimatedCost,
    })
    if (error) throwDatabaseError('complete agency operations', error)
  }

  async failRun(run: AgencyRun, steps: TraceStep[]): Promise<void> {
    await this.commitExecution({
      run: { ...run, finalDecision: run.finalDecision ?? 'escalar' },
      steps,
      actions: [],
      notifications: [],
    })
    await this.completeOperations({
      run: { ...run, status: 'failed' },
      step: steps.at(-1) ?? {
        id: crypto.randomUUID(),
        runId: run.id,
        agent: 'operations_agent',
        parentStepId: null,
        input: {},
        output: { error: 'Agency execution failed' },
        evidence: [],
        status: 'failed',
        startedAt: run.startedAt,
        completedAt: run.completedAt,
        latencyMs: run.latencyMs,
        estimatedCost: 0,
      },
      notificationResults: [],
    })
  }

  async getExecutionForUser(
    runId: string,
    userId: string,
  ): Promise<StoredExecution | null> {
    const client = await createClient()
    const runResult = await client
      .from('runs')
      .select('*')
      .eq('id', runId)
      .eq('user_id', userId)
      .maybeSingle()
    if (runResult.error) throwDatabaseError('read agency run', runResult.error)
    if (!runResult.data) return null

    const [stepsResult, actionsResult] = await Promise.all([
      client
        .from('run_steps')
        .select('*')
        .eq('run_id', runId)
        .order('created_at'),
      client
        .from('actions')
        .select('*')
        .eq('run_id', runId)
        .order('created_at'),
    ])
    if (stepsResult.error)
      throwDatabaseError('read agency steps', stepsResult.error)
    if (actionsResult.error)
      throwDatabaseError('read agency actions', actionsResult.error)

    const steps = stepsResult.data.map(mapStep)
    const actions = actionsResult.data.map((action) => mapAction(action, steps))
    const notificationResults: NotificationResult[] = actionsResult.data
      .filter((action) => action.notification_recipient)
      .map((action) => ({
        notificationId: action.id,
        parcelId: action.parcel_id,
        status: action.notified_at ? 'sent' : 'failed',
      }))

    return {
      run: mapRun(runResult.data),
      steps,
      actions,
      notificationResults,
    }
  }

  async listAlerts(farmId: string): Promise<ExistingAlert[]> {
    const client = (await createClient()) as unknown as SupabaseClient
    const { data, error } = await client
      .from('actions')
      .select(
        'id, parcel_id, type, explanation, created_at, parcels!inner(name), runs!inner(farm_id)',
      )
      .eq('runs.farm_id', farmId)
      .in('type', ['regar', 'esperar', 'escalar'])
      .order('created_at', { ascending: false })
      .limit(20)
    if (error) throwDatabaseError('list agency alerts', error)
    return (data ?? []).map((row) => {
      const parcel = row.parcels as unknown as { name: string }
      return {
        id: row.id as string,
        parcelId: row.parcel_id as string,
        parcelName: parcel.name,
        decision: row.type as ExistingAlert['decision'],
        explanation: row.explanation as string,
        createdAt: row.created_at as string,
      }
    })
  }
}

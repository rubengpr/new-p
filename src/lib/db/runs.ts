import { getAuthenticatedUser } from '@/lib/db/access'
import { throwDatabaseError } from '@/lib/db/errors'
import { createClient } from '@/lib/supabase/server'
import type { Enums, Json, Tables } from '@/types/database'

export type RunStepDraft = {
  agent: Enums<'agent_name'>
  input?: Json
}

export type ActionDraft = {
  confidence?: number | null
  explanation: string
  notified?: boolean
  notify?: boolean
  parcel_id: string
  scheduled_for?: string | null
  status?: Enums<'action_status'>
  type: Enums<'decision'>
}

export type RunTrace = {
  actions: Tables<'actions'>[]
  run: Tables<'runs'>
  steps: Tables<'run_steps'>[]
}

export async function createRun(input: {
  parcelId?: string | null
  plan: Json[]
  request: string
  steps?: RunStepDraft[]
}): Promise<string> {
  const supabase = await createClient()
  await getAuthenticatedUser()
  const steps: Json[] = (input.steps ?? []).map((step) => ({
    agent: step.agent,
    input: step.input ?? {},
  }))
  const { data, error } = await supabase.rpc('create_run', {
    p_parcel_id: input.parcelId ?? undefined,
    p_plan: input.plan,
    p_request: input.request,
    p_steps: steps,
  })

  if (error || !data) {
    throwDatabaseError('create run', error)
  }

  return data
}

export async function addRunStep(input: {
  agent: Enums<'agent_name'>
  input?: Json
  parentStepId?: string | null
  runId: string
}): Promise<string> {
  const supabase = await createClient()
  await getAuthenticatedUser()
  const { data, error } = await supabase.rpc('add_run_step', {
    p_agent: input.agent,
    p_input: input.input ?? {},
    p_parent_step_id: input.parentStepId ?? undefined,
    p_run_id: input.runId,
  })

  if (error || !data) {
    throwDatabaseError('add run step', error)
  }

  return data
}

export async function completeRunStep(input: {
  estimatedCost?: number | null
  evidence?: Json[]
  latencyMs?: number | null
  output?: { [key: string]: Json | undefined }
  status: Enums<'step_status'>
  stepId: string
}): Promise<void> {
  const supabase = await createClient()
  await getAuthenticatedUser()
  const { error } = await supabase.rpc('complete_run_step', {
    p_estimated_cost: input.estimatedCost ?? undefined,
    p_evidence: input.evidence ?? [],
    p_latency_ms: input.latencyMs ?? undefined,
    p_output: input.output ?? {},
    p_status: input.status,
    p_step_id: input.stepId,
  })

  if (error) {
    throwDatabaseError('complete run step', error)
  }
}

export async function completeRun(input: {
  actions: ActionDraft[]
  estimatedCost?: number | null
  finalDecision: Enums<'decision'>
  latencyMs?: number | null
  runId: string
  status: 'completed' | 'failed'
}): Promise<void> {
  const supabase = await createClient()
  await getAuthenticatedUser()
  const { error } = await supabase.rpc('complete_run', {
    p_actions: input.actions,
    p_estimated_cost: input.estimatedCost ?? undefined,
    p_final_decision: input.finalDecision,
    p_latency_ms: input.latencyMs ?? undefined,
    p_run_id: input.runId,
    p_status: input.status,
  })

  if (error) {
    throwDatabaseError('complete run', error)
  }
}

export async function listRuns(limit = 20): Promise<Tables<'runs'>[]> {
  const supabase = await createClient()
  const user = await getAuthenticatedUser()
  const safeLimit = Math.min(Math.max(limit, 1), 100)
  const { data, error } = await supabase
    .from('runs')
    .select('*')
    .eq('user_id', user.id)
    .order('started_at', { ascending: false })
    .limit(safeLimit)

  if (error) {
    throwDatabaseError('list runs', error)
  }

  return data
}

export async function getRunTrace(id: string): Promise<RunTrace> {
  const supabase = await createClient()
  const user = await getAuthenticatedUser()
  const runResult = await supabase
    .from('runs')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (runResult.error || !runResult.data) {
    throwDatabaseError('read run', runResult.error)
  }

  const [stepsResult, actionsResult] = await Promise.all([
    supabase
      .from('run_steps')
      .select('*')
      .eq('run_id', runResult.data.id)
      .order('created_at'),
    supabase
      .from('actions')
      .select('*')
      .eq('run_id', runResult.data.id)
      .order('created_at'),
  ])

  if (stepsResult.error) {
    throwDatabaseError('read run steps', stepsResult.error)
  }

  if (actionsResult.error) {
    throwDatabaseError('read run actions', actionsResult.error)
  }

  return {
    actions: actionsResult.data,
    run: runResult.data,
    steps: stepsResult.data,
  }
}

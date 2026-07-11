import { getAuthenticatedUser, getUserAccess } from '@/lib/db/access'
import { throwDatabaseError } from '@/lib/db/errors'
import { createClient } from '@/lib/supabase/server'
import type { Enums, Tables } from '@/types/database'

export async function listEvaluationDefinitions(): Promise<
  Tables<'evaluations'>[]
> {
  const supabase = await createClient()
  const { farmId } = await getUserAccess()
  const { data, error } = await supabase
    .from('evaluations')
    .select('*')
    .eq('farm_id', farmId)
    .is('user_id', null)
    .order('definition_key')

  if (error) {
    throwDatabaseError('list evaluation definitions', error)
  }

  return data
}

export async function listEvaluationResults(): Promise<
  Tables<'evaluations'>[]
> {
  const supabase = await createClient()
  const user = await getAuthenticatedUser()
  const { data, error } = await supabase
    .from('evaluations')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    throwDatabaseError('list evaluation results', error)
  }

  return data
}

export async function recordEvaluation(input: {
  actualDecision: Enums<'decision'>
  definitionKey: string
  runId?: string | null
  version: string
}): Promise<string> {
  const supabase = await createClient()
  await getAuthenticatedUser()
  const { data, error } = await supabase.rpc('record_evaluation', {
    p_actual_decision: input.actualDecision,
    p_definition_key: input.definitionKey,
    p_run_id: input.runId ?? undefined,
    p_version: input.version,
  })

  if (error || !data) {
    throwDatabaseError('record evaluation', error)
  }

  return data
}

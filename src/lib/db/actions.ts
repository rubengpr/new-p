import { getAuthenticatedUser } from '@/lib/db/access'
import { throwDatabaseError } from '@/lib/db/errors'
import { createClient } from '@/lib/supabase/server'
import type { Tables } from '@/types/database'

export async function listRecentActions(
  limit = 20,
): Promise<Tables<'actions'>[]> {
  const supabase = await createClient()
  const user = await getAuthenticatedUser()
  const safeLimit = Math.min(Math.max(limit, 1), 100)
  const runsResult = await supabase
    .from('runs')
    .select('id')
    .eq('user_id', user.id)
    .order('started_at', { ascending: false })
    .limit(100)

  if (runsResult.error) {
    throwDatabaseError('list action runs', runsResult.error)
  }

  const runIds = runsResult.data.map(({ id }) => id)
  if (runIds.length === 0) {
    return []
  }

  const { data, error } = await supabase
    .from('actions')
    .select('*')
    .in('run_id', runIds)
    .order('created_at', { ascending: false })
    .limit(safeLimit)

  if (error) {
    throwDatabaseError('list recent actions', error)
  }

  return data
}

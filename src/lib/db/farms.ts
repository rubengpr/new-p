import { getUserAccess } from '@/lib/db/access'
import { throwDatabaseError } from '@/lib/db/errors'
import { createClient } from '@/lib/supabase/server'
import type { Tables } from '@/types/database'

export async function getSharedFarm(): Promise<Tables<'farms'>> {
  const supabase = await createClient()
  const { farmId } = await getUserAccess()
  const { data, error } = await supabase
    .from('farms')
    .select('*')
    .eq('id', farmId)
    .single()

  if (error || !data) {
    throwDatabaseError('read shared farm', error)
  }

  return data
}

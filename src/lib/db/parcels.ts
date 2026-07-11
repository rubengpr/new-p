import { getUserAccess } from '@/lib/db/access'
import { throwDatabaseError } from '@/lib/db/errors'
import { createClient } from '@/lib/supabase/server'
import type { Tables } from '@/types/database'

export async function listParcels(): Promise<Tables<'parcels'>[]> {
  const supabase = await createClient()
  const { farmId } = await getUserAccess()
  const { data, error } = await supabase
    .from('parcels')
    .select('*')
    .eq('farm_id', farmId)
    .order('name')

  if (error) {
    throwDatabaseError('list parcels', error)
  }

  return data
}

export async function getParcel(id: string): Promise<Tables<'parcels'>> {
  const supabase = await createClient()
  const { farmId } = await getUserAccess()
  const { data, error } = await supabase
    .from('parcels')
    .select('*')
    .eq('id', id)
    .eq('farm_id', farmId)
    .single()

  if (error || !data) {
    throwDatabaseError('read parcel', error)
  }

  return data
}

export async function listAuthorizedParcelsByIds(
  ids: string[],
): Promise<Tables<'parcels'>[]> {
  if (ids.length === 0) return []
  const supabase = await createClient()
  const { farmId } = await getUserAccess()
  const { data, error } = await supabase
    .from('parcels')
    .select('*')
    .eq('farm_id', farmId)
    .in('id', ids)
    .order('name')

  if (error) {
    throwDatabaseError('list authorized parcels', error)
  }

  return data
}

import type { User } from '@supabase/supabase-js'

import { throwDatabaseError } from '@/lib/db/errors'
import { createClient } from '@/lib/supabase/server'
import type { Tables } from '@/types/database'

export type UserAccess = {
  farmId: string
  profile: Tables<'profiles'>
  user: User
}

export async function getAuthenticatedUser(): Promise<User> {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getUser()

  if (error || !data.user) {
    throw new Error('Unauthorized')
  }

  return data.user
}

export async function ensureUserAccess(name: string): Promise<UserAccess> {
  const supabase = await createClient()
  const { data: auth, error: authError } = await supabase.auth.getUser()

  if (authError || !auth.user) {
    throw new Error('Unauthorized')
  }

  const { data: farmId, error: accessError } = await supabase.rpc(
    'ensure_shared_farm_membership',
    { p_name: name },
  )

  if (accessError || !farmId) {
    throwDatabaseError('ensure user access', accessError)
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', auth.user.id)
    .single()

  if (profileError || !profile) {
    throwDatabaseError('read profile', profileError)
  }

  return { farmId, profile, user: auth.user }
}

export async function getUserAccess(): Promise<UserAccess> {
  const supabase = await createClient()
  const user = await getAuthenticatedUser()

  const [{ data: profile, error: profileError }, membershipResult] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase
        .from('farm_members')
        .select('farm_id')
        .eq('user_id', user.id)
        .single(),
    ])

  if (profileError || !profile) {
    throwDatabaseError('read profile', profileError)
  }

  if (membershipResult.error || !membershipResult.data) {
    throwDatabaseError('read farm membership', membershipResult.error)
  }

  return {
    farmId: membershipResult.data.farm_id,
    profile,
    user,
  }
}

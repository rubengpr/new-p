import { createClient } from '@/lib/supabase/client'

export type AuthInput = {
  email: string
  password: string
  name?: string
}

export async function signIn({ email, password }: AuthInput) {
  const { error } = await createClient().auth.signInWithPassword({
    email,
    password,
  })
  if (error) throw error
}

export async function signUp({ email, password, name }: AuthInput) {
  const { error } = await createClient().auth.signUp({
    email,
    password,
    options: { data: { name } },
  })
  if (error) throw error
}

export async function signOut() {
  const { error } = await createClient().auth.signOut()
  if (error) throw error
}

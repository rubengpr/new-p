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

export async function ensureAccess(name: string) {
  const response = await fetch('/api/access', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  })
  if (!response.ok) throw new Error('Access setup failed')
}

export async function verifySignup(token: string) {
  const response = await fetch('/api/turnstile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  })
  if (!response.ok) throw new Error('Signup verification failed')
}

export async function signOut() {
  const { error } = await createClient().auth.signOut()
  if (error) throw error
}

import { redirect } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { createClient } from '@/lib/supabase/server'

export async function requireUser(locale: Locale) {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getUser()

  if (error || !data.user) {
    redirect({ href: '/login', locale })
  }

  return data.user
}

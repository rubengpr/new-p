'use server'

import { redirect } from 'next/navigation'
import { routing, type Locale } from '@/i18n/routing'
import { createClient } from '@/lib/supabase/server'

const DEFAULT_DEMO_EMAIL = 'almond@hack.com'

export async function loginDemoAccount(locale: Locale) {
  if (!routing.locales.includes(locale)) {
    redirect(`/${routing.defaultLocale}/login?error=login`)
  }

  const password = process.env.DEMO_ACCOUNT_PASSWORD

  if (!password) {
    redirect(`/${locale}/login?error=login`)
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: process.env.DEMO_ACCOUNT_EMAIL ?? DEFAULT_DEMO_EMAIL,
    password,
  })

  if (error) {
    redirect(`/${locale}/login?error=login`)
  }

  redirect(`/${locale}/dashboard`)
}

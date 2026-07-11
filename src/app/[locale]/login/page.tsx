import { getTranslations, setRequestLocale } from 'next-intl/server'
import { AuthCard } from '@/components/auth/auth-card'
import { DemoLoginButton } from '@/components/auth/demo-login-button'
import { ErrorMessage } from '@/components/ui/error-message'
import type { Locale } from '@/i18n/routing'
import { redirect } from '@/i18n/navigation'
import { createClient } from '@/lib/supabase/server'
import { loginDemoAccount } from './actions'

type LoginPageProps = {
  params: Promise<{ locale: Locale }>
  searchParams: Promise<{ error?: string }>
}

export default async function LoginPage({
  params,
  searchParams,
}: LoginPageProps) {
  const { locale } = await params
  const { error } = await searchParams
  const demoEmail = process.env.DEMO_ACCOUNT_EMAIL ?? 'almond@hack.com'
  setRequestLocale(locale)
  const t = await getTranslations('Auth')
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()

  if (data.user) {
    redirect({ href: '/dashboard', locale })
  }

  return (
    <AuthCard
      brand={t('brand')}
      title={t('login.title')}
      description={t('login.description')}
      notice={t('sharedFarmNotice')}
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            {t('login.accountLabel')}
          </p>
          <p className="mt-1 font-medium text-emerald-950">{demoEmail}</p>
        </div>
        {error === 'login' ? <ErrorMessage message={t('login.error')} /> : null}
        <form action={loginDemoAccount.bind(null, locale)}>
          <DemoLoginButton
            label={t('login.submit')}
            pendingLabel={t('login.pending')}
          />
        </form>
      </div>
    </AuthCard>
  )
}

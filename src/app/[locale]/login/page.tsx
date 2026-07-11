import { getTranslations, setRequestLocale } from 'next-intl/server'
import { AuthCard } from '@/components/auth/auth-card'
import { AuthForm } from '@/components/auth/auth-form'
import type { Locale } from '@/i18n/routing'

type LoginPageProps = {
  params: Promise<{ locale: Locale }>
}

export default async function LoginPage({ params }: LoginPageProps) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('Auth')

  return (
    <AuthCard
      brand={t('brand')}
      title={t('login.title')}
      description={t('login.description')}
      notice={t('sharedFarmNotice')}
      emailNotice={t('emailReportNotice')}
      alternateLabel={t('login.alternateLabel')}
      alternateAction={t('login.alternateAction')}
      alternateHref="/signup"
    >
      <AuthForm
        mode="login"
        emailLabel={t('fields.email')}
        emailPlaceholder={t('fields.emailPlaceholder')}
        passwordLabel={t('fields.password')}
        passwordPlaceholder={t('fields.passwordPlaceholder')}
        submitLabel={t('login.submit')}
        submittingLabel={t('login.submitting')}
        validation={{
          nameRequired: t('validation.nameRequired'),
          emailRequired: t('validation.emailRequired'),
          emailInvalid: t('validation.emailInvalid'),
          passwordRequired: t('validation.passwordRequired'),
          passwordLength: t('validation.passwordLength'),
          verificationRequired: t('validation.verificationRequired'),
          generic: t('validation.generic'),
        }}
      />
    </AuthCard>
  )
}

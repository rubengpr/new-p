import { getTranslations, setRequestLocale } from 'next-intl/server'
import { AuthCard } from '@/components/auth/auth-card'
import { AuthForm } from '@/components/auth/auth-form'
import type { Locale } from '@/i18n/routing'

type SignupPageProps = {
  params: Promise<{ locale: Locale }>
}

export default async function SignupPage({ params }: SignupPageProps) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('Auth')

  return (
    <AuthCard
      brand={t('brand')}
      title={t('signup.title')}
      description={t('signup.description')}
      notice={t('sharedFarmNotice')}
      emailNotice={t('emailReportNotice')}
      alternateLabel={t('signup.alternateLabel')}
      alternateAction={t('signup.alternateAction')}
      alternateHref="/login"
    >
      <AuthForm
        mode="signup"
        nameLabel={t('fields.name')}
        namePlaceholder={t('fields.namePlaceholder')}
        emailLabel={t('fields.email')}
        emailPlaceholder={t('fields.emailPlaceholder')}
        passwordLabel={t('fields.password')}
        passwordPlaceholder={t('fields.passwordPlaceholder')}
        submitLabel={t('signup.submit')}
        submittingLabel={t('signup.submitting')}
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

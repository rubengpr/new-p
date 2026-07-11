import { redirect } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'

type SignupPageProps = {
  params: Promise<{ locale: Locale }>
}

export default async function SignupPage({ params }: SignupPageProps) {
  const { locale } = await params
  redirect({ href: '/login', locale })
}

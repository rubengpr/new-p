import { redirect } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'

type HomePageProps = {
  params: Promise<{ locale: Locale }>
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params
  redirect({ href: '/login', locale })
}

import { Layers3 } from 'lucide-react'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Locale } from '@/i18n/routing'

type HomePageProps = {
  params: Promise<{ locale: Locale }>
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations('HomePage')

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="w-full max-w-2xl rounded-3xl border border-emerald-900/10 bg-white p-10 shadow-xl shadow-emerald-950/5">
        <div className="mb-6 flex size-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <Layers3 aria-hidden="true" />
        </div>
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
          {t('eyebrow')}
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
          {t('title')}
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
          {t('description')}
        </p>
      </section>
    </main>
  )
}

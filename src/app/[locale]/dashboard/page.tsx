import { ArrowRight, History } from 'lucide-react'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/layout/app-header'
import { PageShell } from '@/components/layout/page-shell'
import { AnalysisForm } from '@/components/dashboard/analysis-form'
import { ParcelCard } from '@/components/parcels/parcel-card'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { getAuthenticatedUser } from '@/lib/db/access'
import { getFarmOverview } from '@/lib/db/overview'
import type { Tables } from '@/types/database'

type DashboardPageProps = {
  params: Promise<{ locale: Locale }>
}

function parcelTone(parcel: Tables<'parcels'>) {
  const moisture = parcel.moisture === null ? null : Number(parcel.moisture)
  const previous =
    parcel.previous_moisture === null ? null : Number(parcel.previous_moisture)
  const rain =
    parcel.forecast_rain_mm === null ? null : Number(parcel.forecast_rain_mm)
  if (
    moisture === null ||
    (previous !== null && Math.abs(moisture - previous) > 20)
  ) {
    return { tone: 'alert' as const, status: 'sensor' as const }
  }
  if (moisture < Number(parcel.minimum_moisture)) {
    return rain !== null && rain >= 5
      ? { tone: 'waiting' as const, status: 'rain' as const }
      : { tone: 'attention' as const, status: 'deficit' as const }
  }
  return { tone: 'healthy' as const, status: 'healthy' as const }
}

export default async function DashboardPage({ params }: DashboardPageProps) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('Dashboard')
  try {
    await getAuthenticatedUser()
  } catch {
    redirect(`/${locale}/login`)
  }
  const overview = await getFarmOverview()
  const parcels = overview.parcels.map((parcel) => ({
    ...parcel,
    ...parcelTone(parcel),
  }))
  const attentionCount = parcels.filter(
    (parcel) => parcel.tone !== 'healthy',
  ).length
  const latestRun = overview.runs[0]
  const dateFormatter = new Intl.DateTimeFormat(locale, {
    dateStyle: 'short',
    timeStyle: 'short',
  })

  return (
    <>
      <AppHeader />
      <PageShell
        eyebrow={t('eyebrow')}
        title={overview.farm.name}
        description={t('description')}
      >
        <section className="grid gap-6 lg:grid-cols-[1fr_0.45fr]">
          <AnalysisForm
            label={t('analysis.label')}
            title={t('analysis.title')}
            description={t('analysis.description')}
            defaultRequest={t('analysis.defaultRequest')}
            privacy={t('analysis.privacy')}
            submit={t('analysis.submit')}
            submitting={t('analysis.submitting')}
            requestRequired={t('analysis.requestRequired')}
            error={t('analysis.error')}
          />
          <aside className="rounded-3xl border border-slate-200 bg-white p-6">
            <p className="text-sm font-medium text-slate-500">
              {t('summary.label')}
            </p>
            <p className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">
              {parcels.length}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {t('summary.parcels')}
            </p>
            <div className="mt-5 border-t border-slate-100 pt-5">
              <p className="text-2xl font-semibold text-amber-700">
                {attentionCount}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {t('summary.attention')}
              </p>
            </div>
          </aside>
        </section>

        <section className="mt-10">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-slate-950">
                {t('parcels.title')}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {t('parcels.description')}
              </p>
            </div>
            <p className="text-xs text-slate-400">
              {dateFormatter.format(
                new Date(
                  Math.max(
                    ...parcels.map((parcel) =>
                      new Date(parcel.updated_at).getTime(),
                    ),
                  ),
                ),
              )}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {parcels.map((parcel) => (
              <ParcelCard
                key={parcel.id}
                name={parcel.name}
                crop={parcel.crop}
                status={t(`parcels.status.${parcel.status}`)}
                statusTone={parcel.tone}
                moisture={
                  parcel.moisture === null ? '—' : `${parcel.moisture}%`
                }
                moistureLabel={t('parcels.moisture')}
                rain={
                  parcel.forecast_rain_mm === null
                    ? '—'
                    : `${parcel.forecast_rain_mm} mm`
                }
                rainLabel={t('parcels.rain')}
                updated={dateFormatter.format(new Date(parcel.updated_at))}
                updatedLabel={t('parcels.lastReading')}
              />
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <History size={19} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-semibold text-slate-950">
                {t('recent.title')}
              </h2>
              <p className="text-sm text-slate-500">
                {t('recent.description')}
              </p>
            </div>
          </div>
          {latestRun ? (
            <Link
              href={`/runs/${latestRun.id}`}
              className="mt-6 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 transition hover:border-emerald-200 hover:bg-emerald-50/50"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {latestRun.request}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {dateFormatter.format(new Date(latestRun.started_at))}
                </p>
                <p className="mt-2 text-xs font-semibold text-amber-700">
                  {t(`recent.status.${latestRun.status}`)}
                </p>
              </div>
              <ArrowRight
                size={17}
                className="text-slate-400"
                aria-hidden="true"
              />
            </Link>
          ) : (
            <p className="mt-6 text-sm text-slate-500">{t('recent.empty')}</p>
          )}
        </section>
      </PageShell>
    </>
  )
}

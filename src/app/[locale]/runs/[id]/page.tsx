import { CircleCheck, MailCheck } from 'lucide-react'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { AppHeader } from '@/components/layout/app-header'
import { PageShell } from '@/components/layout/page-shell'
import { RunStepCard } from '@/components/runs/run-step-card'
import { DecisionCard } from '@/components/runs/decision-card'
import { AudioReportButton } from '@/components/runs/audio-report-button'
import type { Locale } from '@/i18n/routing'

type RunPageProps = {
  params: Promise<{ locale: Locale; id: string }>
}

const steps = [
  'manager',
  'parcel',
  'weather',
  'irrigation',
  'operations',
] as const

const decisions = [
  { parcel: 'north', decision: 'regar', confidence: '96%' },
  { parcel: 'south', decision: 'esperar', confidence: '91%' },
  { parcel: 'east', decision: 'no_regar', confidence: '94%' },
  { parcel: 'west', decision: 'escalar', confidence: '99%' },
] as const

export default async function RunPage({ params }: RunPageProps) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('RunDetail')
  const dashboardT = await getTranslations('Dashboard')

  return (
    <>
      <AppHeader />
      <PageShell
        eyebrow={t('eyebrow')}
        title={t('title')}
        description={t('description')}
      >
        <section className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:col-span-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <CircleCheck size={18} aria-hidden="true" />{' '}
              {t('summary.statusLabel')}
            </div>
            <p className="mt-3 text-2xl font-semibold text-emerald-950">
              {t('summary.status')}
            </p>
            <p className="mt-2 text-sm leading-6 text-emerald-900/70">
              {t('summary.result')}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">
              {t('summary.totalDuration')}
            </p>
            <p className="mt-2 text-2xl font-semibold text-slate-950">8.4 s</p>
            <p className="mt-4 text-sm text-slate-500">
              {t('summary.totalCost')}
            </p>
            <p className="mt-1 font-semibold text-slate-950">0.018 €</p>
          </div>
        </section>

        <section>
          <div className="mb-5">
            <h2 className="text-xl font-semibold text-slate-950">
              {t('trace.title')}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {t('trace.description')}
            </p>
          </div>
          <div className="space-y-3">
            {steps.map((step, index) => (
              <RunStepCard
                key={step}
                agent={t(`steps.${step}.agent`)}
                role={t(`steps.${step}.role`)}
                result={t(`steps.${step}.result`)}
                duration={t(`steps.${step}.duration`)}
                cost={t(`steps.${step}.cost`)}
                durationLabel={t('trace.duration')}
                costLabel={t('trace.cost')}
                evidenceLabel={t('trace.evidence')}
                status={t('trace.completed')}
                evidence={[
                  {
                    label: t(`steps.${step}.evidenceOneLabel`),
                    value: t(`steps.${step}.evidenceOneValue`),
                  },
                  {
                    label: t(`steps.${step}.evidenceTwoLabel`),
                    value: t(`steps.${step}.evidenceTwoValue`),
                  },
                ]}
                nested={index > 0}
              />
            ))}
          </div>
        </section>

        <section className="mt-10">
          <div className="mb-5">
            <h2 className="text-xl font-semibold text-slate-950">
              {t('decisions.title')}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {t('decisions.description')}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {decisions.map((item) => (
              <DecisionCard
                key={item.parcel}
                parcel={dashboardT(`parcels.items.${item.parcel}.name`)}
                decision={item.decision}
                decisionLabel={t(`decisions.labels.${item.decision}`)}
                explanation={t(`decisions.${item.parcel}.explanation`)}
                nextStepLabel={t('decisions.nextStep')}
                nextStep={t(`decisions.${item.parcel}.next`)}
                confidenceLabel={t('decisions.confidence')}
                confidence={item.confidence}
              />
            ))}
          </div>
        </section>

        <section className="mt-8 flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <MailCheck size={19} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-semibold text-slate-950">
                {t('email.title')}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {t('email.description')}
              </p>
              <p className="mt-2 text-xs text-slate-400">
                {t('email.recipient')}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-start gap-3 sm:items-end">
            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
              {t('email.status')}
            </span>
            <AudioReportButton
              report={t('summary.result')}
              playLabel={t('audio.play')}
              playingLabel={t('audio.playing')}
              stopLabel={t('audio.stop')}
              unsupportedLabel={t('audio.unsupported')}
              locale={locale}
            />
          </div>
        </section>
      </PageShell>
    </>
  )
}

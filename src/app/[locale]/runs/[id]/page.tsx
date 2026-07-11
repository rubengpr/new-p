import { CircleCheck, MailCheck } from 'lucide-react'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { AppHeader } from '@/components/layout/app-header'
import { PageShell } from '@/components/layout/page-shell'
import { RunStepCard } from '@/components/runs/run-step-card'
import type { Locale } from '@/i18n/routing'
import { requireUser } from '@/lib/auth/require-user'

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

export default async function RunPage({ params }: RunPageProps) {
  const { locale } = await params
  setRequestLocale(locale)
  await requireUser(locale)
  const t = await getTranslations('RunDetail')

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
            <p className="mt-1 font-semibold text-slate-950">€0.018</p>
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

        <section className="mt-8 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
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
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
            {t('email.status')}
          </span>
        </section>
      </PageShell>
    </>
  )
}

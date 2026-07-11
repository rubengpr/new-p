import { CircleCheck, MailCheck } from 'lucide-react'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound, redirect } from 'next/navigation'
import { AppHeader } from '@/components/layout/app-header'
import { PageShell } from '@/components/layout/page-shell'
import { RunStepCard } from '@/components/runs/run-step-card'
import { DecisionCard } from '@/components/runs/decision-card'
import { AudioReportButton } from '@/components/runs/audio-report-button'
import { getAuthenticatedUser } from '@/lib/db/access'
import { listParcels } from '@/lib/db/parcels'
import { getRunTrace } from '@/lib/db/runs'
import type { Locale } from '@/i18n/routing'
import type { Agent, Decision } from '@/types'

type RunPageProps = {
  params: Promise<{ locale: Locale; id: string }>
}

const agentKeys: Record<
  Agent,
  'manager' | 'parcel' | 'weather' | 'irrigation' | 'operations'
> = {
  farm_manager: 'manager',
  parcel_analyst: 'parcel',
  weather_analyst: 'weather',
  irrigation_specialist: 'irrigation',
  operations_agent: 'operations',
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function resultText(output: unknown, fallback: string): string {
  const value = object(output)
  for (const key of ['explanation', 'nextStep', 'objective', 'workflow']) {
    if (typeof value[key] === 'string' && value[key]) return value[key]
  }
  return fallback
}

export default async function RunPage({ params }: RunPageProps) {
  const { locale, id } = await params
  setRequestLocale(locale)
  try {
    await getAuthenticatedUser()
  } catch {
    redirect(`/${locale}/login`)
  }

  let trace: Awaited<ReturnType<typeof getRunTrace>>
  try {
    trace = await getRunTrace(id)
  } catch {
    notFound()
  }
  const parcels = await listParcels()
  const parcelNames = new Map(parcels.map((parcel) => [parcel.id, parcel.name]))
  const t = await getTranslations('RunDetail')
  const escalated = trace.actions.filter(
    (action) => action.type === 'escalar',
  ).length
  const allNotified = trace.actions
    .filter((action) => action.notification_recipient)
    .every((action) => action.notified_at)

  return (
    <>
      <AppHeader />
      <PageShell
        eyebrow={t('eyebrow')}
        title={trace.run.request}
        description={t('description')}
      >
        <section className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:col-span-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <CircleCheck size={18} aria-hidden="true" />{' '}
              {t(`summary.statuses.${trace.run.status}`)}
            </div>
            <p className="mt-3 text-2xl font-semibold text-emerald-950">
              {t('summary.statusCount', {
                actions: trace.actions.length,
                escalated,
              })}
            </p>
            <p className="mt-2 text-sm leading-6 text-emerald-900/70">
              {t('summary.result')}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">
              {t('summary.totalDuration')}
            </p>
            <p className="mt-2 text-2xl font-semibold text-slate-950">
              {trace.run.latency_ms ?? 0} ms
            </p>
            <p className="mt-4 text-sm text-slate-500">
              {t('summary.totalCost')}
            </p>
            <p className="mt-1 font-semibold text-slate-950">
              {Number(trace.run.estimated_cost ?? 0).toFixed(4)} €
            </p>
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
            {trace.steps.map((step) => {
              const key = agentKeys[step.agent]
              const evidence = Array.isArray(step.evidence)
                ? step.evidence
                    .map((item) => object(item))
                    .filter((item) => typeof item.value === 'string')
                    .map((item) => ({
                      label:
                        typeof item.label === 'string'
                          ? item.label
                          : t('trace.evidence'),
                      value: item.value as string,
                    }))
                : []
              return (
                <RunStepCard
                  key={step.id}
                  agent={t(`steps.${key}.agent`)}
                  role={t(`steps.${key}.role`)}
                  result={resultText(step.output, t('trace.recorded'))}
                  duration={`${step.latency_ms ?? 0} ms`}
                  cost={`${Number(step.estimated_cost ?? 0).toFixed(4)} €`}
                  durationLabel={t('trace.duration')}
                  costLabel={t('trace.cost')}
                  evidenceLabel={t('trace.evidence')}
                  status={t(`trace.statuses.${step.status}`)}
                  evidence={evidence}
                  nested={step.parent_step_id !== null}
                />
              )
            })}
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
            {trace.actions.map((action) => {
              const specialist = trace.steps.find((step) => {
                const output = object(step.output)
                return (
                  step.agent === 'irrigation_specialist' &&
                  output.parcelId === action.parcel_id
                )
              })
              const output = object(specialist?.output)
              const decision = action.type as Decision
              return (
                <DecisionCard
                  key={action.id}
                  parcel={
                    parcelNames.get(action.parcel_id) ?? t('decisions.parcel')
                  }
                  decision={decision}
                  decisionLabel={t(`decisions.labels.${decision}`)}
                  explanation={action.explanation}
                  nextStepLabel={t('decisions.nextStep')}
                  nextStep={
                    typeof output.nextStep === 'string'
                      ? output.nextStep
                      : t('decisions.defaultNext')
                  }
                  confidenceLabel={t('decisions.confidence')}
                  confidence={`${Math.round(Number(action.confidence ?? 0) * 100)}%`}
                />
              )
            })}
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
              {allNotified ? t('email.status') : t('email.pending')}
            </span>
            <AudioReportButton
              runId={trace.run.id}
              playLabel={t('audio.play')}
              playingLabel={t('audio.playing')}
              stopLabel={t('audio.stop')}
              unsupportedLabel={t('audio.unsupported')}
            />
          </div>
        </section>
      </PageShell>
    </>
  )
}

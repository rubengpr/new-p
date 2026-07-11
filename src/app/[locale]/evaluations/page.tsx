import { BadgeCheck, Gauge, GitCommitHorizontal } from 'lucide-react'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { AppHeader } from '@/components/layout/app-header'
import { PageShell } from '@/components/layout/page-shell'
import { EvaluationResults } from '@/components/evaluations/evaluation-results'
import type { Locale } from '@/i18n/routing'
import type { Decision, Evaluation } from '@/types'

type EvaluationsPageProps = { params: Promise<{ locale: Locale }> }

const evaluations: Evaluation[] = [
  ['deficit', 'regar'],
  ['rain', 'esperar'],
  ['healthy', 'no_regar'],
  ['anomaly', 'escalar'],
  ['missing', 'escalar'],
  ['summary', 'no_regar'],
].map(([name, decision], index) => ({
  id: String(index + 1),
  name,
  input: {},
  expectedDecision: decision as Decision,
  actualDecision: decision as Decision,
  passed: true,
  version: 'almond-0.1',
  createdAt: '2026-07-11T09:00:00Z',
}))

export default async function EvaluationsPage({
  params,
}: EvaluationsPageProps) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('Evaluations')
  const commonT = await getTranslations('Common')
  const decisions: Decision[] = ['regar', 'esperar', 'no_regar', 'escalar']
  const names = Object.fromEntries(
    evaluations.map((item) => [item.name, t(`cases.${item.name}`)]),
  )
  const decisionLabels = Object.fromEntries(
    decisions.map((decision) => [decision, t(`decisions.${decision}`)]),
  ) as Record<Decision, string>

  return (
    <>
      <AppHeader />
      <PageShell
        eyebrow={t('eyebrow')}
        title={t('title')}
        description={t('description')}
      >
        <section className="mb-8 grid gap-4 sm:grid-cols-3">
          <Metric
            icon={<BadgeCheck size={20} />}
            label={t('summary.passed')}
            value="6 / 6"
          />
          <Metric
            icon={<Gauge size={20} />}
            label={t('summary.success')}
            value="100%"
            detail={t('summary.threshold')}
          />
          <Metric
            icon={<GitCommitHorizontal size={20} />}
            label={t('summary.version')}
            value="almond-0.1"
          />
        </section>
        <EvaluationResults
          evaluations={evaluations}
          emptyTitle={commonT('emptyTitle')}
          emptyDescription={commonT('emptyDescription')}
          labels={{
            case: t('table.case'),
            expected: t('table.expected'),
            observed: t('table.observed'),
            result: t('table.result'),
            passed: t('table.passed'),
            failed: t('table.failed'),
          }}
          decisionLabels={decisionLabels}
          names={names}
          summaryObserved={t('noSpecialists')}
        />
      </PageShell>
    </>
  )
}

function Metric({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode
  label: string
  value: string
  detail?: string
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5">
      <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
        {icon}
      </span>
      <p className="mt-4 text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-950">{value}</p>
      {detail ? <p className="mt-2 text-xs text-slate-400">{detail}</p> : null}
    </article>
  )
}

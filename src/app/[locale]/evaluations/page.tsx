import { BadgeCheck, Gauge, GitCommitHorizontal } from 'lucide-react'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/layout/app-header'
import { PageShell } from '@/components/layout/page-shell'
import { EvaluationResults } from '@/components/evaluations/evaluation-results'
import { EvaluationRunner } from '@/components/evaluations/evaluation-runner'
import { getAuthenticatedUser } from '@/lib/db/access'
import {
  listEvaluationDefinitions,
  listEvaluationResults,
} from '@/lib/db/evaluations'
import type { Locale } from '@/i18n/routing'
import type { Decision, Evaluation } from '@/types'

type EvaluationsPageProps = { params: Promise<{ locale: Locale }> }

export default async function EvaluationsPage({
  params,
}: EvaluationsPageProps) {
  const { locale } = await params
  setRequestLocale(locale)
  try {
    await getAuthenticatedUser()
  } catch {
    redirect(`/${locale}/login`)
  }
  const [definitions, storedResults] = await Promise.all([
    listEvaluationDefinitions(),
    listEvaluationResults(),
  ])
  const latest = new Map<string, (typeof storedResults)[number]>()
  for (const result of storedResults) {
    if (!latest.has(result.definition_key))
      latest.set(result.definition_key, result)
  }
  const evaluations: Evaluation[] = definitions.map((definition) => {
    const result = latest.get(definition.definition_key)
    return {
      id: definition.id,
      name: definition.definition_key,
      input: definition.input as Record<string, unknown>,
      expectedDecision: definition.expected_decision,
      actualDecision: result?.actual_decision ?? null,
      passed: result?.passed ?? false,
      version: result?.version ?? definition.version,
      createdAt: result?.created_at ?? definition.created_at,
    }
  })
  const passed = evaluations.filter((evaluation) => evaluation.passed).length
  const score = evaluations.length
    ? Math.round((passed / evaluations.length) * 100)
    : 0
  const version = storedResults[0]?.version ?? definitions[0]?.version ?? '—'
  const t = await getTranslations('Evaluations')
  const commonT = await getTranslations('Common')
  const decisions: Decision[] = ['regar', 'esperar', 'no_regar', 'escalar']
  const names = Object.fromEntries(
    definitions.map((definition) => [
      definition.definition_key,
      definition.name,
    ]),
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
        <EvaluationRunner
          label={t('run')}
          runningLabel={t('running')}
          errorLabel={t('error')}
        />
        <section className="mb-8 grid gap-4 sm:grid-cols-3">
          <Metric
            icon={<BadgeCheck size={20} />}
            label={t('summary.passed')}
            value={`${passed} / ${evaluations.length}`}
          />
          <Metric
            icon={<Gauge size={20} />}
            label={t('summary.success')}
            value={`${score}%`}
            detail={t('summary.threshold')}
          />
          <Metric
            icon={<GitCommitHorizontal size={20} />}
            label={t('summary.version')}
            value={version}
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

import { Check, X } from 'lucide-react'
import { EmptyState } from '@/components/ui/empty-state'
import type { Decision, Evaluation } from '@/types'

type EvaluationResultsProps = {
  evaluations: Evaluation[]
  emptyTitle: string
  emptyDescription: string
  labels: {
    case: string
    expected: string
    observed: string
    result: string
    passed: string
    failed: string
  }
  decisionLabels: Record<Decision, string>
  names: Record<string, string>
  summaryObserved: string
}

export function EvaluationResults({
  evaluations,
  emptyTitle,
  emptyDescription,
  labels,
  decisionLabels,
  names,
  summaryObserved,
}: EvaluationResultsProps) {
  if (!evaluations.length)
    return <EmptyState title={emptyTitle} description={emptyDescription} />

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="hidden grid-cols-[1.5fr_1fr_1fr_0.7fr] gap-4 border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 md:grid">
        <span>{labels.case}</span>
        <span>{labels.expected}</span>
        <span>{labels.observed}</span>
        <span>{labels.result}</span>
      </div>
      <div className="divide-y divide-slate-100">
        {evaluations.map((evaluation) => {
          const isSummary = evaluation.name === 'summary'
          return (
            <article
              key={evaluation.id}
              className="grid gap-3 px-5 py-5 md:grid-cols-[1.5fr_1fr_1fr_0.7fr] md:items-center md:gap-4"
            >
              <h3 className="font-semibold text-slate-950">
                {names[evaluation.name]}
              </h3>
              <p className="text-sm text-slate-600">
                <span className="mr-2 font-medium text-slate-400 md:hidden">
                  {labels.expected}:
                </span>
                {isSummary
                  ? summaryObserved
                  : decisionLabels[evaluation.expectedDecision]}
              </p>
              <p className="text-sm text-slate-600">
                <span className="mr-2 font-medium text-slate-400 md:hidden">
                  {labels.observed}:
                </span>
                {isSummary
                  ? summaryObserved
                  : evaluation.actualDecision
                    ? decisionLabels[evaluation.actualDecision]
                    : '—'}
              </p>
              <span
                className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${evaluation.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}
              >
                {evaluation.passed ? (
                  <Check size={13} aria-hidden="true" />
                ) : (
                  <X size={13} aria-hidden="true" />
                )}
                {evaluation.passed ? labels.passed : labels.failed}
              </span>
            </article>
          )
        })}
      </div>
    </div>
  )
}

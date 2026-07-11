import { ArrowUpRight, TriangleAlert } from 'lucide-react'
import type { Decision } from '@/types'

type DecisionCardProps = {
  parcel: string
  decision: Decision
  decisionLabel: string
  explanation: string
  nextStepLabel: string
  nextStep: string
  confidenceLabel: string
  confidence: string
}

const tones: Record<Decision, string> = {
  regar: 'border-amber-200 bg-amber-50 text-amber-900',
  esperar: 'border-sky-200 bg-sky-50 text-sky-900',
  no_regar: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  escalar: 'border-rose-300 bg-rose-50 text-rose-950 ring-2 ring-rose-100',
}

export function DecisionCard(props: DecisionCardProps) {
  return (
    <article className={`rounded-2xl border p-5 ${tones[props.decision]}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{props.parcel}</h3>
          <p className="mt-1 text-xs opacity-70">
            {props.confidenceLabel}: {props.confidence}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-1 text-xs font-bold">
          {props.decision === 'escalar' ? (
            <TriangleAlert size={13} aria-hidden="true" />
          ) : null}
          {props.decisionLabel}
        </span>
      </div>
      <p className="mt-4 text-sm leading-6 opacity-80">{props.explanation}</p>
      <div className="mt-4 border-t border-current/10 pt-4 text-sm">
        <p className="flex items-center gap-1.5 font-semibold">
          <ArrowUpRight size={15} aria-hidden="true" /> {props.nextStepLabel}
        </p>
        <p className="mt-1 leading-5 opacity-75">{props.nextStep}</p>
      </div>
    </article>
  )
}

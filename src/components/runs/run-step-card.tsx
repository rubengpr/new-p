import { Check, Clock3 } from 'lucide-react'

type Evidence = {
  label: string
  value: string
}

type RunStepCardProps = {
  agent: string
  role: string
  result: string
  duration: string
  cost: string
  durationLabel: string
  costLabel: string
  evidenceLabel: string
  evidence: Evidence[]
  status: string
  nested?: boolean
}

export function RunStepCard({
  agent,
  role,
  result,
  duration,
  cost,
  durationLabel,
  costLabel,
  evidenceLabel,
  evidence,
  status,
  nested = false,
}: RunStepCardProps) {
  return (
    <article
      className={`relative rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${nested ? 'ml-6 sm:ml-12' : ''}`}
    >
      {nested ? (
        <span className="absolute -left-7 top-8 h-px w-7 bg-slate-300 sm:-left-13 sm:w-13" />
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Check size={16} strokeWidth={3} aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-semibold text-slate-950">{agent}</h3>
            <p className="mt-0.5 text-sm text-slate-500">{role}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
            {status}
          </span>
          <span className="flex items-center gap-1">
            <Clock3 size={13} aria-hidden="true" /> {durationLabel}: {duration}
          </span>
          <span>
            {costLabel}: {cost}
          </span>
        </div>
      </div>
      <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">
        {result}
      </p>
      <div className="mt-4">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
          {evidenceLabel}
        </p>
        <dl className="mt-2 grid gap-2 sm:grid-cols-2">
          {evidence.map((item) => (
            <div
              key={item.label}
              className="flex justify-between gap-4 rounded-lg border border-slate-100 px-3 py-2 text-sm"
            >
              <dt className="text-slate-500">{item.label}</dt>
              <dd className="font-medium text-slate-800">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  )
}

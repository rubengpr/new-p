import { CloudRain, Droplets } from 'lucide-react'

type ParcelCardProps = {
  name: string
  crop: string
  status: string
  statusTone: 'attention' | 'waiting' | 'healthy' | 'alert'
  moisture: string
  moistureLabel: string
  rain: string
  rainLabel: string
  updated: string
  updatedLabel: string
}

const statusClasses = {
  attention: 'bg-amber-50 text-amber-800 ring-amber-700/10',
  waiting: 'bg-sky-50 text-sky-800 ring-sky-700/10',
  healthy: 'bg-emerald-50 text-emerald-800 ring-emerald-700/10',
  alert: 'bg-rose-50 text-rose-800 ring-rose-700/10',
}

export function ParcelCard({
  name,
  crop,
  status,
  statusTone,
  moisture,
  moistureLabel,
  rain,
  rainLabel,
  updated,
  updatedLabel,
}: ParcelCardProps) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-semibold text-slate-950">{name}</h3>
          <p className="mt-1 text-sm text-slate-500">{crop}</p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusClasses[statusTone]}`}
        >
          {status}
        </span>
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-slate-50 p-3">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Droplets size={14} aria-hidden="true" /> {moistureLabel}
          </dt>
          <dd className="mt-2 text-xl font-semibold text-slate-950">
            {moisture}
          </dd>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <CloudRain size={14} aria-hidden="true" /> {rainLabel}
          </dt>
          <dd className="mt-2 text-xl font-semibold text-slate-950">{rain}</dd>
        </div>
      </dl>
      <p className="mt-4 text-xs text-slate-400">
        {updatedLabel}: <span className="text-slate-600">{updated}</span>
      </p>
    </article>
  )
}

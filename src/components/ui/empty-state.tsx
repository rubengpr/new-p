import { Inbox } from 'lucide-react'

type EmptyStateProps = {
  title: string
  description: string
}

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
        <Inbox size={20} aria-hidden="true" />
      </span>
      <h2 className="mt-4 font-semibold text-slate-950">{title}</h2>
      <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
        {description}
      </p>
    </div>
  )
}

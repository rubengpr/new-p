type PageLoadingProps = { label: string }
export function PageLoading({ label }: PageLoadingProps) {
  return (
    <main className="mx-auto max-w-7xl px-5 py-14">
      <div className="h-3 w-24 animate-pulse rounded bg-emerald-100" />
      <div className="mt-4 h-10 max-w-md animate-pulse rounded-xl bg-slate-200" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />
      </div>
      <p className="mt-5 text-sm text-slate-500">{label}</p>
    </main>
  )
}

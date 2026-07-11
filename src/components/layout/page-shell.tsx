import type { ReactNode } from 'react'

type PageShellProps = {
  children: ReactNode
  eyebrow?: string
  title: string
  description?: string
}

export function PageShell({
  children,
  eyebrow,
  title,
  description,
}: PageShellProps) {
  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
      <header className="mb-9 max-w-3xl">
        {eyebrow ? (
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-emerald-700">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-3 text-base leading-7 text-slate-600 sm:text-lg">
            {description}
          </p>
        ) : null}
      </header>
      {children}
    </main>
  )
}

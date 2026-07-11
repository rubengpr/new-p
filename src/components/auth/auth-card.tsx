import type { ReactNode } from 'react'
import { Sprout } from 'lucide-react'
import { Link } from '@/i18n/navigation'

type AuthCardProps = {
  brand: string
  title: string
  description: string
  notice: string
  emailNotice: string
  alternateLabel: string
  alternateAction: string
  alternateHref: '/login' | '/signup'
  children: ReactNode
}

export function AuthCard({
  brand,
  title,
  description,
  notice,
  emailNotice,
  alternateLabel,
  alternateAction,
  alternateHref,
  children,
}: AuthCardProps) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <section className="hidden bg-emerald-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3 text-lg font-semibold">
          <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-400 text-emerald-950">
            <Sprout size={21} aria-hidden="true" />
          </span>
          {brand}
        </div>
        <div className="max-w-xl">
          <p className="text-4xl font-semibold leading-tight tracking-tight">
            {notice}
          </p>
        </div>
        <div className="h-1 w-20 rounded-full bg-emerald-400" />
      </section>
      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-9 flex items-center gap-3 font-semibold text-slate-950 lg:hidden">
            <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <Sprout size={21} aria-hidden="true" />
            </span>
            {brand}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950">
            {title}
          </h1>
          <p className="mt-3 leading-7 text-slate-600">{description}</p>
          <p className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-900">
            {emailNotice}
          </p>
          <div className="mt-8">{children}</div>
          <p className="mt-7 text-sm text-slate-600">
            {alternateLabel}{' '}
            <Link
              href={alternateHref}
              className="font-semibold text-emerald-700 hover:text-emerald-800"
            >
              {alternateAction}
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}

import { ArrowRight } from 'lucide-react'
import { Link } from '@/i18n/navigation'

type AuthFormProps = {
  nameLabel?: string
  namePlaceholder?: string
  emailLabel: string
  emailPlaceholder: string
  passwordLabel: string
  passwordPlaceholder: string
  submitLabel: string
}

export function AuthForm({
  nameLabel,
  namePlaceholder,
  emailLabel,
  emailPlaceholder,
  passwordLabel,
  passwordPlaceholder,
  submitLabel,
}: AuthFormProps) {
  return (
    <form className="space-y-5">
      {nameLabel ? (
        <label className="block text-sm font-medium text-slate-800">
          {nameLabel}
          <input
            name="name"
            type="text"
            placeholder={namePlaceholder}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
          />
        </label>
      ) : null}
      <label className="block text-sm font-medium text-slate-800">
        {emailLabel}
        <input
          name="email"
          type="email"
          inputMode="email"
          placeholder={emailPlaceholder}
          className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
        />
      </label>
      <label className="block text-sm font-medium text-slate-800">
        {passwordLabel}
        <input
          name="password"
          type="password"
          placeholder={passwordPlaceholder}
          className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
        />
      </label>
      <Link
        href="/dashboard"
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3.5 font-semibold text-white shadow-lg shadow-emerald-900/10 transition hover:bg-emerald-800"
      >
        {submitLabel}
        <ArrowRight size={18} aria-hidden="true" />
      </Link>
    </form>
  )
}

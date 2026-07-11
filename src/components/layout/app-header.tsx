import { Sprout } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'

export async function AppHeader() {
  const t = await getTranslations('Navigation')

  return (
    <header className="border-b border-slate-200/80 bg-white/85 backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 font-semibold text-slate-950"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <Sprout size={19} aria-hidden="true" />
          </span>
          <span>{t('brand')}</span>
        </Link>
        <nav className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <Link
            href="/dashboard"
            className="rounded-lg px-3 py-2 transition hover:bg-slate-100 hover:text-slate-950"
          >
            {t('farm')}
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-slate-200 px-3 py-2 transition hover:border-slate-300 hover:text-slate-950"
          >
            {t('account')}
          </Link>
        </nav>
      </div>
    </header>
  )
}

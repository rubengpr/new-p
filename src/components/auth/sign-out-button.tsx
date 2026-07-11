'use client'

import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { useRouter } from '@/i18n/navigation'
import { signOut } from '@/lib/api/auth'

type SignOutButtonProps = { label: string }

export function SignOutButton({ label }: SignOutButtonProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleClick() {
    setIsSubmitting(true)
    try {
      await signOut()
      router.push('/login')
      router.refresh()
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <button
      type="button"
      disabled={isSubmitting}
      onClick={handleClick}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 transition hover:border-slate-300 hover:text-slate-950 disabled:opacity-50"
    >
      <LogOut size={14} aria-hidden="true" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}

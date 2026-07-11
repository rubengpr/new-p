'use client'

import { ArrowRight, LoaderCircle } from 'lucide-react'
import { useFormStatus } from 'react-dom'

type DemoLoginButtonProps = {
  label: string
  pendingLabel: string
}

export function DemoLoginButton({ label, pendingLabel }: DemoLoginButtonProps) {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3.5 font-semibold text-white shadow-lg shadow-emerald-900/10 transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? pendingLabel : label}
      {pending ? (
        <LoaderCircle className="animate-spin" size={18} aria-hidden="true" />
      ) : (
        <ArrowRight size={18} aria-hidden="true" />
      )}
    </button>
  )
}

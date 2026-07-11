'use client'

import { ErrorMessage } from '@/components/ui/error-message'

type PageErrorProps = { message: string; retryLabel: string; reset: () => void }

export function PageError({ message, retryLabel, reset }: PageErrorProps) {
  return (
    <main className="mx-auto max-w-xl px-5 py-24">
      <ErrorMessage message={message} />
      <button
        type="button"
        onClick={reset}
        className="mt-4 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white"
      >
        {retryLabel}
      </button>
    </main>
  )
}

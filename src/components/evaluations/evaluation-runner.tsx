'use client'

import { useState } from 'react'
import { LoaderCircle, Play } from 'lucide-react'
import { useRouter } from '@/i18n/navigation'
import { request } from '@/lib/api/client'
import { ErrorMessage } from '@/components/ui/error-message'

type EvaluationRunnerProps = {
  label: string
  runningLabel: string
  errorLabel: string
}

export function EvaluationRunner({
  label,
  runningLabel,
  errorLabel,
}: EvaluationRunnerProps) {
  const router = useRouter()
  const [running, setRunning] = useState(false)
  const [error, setError] = useState(false)

  async function run() {
    setRunning(true)
    setError(false)
    try {
      await request('/api/evaluations', {
        method: 'POST',
        body: JSON.stringify({}),
      })
      router.refresh()
    } catch {
      setError(true)
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="mb-6 flex flex-col items-start gap-3">
      <button
        type="button"
        onClick={run}
        disabled={running}
        className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
      >
        {running ? (
          <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
        ) : (
          <Play size={16} aria-hidden="true" />
        )}
        {running ? runningLabel : label}
      </button>
      {error ? <ErrorMessage message={errorLabel} /> : null}
    </div>
  )
}

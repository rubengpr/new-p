'use client'

import { useState, type FormEvent } from 'react'
import { ArrowRight, LoaderCircle, Play, ShieldCheck } from 'lucide-react'
import { useRouter } from '@/i18n/navigation'
import { createRun } from '@/lib/api/runs'
import { ErrorMessage } from '@/components/ui/error-message'

type AnalysisFormProps = {
  label: string
  title: string
  description: string
  defaultRequest: string
  privacy: string
  submit: string
  submitting: string
  requestRequired: string
  error: string
}

export function AnalysisForm(props: AnalysisFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string>()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const request = String(
      new FormData(event.currentTarget).get('request') ?? '',
    ).trim()
    if (!request) {
      setError(props.requestRequired)
      return
    }
    setError(undefined)
    setIsSubmitting(true)
    try {
      const run = await createRun({ request })
      router.push(`/runs/${run.id}`)
    } catch {
      setError(props.error)
      setIsSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-3xl bg-emerald-950 p-6 text-white shadow-xl shadow-emerald-950/10 sm:p-8"
    >
      <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
        <Play size={17} fill="currentColor" aria-hidden="true" /> {props.label}
      </div>
      <h2 className="mt-4 text-2xl font-semibold tracking-tight">
        {props.title}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-100/70">
        {props.description}
      </p>
      <textarea
        name="request"
        rows={3}
        defaultValue={props.defaultRequest}
        className="mt-6 w-full resize-none rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white outline-none transition placeholder:text-emerald-100/50 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-400/10"
      />
      {error ? (
        <div className="mt-3">
          <ErrorMessage message={error} />
        </div>
      ) : null}
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex max-w-lg items-start gap-2 text-xs leading-5 text-emerald-100/60">
          <ShieldCheck
            className="mt-0.5 shrink-0"
            size={15}
            aria-hidden="true"
          />{' '}
          {props.privacy}
        </p>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 disabled:cursor-wait disabled:opacity-70"
        >
          {isSubmitting ? (
            <LoaderCircle
              className="animate-spin"
              size={17}
              aria-hidden="true"
            />
          ) : null}
          {isSubmitting ? props.submitting : props.submit}
          {!isSubmitting ? <ArrowRight size={17} aria-hidden="true" /> : null}
        </button>
      </div>
    </form>
  )
}

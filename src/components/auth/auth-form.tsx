'use client'

import { useCallback, useState, type FormEvent } from 'react'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import { useRouter } from '@/i18n/navigation'
import { ensureAccess, signIn, signUp, verifySignup } from '@/lib/api/auth'
import { ErrorMessage } from '@/components/ui/error-message'
import { TurnstileWidget } from '@/components/auth/turnstile-widget'

type AuthFormProps = {
  mode: 'login' | 'signup'
  nameLabel?: string
  namePlaceholder?: string
  emailLabel: string
  emailPlaceholder: string
  passwordLabel: string
  passwordPlaceholder: string
  submitLabel: string
  submittingLabel: string
  validation: {
    nameRequired: string
    emailRequired: string
    emailInvalid: string
    passwordRequired: string
    passwordLength: string
    verificationRequired: string
    generic: string
  }
}

type FieldErrors = Partial<Record<'name' | 'email' | 'password', string>>

export function AuthForm({
  mode,
  nameLabel,
  namePlaceholder,
  emailLabel,
  emailPlaceholder,
  passwordLabel,
  passwordPlaceholder,
  submitLabel,
  submittingLabel,
  validation,
}: AuthFormProps) {
  const router = useRouter()
  const [errors, setErrors] = useState<FieldErrors>({})
  const [requestError, setRequestError] = useState<string>()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const handleTurnstileToken = useCallback(
    (token: string | null) => setTurnstileToken(token),
    [],
  )

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    const nextErrors: FieldErrors = {}

    if (mode === 'signup' && !name) nextErrors.name = validation.nameRequired
    if (!email) nextErrors.email = validation.emailRequired
    else if (!/^\S+@\S+\.\S+$/.test(email))
      nextErrors.email = validation.emailInvalid
    if (!password) nextErrors.password = validation.passwordRequired
    else if (password.length < 8)
      nextErrors.password = validation.passwordLength

    setErrors(nextErrors)
    setRequestError(undefined)
    if (Object.keys(nextErrors).length) return
    if (mode === 'signup' && !turnstileToken) {
      setRequestError(validation.verificationRequired)
      return
    }

    setIsSubmitting(true)
    try {
      if (mode === 'signup') {
        await verifySignup(turnstileToken as string)
        await signUp({ name, email, password })
        await ensureAccess(name)
      } else {
        await signIn({ email, password })
      }
      router.push('/dashboard')
      router.refresh()
    } catch {
      setRequestError(validation.generic)
    } finally {
      setIsSubmitting(false)
    }
  }

  const inputClass =
    'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100'

  return (
    <form className="space-y-5" noValidate onSubmit={handleSubmit}>
      {nameLabel ? (
        <label className="block text-sm font-medium text-slate-800">
          {nameLabel}
          <input
            name="name"
            type="text"
            autoComplete="name"
            placeholder={namePlaceholder}
            className={inputClass}
          />
          {errors.name ? (
            <span className="mt-1.5 block text-xs text-rose-700">
              {errors.name}
            </span>
          ) : null}
        </label>
      ) : null}
      <label className="block text-sm font-medium text-slate-800">
        {emailLabel}
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={emailPlaceholder}
          className={inputClass}
        />
        {errors.email ? (
          <span className="mt-1.5 block text-xs text-rose-700">
            {errors.email}
          </span>
        ) : null}
      </label>
      <label className="block text-sm font-medium text-slate-800">
        {passwordLabel}
        <input
          name="password"
          type="password"
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          placeholder={passwordPlaceholder}
          className={inputClass}
        />
        {errors.password ? (
          <span className="mt-1.5 block text-xs text-rose-700">
            {errors.password}
          </span>
        ) : null}
      </label>
      {mode === 'signup' ? (
        <TurnstileWidget onToken={handleTurnstileToken} />
      ) : null}
      {requestError ? <ErrorMessage message={requestError} /> : null}
      <button
        type="submit"
        disabled={isSubmitting}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3.5 font-semibold text-white shadow-lg shadow-emerald-900/10 transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-70"
      >
        {isSubmitting ? (
          <LoaderCircle className="animate-spin" size={18} aria-hidden="true" />
        ) : null}
        {isSubmitting ? submittingLabel : submitLabel}
        {!isSubmitting ? <ArrowRight size={18} aria-hidden="true" /> : null}
      </button>
    </form>
  )
}

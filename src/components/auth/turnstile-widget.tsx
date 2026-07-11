'use client'

import { useEffect, useRef } from 'react'

type TurnstileApi = {
  render(
    element: HTMLElement,
    options: {
      sitekey: string
      action: string
      callback(token: string): void
      'error-callback'(): void
      'expired-callback'(): void
    },
  ): string
  remove(widgetId: string): void
}

type TurnstileWindow = Window & { turnstile?: TurnstileApi }

type TurnstileWidgetProps = {
  onToken(token: string | null): void
}

export function TurnstileWidget({ onToken }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()
    if (!siteKey) {
      onToken(process.env.NODE_ENV === 'production' ? null : 'development')
      return
    }

    let widgetId: string | undefined
    let cancelled = false
    const render = () => {
      const api = (window as TurnstileWindow).turnstile
      if (!api || !containerRef.current || widgetId || cancelled) return
      widgetId = api.render(containerRef.current, {
        sitekey: siteKey,
        action: 'signup',
        callback: (token) => onToken(token),
        'error-callback': () => onToken(null),
        'expired-callback': () => onToken(null),
      })
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-almond-turnstile]',
    )
    if (existing) {
      if ((window as TurnstileWindow).turnstile) render()
      else existing.addEventListener('load', render, { once: true })
    } else {
      const script = document.createElement('script')
      script.src =
        'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.defer = true
      script.dataset.almondTurnstile = 'true'
      script.addEventListener('load', render, { once: true })
      document.head.appendChild(script)
    }

    return () => {
      cancelled = true
      if (widgetId) (window as TurnstileWindow).turnstile?.remove(widgetId)
    }
  }, [onToken])

  return <div ref={containerRef} />
}

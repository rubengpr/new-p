import {
  IntegrationRequestError,
  IntegrationUnavailableError,
} from '@/lib/integrations/errors'
import { fetchWithTimeout } from '@/lib/integrations/fetch'
import { assertServerOnly } from '@/lib/integrations/server-only'

assertServerOnly()

export type TurnstileResult = {
  valid: boolean
  configured: boolean
  bypassed: boolean
}

type TurnstilePayload = {
  success?: unknown
  hostname?: unknown
  action?: unknown
}

export async function verifyTurnstile(
  token: string,
  remoteIp?: string,
): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim()
  if (!secret) {
    if (process.env.NODE_ENV !== 'production') {
      return { valid: true, configured: false, bypassed: true }
    }
    throw new IntegrationUnavailableError('Turnstile unavailable')
  }

  const response = await fetchWithTimeout(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret,
        response: token,
        ...(remoteIp ? { remoteip: remoteIp } : {}),
      }),
    },
    8_000,
  )
  if (!response.ok) {
    throw new IntegrationRequestError('Turnstile request failed')
  }

  const payload = (await response.json()) as TurnstilePayload
  const expectedHostname = process.env.TURNSTILE_EXPECTED_HOSTNAME?.trim()
  const expectedAction =
    process.env.TURNSTILE_EXPECTED_ACTION?.trim() || 'signup'
  const hostnameMatches =
    !expectedHostname || payload.hostname === expectedHostname
  const actionMatches = !payload.action || payload.action === expectedAction

  return {
    valid: payload.success === true && hostnameMatches && actionMatches,
    configured: true,
    bypassed: false,
  }
}

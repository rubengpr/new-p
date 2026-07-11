import { IntegrationRequestError } from '@/lib/integrations/errors'
import { assertServerOnly } from '@/lib/integrations/server-only'

assertServerOnly()

export async function fetchWithTimeout(
  input: string | URL,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  try {
    return await fetch(input, {
      ...init,
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch {
    throw new IntegrationRequestError('Integration request failed')
  }
}

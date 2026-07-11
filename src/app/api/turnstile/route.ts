import { NextResponse } from 'next/server'
import { IntegrationUnavailableError } from '@/lib/integrations/errors'
import { verifyTurnstile } from '@/lib/integrations/turnstile/client'
import { isNonEmptyString } from '@/lib/integrations/validation'

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json()
    const token =
      typeof body === 'object' && body !== null && 'token' in body
        ? body.token
        : undefined
    if (!isNonEmptyString(token, 2048)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    const forwardedFor = request.headers.get('x-forwarded-for')
    const remoteIp = forwardedFor?.split(',')[0]?.trim()
    const result = await verifyTurnstile(token, remoteIp)
    if (!result.valid) {
      return NextResponse.json(
        { error: 'Verification failed' },
        { status: 403 },
      )
    }
    return NextResponse.json({ success: true, data: result }, { status: 200 })
  } catch (error) {
    const status = error instanceof IntegrationUnavailableError ? 503 : 502
    return NextResponse.json({ error: 'Verification unavailable' }, { status })
  }
}

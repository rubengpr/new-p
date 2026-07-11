import { IntegrationRequestError } from '@/lib/integrations/errors'
import { fetchWithTimeout } from '@/lib/integrations/fetch'
import { assertServerOnly } from '@/lib/integrations/server-only'

assertServerOnly()

export type EmailMessage = {
  to: string
  subject: string
  text: string
  html: string
  idempotencyKey: string
}

export type EmailResult =
  | { sent: true; providerId: string }
  | { sent: false; reason: 'provider_unavailable' }

export interface EmailProvider {
  send(message: EmailMessage): Promise<EmailResult>
}

class NoopEmailProvider implements EmailProvider {
  async send(): Promise<EmailResult> {
    return { sent: false, reason: 'provider_unavailable' }
  }
}

class ResendEmailProvider implements EmailProvider {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async send(message: EmailMessage): Promise<EmailResult> {
    const response = await fetchWithTimeout(
      'https://api.resend.com/emails',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': message.idempotencyKey,
          'User-Agent': 'Almond/1.0',
        },
        body: JSON.stringify({
          from: this.from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
          html: message.html,
        }),
      },
      10_000,
    )

    if (!response.ok) throw new IntegrationRequestError('Email request failed')
    const payload: unknown = await response.json()
    if (
      typeof payload !== 'object' ||
      payload === null ||
      !('id' in payload) ||
      typeof payload.id !== 'string'
    ) {
      throw new IntegrationRequestError('Email response invalid')
    }
    return { sent: true, providerId: payload.id }
  }
}

export function createEmailProvider(): EmailProvider {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  const from = process.env.EMAIL_FROM?.trim()
  return apiKey && from
    ? new ResendEmailProvider(apiKey, from)
    : new NoopEmailProvider()
}

import { NextResponse } from 'next/server'
import { loadExecutionReport } from '@/lib/integrations/execution-report'
import { createEmailProvider } from '@/lib/integrations/resend/client'
import { buildNotificationEmail } from '@/lib/integrations/resend/report'
import { isLocale, isUuid } from '@/lib/integrations/validation'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json()
    if (typeof body !== 'object' || body === null) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }
    const runId = 'runId' in body ? body.runId : undefined
    const locale =
      'locale' in body && isLocale(body.locale) ? body.locale : 'es'
    if (!isUuid(runId)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    const supabase = await createClient()
    const { data, error } = await supabase.auth.getUser()
    if (error || !data.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const report = await loadExecutionReport(supabase, runId, data.user.id)
    if (!report) {
      return NextResponse.json(
        { error: 'Execution not found' },
        { status: 404 },
      )
    }

    const configuredOrigin = process.env.APP_URL?.trim()
    const origin = configuredOrigin || new URL(request.url).origin
    const traceUrl = new URL(`/${locale}/runs/${runId}`, origin).toString()
    const email = buildNotificationEmail(report, traceUrl)
    const result = await createEmailProvider().send({
      to: data.user.email,
      ...email,
      idempotencyKey: `almond-run-${runId}`,
    })

    return NextResponse.json(
      { success: true, data: result },
      { status: result.sent ? 200 : 202 },
    )
  } catch {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    )
  }
}

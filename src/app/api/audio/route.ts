import { NextResponse } from 'next/server'
import { generateSpeech } from '@/lib/integrations/elevenlabs/client'
import { buildAudioBriefing } from '@/lib/integrations/elevenlabs/briefing'
import { IntegrationUnavailableError } from '@/lib/integrations/errors'
import { loadExecutionReport } from '@/lib/integrations/execution-report'
import { isUuid } from '@/lib/integrations/validation'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json()
    const runId =
      typeof body === 'object' && body !== null && 'runId' in body
        ? body.runId
        : undefined
    if (!isUuid(runId)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    const supabase = await createClient()
    const { data, error } = await supabase.auth.getUser()
    if (error || !data.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const report = await loadExecutionReport(supabase, runId, data.user.id)
    if (!report) {
      return NextResponse.json(
        { error: 'Execution not found' },
        { status: 404 },
      )
    }

    const audio = await generateSpeech(buildAudioBriefing(report))
    return new Response(audio, {
      status: 200,
      headers: {
        'Cache-Control': 'private, no-store',
        'Content-Disposition': `inline; filename="almond-${runId}.mp3"`,
        'Content-Type': 'audio/mpeg',
      },
    })
  } catch (error) {
    const status = error instanceof IntegrationUnavailableError ? 503 : 502
    return NextResponse.json({ error: 'Audio unavailable' }, { status })
  }
}

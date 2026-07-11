import { NextResponse } from 'next/server'
import { validateEvaluationInput } from '@/app/api/evaluations/validation'
import { getAuthenticatedUser } from '@/app/api/runs/auth'
import { runEvaluations } from '@/lib/services/evaluation-service'
import { recordEvaluation } from '@/lib/db/evaluations'

const definitionKeys: Record<string, string> = {
  'clear-deficit': 'clear_deficit',
  'deficit-with-rain': 'rain_delay',
  'healthy-moisture': 'healthy',
  'incomplete-data': 'missing_data',
  'sensor-anomaly': 'sensor_anomaly',
  'reduced-summary-routing': 'summary_routing',
}

export async function POST(request: Request) {
  let user
  try {
    user = await getAuthenticatedUser()
  } catch {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    )
  }
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const validated = validateEvaluationInput(body)
  if (!validated.success) {
    return NextResponse.json({ error: validated.error }, { status: 422 })
  }

  try {
    const report = await runEvaluations(validated.data.caseNames)
    await Promise.all(
      report.results.map((result) =>
        recordEvaluation({
          actualDecision: result.actualDecision ?? 'escalar',
          definitionKey: definitionKeys[result.id],
          version: report.version,
        }),
      ),
    )
    return NextResponse.json({ success: true, data: report }, { status: 200 })
  } catch {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    )
  }
}

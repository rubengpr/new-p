import { NextResponse } from 'next/server'
import { validateEvaluationInput } from '@/app/api/evaluations/validation'
import { getAuthenticatedUser } from '@/app/api/runs/auth'
import { runEvaluations } from '@/lib/services/evaluation-service'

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
    return NextResponse.json({ success: true, data: report }, { status: 200 })
  } catch {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    )
  }
}

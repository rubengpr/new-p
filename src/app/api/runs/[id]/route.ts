import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/app/api/runs/auth'
import { validateRunId } from '@/app/api/runs/validation'
import {
  AgencyRuntimeUnavailableError,
  getAgencyRuntime,
} from '@/lib/services/agency-runtime'

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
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

  const { id } = await context.params
  const validated = validateRunId(id)
  if (!validated.success) {
    return NextResponse.json({ error: validated.error }, { status: 400 })
  }

  try {
    const run = await getAgencyRuntime().getRun(validated.data, user.id)
    if (!run) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
    return NextResponse.json({ success: true, data: run }, { status: 200 })
  } catch (error) {
    if (error instanceof AgencyRuntimeUnavailableError) {
      return NextResponse.json(
        { error: 'Service unavailable' },
        { status: 503 },
      )
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    )
  }
}

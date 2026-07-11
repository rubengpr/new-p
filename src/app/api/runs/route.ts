import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/app/api/runs/auth'
import { validateCreateRun } from '@/app/api/runs/validation'
import { RunContextNotFoundError } from '@/lib/services/agency-service'
import {
  AgencyRuntimeUnavailableError,
  getAgencyRuntime,
} from '@/lib/services/agency-runtime'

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

  const validated = validateCreateRun(body)
  if (!validated.success) {
    return NextResponse.json({ error: validated.error }, { status: 422 })
  }

  try {
    const execution = await getAgencyRuntime().execute({
      userId: user.id,
      ...validated.data,
    })
    return NextResponse.json(
      { success: true, data: execution },
      { status: 201 },
    )
  } catch (error) {
    if (error instanceof RunContextNotFoundError) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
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

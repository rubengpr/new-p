import { NextResponse } from 'next/server'
import { validateAccessInput } from '@/app/api/access/validation'
import { ensureUserAccess } from '@/lib/db/access'

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }
  const validated = validateAccessInput(body)
  if (!validated.success) {
    return NextResponse.json({ error: validated.error }, { status: 422 })
  }
  try {
    const access = await ensureUserAccess(validated.data.name)
    return NextResponse.json(
      { success: true, data: { farmId: access.farmId } },
      { status: 200 },
    )
  } catch (error) {
    const status =
      error instanceof Error && error.message === 'Unauthorized' ? 401 : 500
    return NextResponse.json(
      { error: status === 401 ? 'Unauthorized' : 'Internal server error' },
      { status },
    )
  }
}

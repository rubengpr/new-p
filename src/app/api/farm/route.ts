import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/db/access'
import { getFarmOverview } from '@/lib/db/overview'

export async function GET() {
  try {
    await getAuthenticatedUser()
    const overview = await getFarmOverview()
    return NextResponse.json({ success: true, data: overview }, { status: 200 })
  } catch (error) {
    const status =
      error instanceof Error && error.message === 'Unauthorized' ? 401 : 500
    return NextResponse.json(
      { error: status === 401 ? 'Unauthorized' : 'Internal server error' },
      { status },
    )
  }
}

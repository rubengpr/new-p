import { NextResponse } from 'next/server'
import { IntegrationUnavailableError } from '@/lib/integrations/errors'
import { searchOfficialWeather } from '@/lib/integrations/linkup/client'
import { isNonEmptyString } from '@/lib/integrations/validation'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.getUser()
    if (error || !data.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body: unknown = await request.json()
    const location =
      typeof body === 'object' && body !== null && 'location' in body
        ? body.location
        : undefined
    if (!isNonEmptyString(location, 200)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    const evidence = await searchOfficialWeather(location.trim())
    return NextResponse.json(
      {
        success: true,
        data: {
          evidence,
          role: 'evidence_only',
        },
      },
      { status: 200 },
    )
  } catch (error) {
    const status = error instanceof IntegrationUnavailableError ? 503 : 502
    return NextResponse.json(
      { error: 'Weather evidence unavailable' },
      { status },
    )
  }
}

import {
  IntegrationRequestError,
  IntegrationUnavailableError,
} from '@/lib/integrations/errors'
import { fetchWithTimeout } from '@/lib/integrations/fetch'
import {
  normalizeWeatherEvidence,
  OFFICIAL_WEATHER_DOMAINS,
  type WeatherEvidence,
} from '@/lib/integrations/linkup/normalize'
import { assertServerOnly } from '@/lib/integrations/server-only'

assertServerOnly()

export async function searchOfficialWeather(
  location: string,
): Promise<WeatherEvidence[]> {
  const apiKey = process.env.LINKUP_API_KEY?.trim()
  if (!apiKey) {
    throw new IntegrationUnavailableError(
      'Weather evidence provider unavailable',
    )
  }

  const response = await fetchWithTimeout(
    'https://api.linkup.so/v1/search',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: `Busca la previsión oficial de lluvia y las alertas meteorológicas vigentes para ${location}. Devuelve sólo información publicada por organismos oficiales.`,
        depth: 'standard',
        outputType: 'searchResults',
        includeDomains: OFFICIAL_WEATHER_DOMAINS,
        maxResults: 6,
      }),
    },
    8_000,
  )

  if (!response.ok) {
    throw new IntegrationRequestError('Weather evidence request failed')
  }
  const evidence = normalizeWeatherEvidence(await response.json())
  if (evidence.length === 0) {
    throw new IntegrationRequestError('Weather evidence unavailable')
  }
  return evidence
}

export type WeatherEvidence = {
  title: string
  url: string
  snippet: string
}

export const OFFICIAL_WEATHER_DOMAINS = [
  'aemet.es',
  'meteocat.gencat.cat',
  'interior.gencat.cat',
  'proteccioncivil.es',
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isOfficialUrl(value: string): boolean {
  try {
    const hostname = new URL(value).hostname.toLowerCase()
    return OFFICIAL_WEATHER_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
    )
  } catch {
    return false
  }
}

export function normalizeWeatherEvidence(payload: unknown): WeatherEvidence[] {
  if (!isRecord(payload) || !Array.isArray(payload.results)) return []
  return payload.results
    .filter(isRecord)
    .map((result) => ({
      title: typeof result.name === 'string' ? result.name.trim() : '',
      url: typeof result.url === 'string' ? result.url.trim() : '',
      snippet: typeof result.content === 'string' ? result.content.trim() : '',
    }))
    .filter(
      (result) => result.title && result.snippet && isOfficialUrl(result.url),
    )
    .slice(0, 6)
}

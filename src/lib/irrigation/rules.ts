import type {
  Decision,
  ParcelAnalysis,
  ParcelSnapshot,
  Recommendation,
  WeatherForecast,
} from '@/lib/irrigation/types'

const HOUR_MS = 60 * 60 * 1000

function isFiniteNumber(value: number | null): value is number {
  return value !== null && Number.isFinite(value)
}

function isValidTimestamp(value: string | null): value is string {
  return value !== null && Number.isFinite(new Date(value).getTime())
}

export function analyzeParcel(
  parcel: ParcelSnapshot,
  options: { requirePreviousReading: boolean },
): ParcelAnalysis {
  const issues: ParcelAnalysis['issues'] = []
  if (
    !parcel.crop ||
    !isFiniteNumber(parcel.moisture) ||
    !isFiniteNumber(parcel.minimumMoisture) ||
    !isFiniteNumber(parcel.maximumMoisture) ||
    parcel.minimumMoisture > parcel.maximumMoisture ||
    !isValidTimestamp(parcel.updatedAt) ||
    (options.requirePreviousReading &&
      (!isFiniteNumber(parcel.previousMoisture) ||
        !isValidTimestamp(parcel.previousUpdatedAt)))
  ) {
    issues.push('missing_essential_reading')
  }

  const currentTime = parcel.updatedAt
    ? new Date(parcel.updatedAt).getTime()
    : Number.NaN
  const previousTime = parcel.previousUpdatedAt
    ? new Date(parcel.previousUpdatedAt).getTime()
    : Number.NaN
  const elapsedMs = currentTime - previousTime
  const moistureDelta =
    parcel.moisture === null || parcel.previousMoisture === null
      ? null
      : Math.abs(parcel.moisture - parcel.previousMoisture)
  const elapsedMinutes = Number.isFinite(elapsedMs)
    ? Math.round(elapsedMs / 60_000)
    : null

  if (
    moistureDelta !== null &&
    moistureDelta > 20 &&
    elapsedMs >= 0 &&
    elapsedMs < HOUR_MS
  ) {
    issues.push('sensor_anomaly')
  }

  return {
    parcelId: parcel.id,
    issues: [...new Set(issues)],
    moistureDelta,
    elapsedMinutes,
    evidence: [
      {
        code: 'current_moisture',
        label: 'Humedad actual',
        value: parcel.moisture === null ? 'sin dato' : `${parcel.moisture}%`,
        source: 'parcel_reading',
      },
      {
        code: 'minimum_moisture',
        label: 'Umbral mínimo',
        value:
          parcel.minimumMoisture === null
            ? 'sin dato'
            : `${parcel.minimumMoisture}%`,
        source: 'parcel_configuration',
      },
      ...(moistureDelta === null
        ? []
        : [
            {
              code: 'moisture_delta',
              label: 'Cambio de humedad',
              value: `${moistureDelta} puntos en ${elapsedMinutes ?? 'tiempo desconocido'} minutos`,
              source: 'parcel_reading',
            },
          ]),
    ],
  }
}

function recommendation(
  parcel: ParcelSnapshot,
  decision: Decision,
  input: Omit<Recommendation, 'parcelId' | 'parcelName' | 'decision'>,
): Recommendation {
  return {
    parcelId: parcel.id,
    parcelName: parcel.name,
    decision,
    ...input,
  }
}

export function decideIrrigation(input: {
  parcel: ParcelSnapshot
  analysis: ParcelAnalysis
  forecast?: WeatherForecast
  rainThresholdMm: number
  reviewAt: string
  workflow: 'full_analysis' | 'sensor_diagnosis'
}): Recommendation {
  const { parcel, analysis, forecast, workflow } = input
  const evidence = [...analysis.evidence, ...(forecast?.evidence ?? [])]

  if (analysis.issues.includes('missing_essential_reading')) {
    return recommendation(parcel, 'escalar', {
      confidence: 1,
      explanation:
        'Falta una lectura esencial y no es seguro decidir el riego.',
      nextStep:
        'Completar o verificar las lecturas antes de emitir otra recomendación.',
      scheduledReviewAt: null,
      evidence,
    })
  }

  if (analysis.issues.includes('sensor_anomaly')) {
    return recommendation(parcel, 'escalar', {
      confidence: 1,
      explanation:
        'La humedad cambió más de 20 puntos en menos de una hora; el sensor requiere inspección.',
      nextStep: 'Inspeccionar el sensor y confirmar manualmente la humedad.',
      scheduledReviewAt: null,
      evidence,
    })
  }

  if (workflow === 'sensor_diagnosis') {
    return recommendation(parcel, 'no_regar', {
      confidence: 0.9,
      explanation:
        'Las lecturas disponibles no muestran una anomalía determinista.',
      nextStep: 'Mantener la monitorización del sensor; no se ordena riego.',
      scheduledReviewAt: null,
      evidence,
    })
  }

  if (parcel.moisture === null || parcel.minimumMoisture === null) {
    throw new Error('Parcel analysis did not flag missing essential readings')
  }

  if (parcel.moisture >= parcel.minimumMoisture) {
    return recommendation(parcel, 'no_regar', {
      confidence: 0.98,
      explanation:
        'La humedad está dentro o por encima del mínimo configurado.',
      nextStep: 'Continuar la monitorización habitual; no se ordena riego.',
      scheduledReviewAt: null,
      evidence,
    })
  }

  if (
    !forecast ||
    forecast.rainMm === null ||
    !Number.isFinite(forecast.rainMm) ||
    forecast.rainMm < 0
  ) {
    return recommendation(parcel, 'escalar', {
      confidence: 1,
      explanation:
        'Falta la previsión de lluvia necesaria para una parcela con déficit.',
      nextStep: 'Obtener una previsión válida antes de recomendar riego.',
      scheduledReviewAt: null,
      evidence,
    })
  }

  if (forecast.rainMm >= input.rainThresholdMm) {
    return recommendation(parcel, 'esperar', {
      confidence: 0.95,
      explanation: `La lluvia prevista (${forecast.rainMm} mm) alcanza el umbral configurado (${input.rainThresholdMm} mm).`,
      nextStep:
        'Esperar a la lluvia y revisar de nuevo la humedad en el horario programado.',
      scheduledReviewAt: input.reviewAt,
      evidence,
    })
  }

  return recommendation(parcel, 'regar', {
    confidence: 0.97,
    explanation: `La humedad está bajo el mínimo y la lluvia prevista (${forecast.rainMm} mm) no alcanza el umbral (${input.rainThresholdMm} mm).`,
    nextStep:
      'Registrar y comunicar la recomendación de riego para revisión del técnico.',
    scheduledReviewAt: null,
    evidence,
  })
}

export function aggregateDecision(decisions: Decision[]): Decision | null {
  const priority: Decision[] = ['escalar', 'regar', 'esperar', 'no_regar']
  return priority.find((decision) => decisions.includes(decision)) ?? null
}

const UNSAFE_OPERATIONAL_CLAIMS = [
  /v[aá]lvul(?:a|as) (?:activada|abierta|accionada)/i,
  /maquinaria (?:activada|accionada)/i,
  /irrigation (?:was )?(?:started|activated)/i,
]

export function assertSafeOperationalLanguage(values: string[]): void {
  if (
    values.some((value) =>
      UNSAFE_OPERATIONAL_CLAIMS.some((pattern) => pattern.test(value)),
    )
  ) {
    throw new Error('Unsafe operational claim')
  }
}

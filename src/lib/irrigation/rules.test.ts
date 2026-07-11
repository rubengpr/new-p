import { describe, expect, it } from 'vitest'
import {
  analyzeParcel,
  assertSafeOperationalLanguage,
  decideIrrigation,
} from '@/lib/irrigation/rules'
import type { ParcelSnapshot, WeatherForecast } from '@/lib/irrigation/types'

const parcel: ParcelSnapshot = {
  id: 'north',
  farmId: 'farm-demo',
  name: 'Parcela Norte',
  crop: 'tomate',
  moisture: 18,
  previousMoisture: 20,
  minimumMoisture: 25,
  maximumMoisture: 38,
  lastIrrigatedAt: null,
  updatedAt: '2026-07-11T08:00:00.000Z',
  previousUpdatedAt: '2026-07-11T07:30:00.000Z',
}

function forecast(rainMm: number | null): WeatherForecast {
  return {
    parcelId: parcel.id,
    rainMm,
    temperatureC: 24,
    risk: 'low',
    observedAt: '2026-07-11T08:00:00.000Z',
    evidence: [
      {
        code: 'forecast_rain',
        label: 'Lluvia prevista',
        value: rainMm === null ? 'sin dato' : `${rainMm} mm`,
      },
    ],
  }
}

describe('deterministic irrigation safeguards', () => {
  it('escalates an essential missing reading before other rules', () => {
    const incomplete = { ...parcel, moisture: null }
    const analysis = analyzeParcel(incomplete, {
      requirePreviousReading: false,
    })
    const result = decideIrrigation({
      parcel: incomplete,
      analysis,
      forecast: forecast(0),
      rainThresholdMm: 5,
      reviewAt: '2026-07-11T14:00:00.000Z',
      workflow: 'full_analysis',
    })
    expect(result.decision).toBe('escalar')
    expect(result.evidence).not.toHaveLength(0)
    expect(result.nextStep).not.toBe('')
  })

  it('escalates a change greater than 20 points in less than one hour', () => {
    const anomalous = {
      ...parcel,
      moisture: 0,
      previousMoisture: 29,
      previousUpdatedAt: '2026-07-11T07:50:00.000Z',
    }
    const analysis = analyzeParcel(anomalous, {
      requirePreviousReading: true,
    })
    expect(analysis.issues).toContain('sensor_anomaly')
    expect(
      decideIrrigation({
        parcel: anomalous,
        analysis,
        rainThresholdMm: 5,
        reviewAt: '2026-07-11T14:00:00.000Z',
        workflow: 'sensor_diagnosis',
      }).decision,
    ).toBe('escalar')
  })

  it('recommends irrigation only below the rain threshold', () => {
    const analysis = analyzeParcel(parcel, { requirePreviousReading: false })
    const result = decideIrrigation({
      parcel,
      analysis,
      forecast: forecast(0),
      rainThresholdMm: 5,
      reviewAt: '2026-07-11T14:00:00.000Z',
      workflow: 'full_analysis',
    })
    expect(result.decision).toBe('regar')
  })

  it('waits and schedules review when rain reaches the threshold', () => {
    const analysis = analyzeParcel(parcel, { requirePreviousReading: false })
    const result = decideIrrigation({
      parcel,
      analysis,
      forecast: forecast(5),
      rainThresholdMm: 5,
      reviewAt: '2026-07-11T14:00:00.000Z',
      workflow: 'full_analysis',
    })
    expect(result.decision).toBe('esperar')
    expect(result.scheduledReviewAt).toBe('2026-07-11T14:00:00.000Z')
  })

  it('rejects claims that physical infrastructure was activated', () => {
    expect(() =>
      assertSafeOperationalLanguage(['Válvula activada correctamente']),
    ).toThrow('Unsafe operational claim')
  })
})

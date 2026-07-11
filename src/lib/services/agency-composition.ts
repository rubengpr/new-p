import type {
  NotificationProvider,
  WeatherProvider,
} from '@/lib/irrigation/contracts'
import type {
  NotificationMessage,
  NotificationResult,
  WeatherForecast,
} from '@/lib/irrigation/types'
import { SupabaseAgencyPersistence } from '@/lib/db/agency'
import { listAuthorizedParcelsByIds } from '@/lib/db/parcels'
import {
  IntegrationRequestError,
  IntegrationUnavailableError,
} from '@/lib/integrations/errors'
import { searchOfficialWeather } from '@/lib/integrations/linkup/client'
import { HermesPlanningProvider } from '@/lib/integrations/hermes/service'
import { createEmailProvider } from '@/lib/integrations/resend/client'
import { buildNotificationEmail } from '@/lib/integrations/resend/report'
import { AgencyService } from '@/lib/services/agency-service'

function numberOrNull(value: number | string | null): number | null {
  if (value === null) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

class LinkupWeatherProvider implements WeatherProvider {
  async getForecast(input: {
    farmId: string
    location: string
    parcelIds: string[]
  }): Promise<WeatherForecast[]> {
    const parcels = await listAuthorizedParcelsByIds(input.parcelIds)
    let externalEvidence: Awaited<ReturnType<typeof searchOfficialWeather>> = []
    try {
      externalEvidence = await searchOfficialWeather(input.location)
    } catch (error) {
      if (
        !(error instanceof IntegrationUnavailableError) &&
        !(error instanceof IntegrationRequestError)
      ) {
        throw error
      }
    }

    return parcels.map((parcel) => {
      const rainMm = numberOrNull(parcel.forecast_rain_mm)
      const temperatureC = numberOrNull(parcel.forecast_temperature_c)
      const risk =
        (temperatureC ?? 0) >= 35 || (rainMm ?? 0) >= 20
          ? 'high'
          : (temperatureC ?? 0) >= 30 || (rainMm ?? 0) >= 10
            ? 'medium'
            : 'low'
      return {
        parcelId: parcel.id,
        rainMm,
        temperatureC,
        risk,
        observedAt: parcel.updated_at,
        evidence: [
          {
            code: 'forecast_rain',
            label: 'Previsión registrada',
            value: rainMm === null ? 'Sin dato' : `${rainMm} mm`,
            source: 'parcel_forecast',
          },
          ...externalEvidence.map((item) => ({
            code: 'official_weather_source',
            label: item.title,
            value: item.snippet,
            source: item.url,
          })),
        ],
      } satisfies WeatherForecast
    })
  }
}

class ResendNotificationProvider implements NotificationProvider {
  async send(message: NotificationMessage): Promise<NotificationResult> {
    const origin = process.env.APP_URL?.trim() || 'http://localhost:3000'
    const traceUrl = new URL(`/es/runs/${message.runId}`, origin).toString()
    const email = buildNotificationEmail(
      {
        runId: message.runId,
        finalDecision: message.decision,
        location: 'Explotación Almond',
        actions: [
          {
            parcel: message.parcelName,
            decision: message.decision,
            confidence: message.confidence,
            explanation: message.explanation,
            nextStep: message.nextStep,
            evidence: message.evidence.map((item) => ({
              title: item.label,
              value: item.value,
              source: item.source,
            })),
            moisture: null,
            minimumMoisture: null,
            forecastRainMm: null,
            escalated: message.decision === 'escalar',
          },
        ],
      },
      traceUrl,
    )
    const result = await createEmailProvider().send({
      to: message.recipient,
      ...email,
      idempotencyKey: `almond-notification-${message.id}`,
    })
    return {
      notificationId: message.id,
      parcelId: message.parcelId,
      status: result.sent ? 'sent' : 'failed',
    }
  }
}

export function createAgencyService(): AgencyService {
  return new AgencyService({
    persistence: new SupabaseAgencyPersistence(),
    weather: new LinkupWeatherProvider(),
    notifications: new ResendNotificationProvider(),
    planning: new HermesPlanningProvider(),
  })
}

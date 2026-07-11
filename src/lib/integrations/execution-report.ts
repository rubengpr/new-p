import type { SupabaseClient } from '@supabase/supabase-js'
import { assertServerOnly } from '@/lib/integrations/server-only'

assertServerOnly()

export type ReportEvidence = {
  title: string
  value: string
  source?: string
}

export type ReportAction = {
  parcel: string
  decision: string
  confidence: number | null
  explanation: string
  nextStep: string
  evidence: ReportEvidence[]
  moisture: number | null
  minimumMoisture: number | null
  forecastRainMm: number | null
  escalated: boolean
}

export type ExecutionReport = {
  runId: string
  finalDecision: string
  location: string
  actions: ReportAction[]
}

type JsonRecord = Record<string, unknown>

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function records(value: unknown): JsonRecord[] {
  return Array.isArray(value) ? value.filter(isRecord) : []
}

function relation(value: unknown): JsonRecord | null {
  if (isRecord(value)) return value
  return records(value)[0] ?? null
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function numberOrNull(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function decisionLabel(value: string): string {
  const labels: Record<string, string> = {
    regar: 'Irrigate',
    esperar: 'Wait',
    no_regar: 'Do not irrigate',
    escalar: 'Escalate',
  }

  return labels[value] ?? value
}

function normalizeEvidence(value: unknown): ReportEvidence[] {
  return records(value)
    .map((item) => ({
      title: text(item.title, text(item.label, text(item.code, 'Evidence'))),
      value: text(item.value, text(item.snippet, text(item.content))),
      source: text(item.source, text(item.url)) || undefined,
    }))
    .filter((item) => item.value)
    .slice(0, 12)
}

export async function loadExecutionReport(
  client: SupabaseClient,
  runId: string,
  userId: string,
): Promise<ExecutionReport | null> {
  const { data, error } = await client
    .from('runs')
    .select(
      `
        id,
        user_id,
        final_decision,
        farms!inner(location),
        actions(
          parcel_id,
          type,
          explanation,
          confidence,
          scheduled_for,
          parcels!inner(name, moisture, minimum_moisture, forecast_rain_mm)
        ),
        run_steps(agent, evidence, output)
      `,
    )
    .eq('id', runId)
    .eq('user_id', userId)
    .maybeSingle()

  if (error || !isRecord(data)) return null

  const specialistSteps = records(data.run_steps).filter(
    (step) => step.agent === 'irrigation_specialist',
  )

  const actions = records(data.actions).map((action) => {
    const parcel = relation(action.parcels)
    const parcelId = text(action.parcel_id)
    const specialist = specialistSteps.find((step) => {
      const output = relation(step.output)
      return output && text(output.parcelId) === parcelId
    })
    const output = specialist ? relation(specialist.output) : null
    const rawDecision = text(action.type, text(output?.decision, 'escalar'))
    const scheduledFor = text(action.scheduled_for)
    const nextStep = text(
      output?.nextStep,
      scheduledFor
        ? `Review the parcel again on ${scheduledFor}.`
        : 'Review the recommendation and confirm the next field check.',
    )

    return {
      parcel: text(parcel?.name, 'Parcel'),
      decision: decisionLabel(rawDecision),
      confidence: numberOrNull(action.confidence),
      explanation: text(action.explanation, text(output?.explanation)),
      nextStep,
      evidence: normalizeEvidence(specialist?.evidence),
      moisture: numberOrNull(parcel?.moisture),
      minimumMoisture: numberOrNull(parcel?.minimum_moisture),
      forecastRainMm: numberOrNull(parcel?.forecast_rain_mm),
      escalated: rawDecision === 'escalar',
    }
  })

  if (actions.length === 0) return null

  return {
    runId: text(data.id, runId),
    finalDecision: decisionLabel(text(data.final_decision, 'escalar')),
    location: text(relation(data.farms)?.location, 'Almond Farm'),
    actions,
  }
}

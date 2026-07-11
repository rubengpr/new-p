import { IntegrationRequestError } from '@/lib/integrations/errors'
import type { PlanningProposal, PlanningStep } from '@/lib/irrigation/contracts'

const SPECIALIST_AGENTS = new Set<PlanningStep['agent']>([
  'parcel_analyst',
  'weather_analyst',
  'irrigation_specialist',
  'operations_agent',
])

function invalidPlan(): never {
  throw new IntegrationRequestError('Hermes returned an invalid plan')
}

function extractJson(value: string): unknown {
  const firstBrace = value.indexOf('{')
  const lastBrace = value.lastIndexOf('}')
  if (firstBrace < 0 || lastBrace <= firstBrace) invalidPlan()

  try {
    return JSON.parse(value.slice(firstBrace, lastBrace + 1))
  } catch {
    return invalidPlan()
  }
}

export function parseHermesPlan(content: string): PlanningProposal {
  const value = extractJson(content)
  if (typeof value !== 'object' || value === null) invalidPlan()

  const steps = 'steps' in value ? value.steps : undefined
  const summary = 'summary' in value ? value.summary : undefined
  if (!Array.isArray(steps) || typeof summary !== 'string') invalidPlan()

  const seen = new Set<PlanningStep['agent']>()
  const normalized: PlanningStep[] = steps.map((step) => {
    if (typeof step !== 'object' || step === null) invalidPlan()
    const agent = 'agent' in step ? step.agent : undefined
    const objective = 'objective' in step ? step.objective : undefined
    if (
      typeof agent !== 'string' ||
      !SPECIALIST_AGENTS.has(agent as PlanningStep['agent']) ||
      seen.has(agent as PlanningStep['agent']) ||
      typeof objective !== 'string' ||
      objective.trim().length === 0 ||
      objective.length > 300
    ) {
      invalidPlan()
    }
    seen.add(agent as PlanningStep['agent'])
    return {
      agent: agent as PlanningStep['agent'],
      objective: objective.trim(),
    }
  })

  if (
    normalized.length === 0 ||
    normalized.length > SPECIALIST_AGENTS.size ||
    normalized.at(-1)?.agent !== 'operations_agent' ||
    summary.trim().length === 0 ||
    summary.length > 500
  ) {
    invalidPlan()
  }

  return { steps: normalized, summary: summary.trim() }
}

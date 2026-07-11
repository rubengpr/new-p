import type {
  AgencyPlan,
  AgencyPlanStep,
  AgentName,
  Workflow,
} from '@/lib/irrigation/types'
import type { IdGenerator } from '@/lib/irrigation/contracts'
import type { PlanningStep } from '@/lib/irrigation/contracts'

function normalizeRequest(request: string): string {
  return request
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export function classifyWorkflow(request: string): Workflow {
  const normalized = normalizeRequest(request)

  if (
    normalized.includes('resume') ||
    normalized.includes('resumen') ||
    normalized.includes('alertas ya detectadas')
  ) {
    return 'alerts_summary'
  }

  if (
    normalized.includes('sensor') ||
    normalized.includes('lectura') ||
    normalized.includes('roto') ||
    normalized.includes('anomalo')
  ) {
    return 'sensor_diagnosis'
  }

  return 'full_analysis'
}

const ROUTES: Record<Workflow, AgentName[]> = {
  full_analysis: [
    'parcel_analyst',
    'weather_analyst',
    'irrigation_specialist',
    'operations_agent',
  ],
  sensor_diagnosis: [
    'parcel_analyst',
    'irrigation_specialist',
    'operations_agent',
  ],
  alerts_summary: ['operations_agent'],
}

const OBJECTIVES: Record<AgentName, string> = {
  farm_manager: 'Interpretar la petición y revisar el resultado',
  parcel_analyst: 'Validar lecturas y detectar anomalías del sensor',
  weather_analyst: 'Obtener evidencia meteorológica para la decisión',
  irrigation_specialist: 'Aplicar las salvaguardas deterministas',
  operations_agent: 'Registrar y comunicar la recomendación',
}

export function createPlan(request: string, ids: IdGenerator): AgencyPlan {
  const workflow = classifyWorkflow(request)
  const managerId = ids.create()
  const steps: AgencyPlanStep[] = [
    {
      id: managerId,
      agent: 'farm_manager',
      objective: OBJECTIVES.farm_manager,
      parentPlanStepId: null,
    },
    ...ROUTES[workflow].map((agent) => ({
      id: ids.create(),
      agent,
      objective: OBJECTIVES[agent],
      parentPlanStepId: managerId,
    })),
  ]

  return { workflow, steps }
}

function matchesRoute(steps: PlanningStep[], workflow: Workflow): boolean {
  const expected = ROUTES[workflow]
  return (
    steps.length === expected.length &&
    steps.every((step, index) => step.agent === expected[index])
  )
}

export function createProvidedPlan(
  proposedSteps: PlanningStep[],
  ids: IdGenerator,
): AgencyPlan {
  const workflow = (Object.keys(ROUTES) as Workflow[]).find((candidate) =>
    matchesRoute(proposedSteps, candidate),
  )

  if (!workflow) {
    throw new Error('Invalid planning route')
  }

  const managerId = ids.create()
  return {
    workflow,
    steps: [
      {
        id: managerId,
        agent: 'farm_manager',
        objective: OBJECTIVES.farm_manager,
        parentPlanStepId: null,
      },
      ...proposedSteps.map((step) => ({
        id: ids.create(),
        agent: step.agent,
        objective: step.objective,
        parentPlanStepId: managerId,
      })),
    ],
  }
}

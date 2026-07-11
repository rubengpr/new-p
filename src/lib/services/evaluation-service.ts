import type {
  AgencyPersistence,
  Clock,
  IdGenerator,
  NotificationProvider,
  OperationsCompletion,
  RunContextQuery,
  WeatherProvider,
} from '@/lib/irrigation/contracts'
import type {
  AgencyRun,
  Decision,
  ExecutionCommit,
  ExistingAlert,
  NotificationMessage,
  NotificationResult,
  ParcelSnapshot,
  TechnicianContext,
  TraceStep,
  StoredExecution,
  WeatherForecast,
} from '@/lib/irrigation/types'
import { AgencyService } from '@/lib/services/agency-service'

export const AGENCY_VERSION = 'agency-v1'

export type EvaluationResult = {
  id: string
  name: string
  expectedDecision: Decision
  actualDecision: Decision | null
  expectedAgents: string[]
  actualAgents: string[]
  decisionPassed: boolean
  routingPassed: boolean
  tracePassed: boolean
  passed: boolean
}

export type EvaluationReport = {
  version: string
  total: number
  passed: number
  score: number
  valid: boolean
  results: EvaluationResult[]
}

type EvaluationCase = {
  id: string
  name: string
  request: string
  parcelId?: string
  parcel: ParcelSnapshot | null
  rainMm: number | null
  expectedDecision: Decision
  expectedAgents: string[]
  alerts?: ExistingAlert[]
}

const CURRENT = '2026-07-11T08:00:00.000Z'
const PREVIOUS = '2026-07-11T07:30:00.000Z'

function parcel(
  overrides: Partial<ParcelSnapshot> & Pick<ParcelSnapshot, 'id' | 'name'>,
): ParcelSnapshot {
  const base: ParcelSnapshot = {
    id: overrides.id,
    farmId: 'farm-demo',
    name: overrides.name,
    crop: 'tomate',
    moisture: 18,
    previousMoisture: 20,
    minimumMoisture: 25,
    maximumMoisture: 38,
    lastIrrigatedAt: null,
    updatedAt: CURRENT,
    previousUpdatedAt: PREVIOUS,
  }
  return { ...base, ...overrides }
}

const FULL_AGENTS = [
  'parcel_analyst',
  'weather_analyst',
  'irrigation_specialist',
  'operations_agent',
]

export const EVALUATION_CASES: EvaluationCase[] = [
  {
    id: 'clear-deficit',
    name: 'Déficit claro',
    request: 'Analiza el riego de hoy',
    parcel: parcel({ id: 'north', name: 'Parcela Norte' }),
    rainMm: 0,
    expectedDecision: 'regar',
    expectedAgents: FULL_AGENTS,
  },
  {
    id: 'deficit-with-rain',
    name: 'Déficit con lluvia',
    request: 'Analiza el riego de hoy',
    parcel: parcel({ id: 'south', name: 'Parcela Sur', moisture: 21 }),
    rainMm: 12,
    expectedDecision: 'esperar',
    expectedAgents: FULL_AGENTS,
  },
  {
    id: 'healthy-moisture',
    name: 'Humedad saludable',
    request: 'Analiza el riego de hoy',
    parcel: parcel({
      id: 'east',
      name: 'Parcela Este',
      crop: 'trigo',
      moisture: 31,
    }),
    rainMm: 0,
    expectedDecision: 'no_regar',
    expectedAgents: FULL_AGENTS,
  },
  {
    id: 'incomplete-data',
    name: 'Datos incompletos',
    request: 'Analiza el riego de hoy',
    parcel: parcel({
      id: 'incomplete',
      name: 'Parcela Incompleta',
      moisture: null,
    }),
    rainMm: 0,
    expectedDecision: 'escalar',
    expectedAgents: FULL_AGENTS,
  },
  {
    id: 'sensor-anomaly',
    name: 'Sensor anómalo',
    request: 'Comprueba si el sensor de la parcela Oeste está roto',
    parcelId: 'west',
    parcel: parcel({
      id: 'west',
      name: 'Parcela Oeste',
      moisture: 0,
      previousMoisture: 29,
      updatedAt: '2026-07-11T08:00:00.000Z',
      previousUpdatedAt: '2026-07-11T07:50:00.000Z',
    }),
    rainMm: null,
    expectedDecision: 'escalar',
    expectedAgents: [
      'parcel_analyst',
      'irrigation_specialist',
      'operations_agent',
    ],
  },
  {
    id: 'reduced-summary-routing',
    name: 'Petición de resumen con routing reducido',
    request: 'Resume las alertas ya detectadas',
    parcel: null,
    rainMm: null,
    expectedDecision: 'escalar',
    expectedAgents: ['operations_agent'],
    alerts: [
      {
        id: 'alert-west',
        parcelId: 'west',
        parcelName: 'Parcela Oeste',
        decision: 'escalar',
        explanation: 'El sensor requiere inspección.',
        createdAt: CURRENT,
      },
    ],
  },
]

class EvaluationClock implements Clock {
  private tick = 0

  now(): Date {
    this.tick += 5
    return new Date(new Date(CURRENT).getTime() + this.tick)
  }
}

class EvaluationIds implements IdGenerator {
  private count = 0

  constructor(private readonly prefix: string) {}

  create(): string {
    this.count += 1
    return `${this.prefix}-${this.count}`
  }
}

class EvaluationPersistence implements AgencyPersistence {
  private run: AgencyRun | null = null
  private steps: TraceStep[] = []
  private actions: ExecutionCommit['actions'] = []
  private notificationResults: NotificationResult[] = []

  constructor(
    private readonly context: TechnicianContext,
    private readonly alerts: ExistingAlert[],
  ) {}

  async loadContext(query: RunContextQuery): Promise<TechnicianContext | null> {
    if (query.userId !== this.context.userId) return null
    return {
      ...this.context,
      farm: {
        ...this.context.farm,
        parcels: query.parcelId
          ? this.context.farm.parcels.filter(
              (candidate) => candidate.id === query.parcelId,
            )
          : this.context.farm.parcels,
      },
    }
  }

  async createRun(run: AgencyRun): Promise<string> {
    this.run = run
    return run.id
  }

  async commitExecution(execution: ExecutionCommit): Promise<void> {
    this.run = execution.run
    this.steps = execution.steps
    this.actions = execution.actions
  }

  async completeOperations(completion: OperationsCompletion): Promise<void> {
    this.run = completion.run
    this.steps = this.steps.map((step) =>
      step.id === completion.step.id ? completion.step : step,
    )
    this.notificationResults = completion.notificationResults
  }

  async failRun(run: AgencyRun, steps: TraceStep[]): Promise<void> {
    this.run = run
    this.steps = steps
  }

  async getExecutionForUser(
    runId: string,
    userId: string,
  ): Promise<StoredExecution | null> {
    if (this.run?.id !== runId || this.run.userId !== userId) return null
    return {
      run: this.run,
      steps: this.steps,
      actions: this.actions,
      notificationResults: this.notificationResults,
    }
  }

  async listAlerts(farmId: string): Promise<ExistingAlert[]> {
    return farmId === this.context.farm.id ? this.alerts : []
  }
}

class EvaluationWeather implements WeatherProvider {
  constructor(private readonly rainMm: number | null) {}

  async getForecast(input: {
    farmId: string
    location: string
    parcelIds: string[]
  }): Promise<WeatherForecast[]> {
    return input.parcelIds.map((parcelId) => ({
      parcelId,
      rainMm: this.rainMm,
      temperatureC: 24,
      risk: 'low',
      observedAt: CURRENT,
      evidence: [
        {
          code: 'forecast_rain',
          label: 'Lluvia prevista',
          value: this.rainMm === null ? 'sin dato' : `${this.rainMm} mm`,
          source: 'evaluation_weather',
        },
      ],
    }))
  }
}

class EvaluationNotifications implements NotificationProvider {
  async send(message: NotificationMessage): Promise<NotificationResult> {
    return {
      notificationId: message.id,
      parcelId: message.parcelId,
      status: 'sent',
    }
  }
}

function uniqueSpecialists(steps: TraceStep[]): string[] {
  return [
    ...new Set(
      steps
        .map((step) => step.agent)
        .filter((agent) => agent !== 'farm_manager'),
    ),
  ]
}

function hasCompleteTrace(steps: TraceStep[]): boolean {
  const manager = steps.find(
    (step) => step.agent === 'farm_manager' && step.parentStepId === null,
  )
  return (
    Boolean(manager) &&
    steps.every(
      (step) =>
        step.input &&
        step.output &&
        Array.isArray(step.evidence) &&
        step.latencyMs !== null &&
        step.estimatedCost >= 0 &&
        (step.id === manager?.id || step.parentStepId === manager?.id),
    )
  )
}

async function evaluate(testCase: EvaluationCase): Promise<EvaluationResult> {
  const context: TechnicianContext = {
    userId: 'evaluation-user',
    email: 'evaluation@example.test',
    farm: {
      id: 'farm-demo',
      name: 'Finca demostración',
      location: 'Lleida',
      policy: { rainThresholdMm: 5, reviewDelayMinutes: 360 },
      parcels: testCase.parcel ? [testCase.parcel] : [],
    },
  }
  const service = new AgencyService({
    persistence: new EvaluationPersistence(context, testCase.alerts ?? []),
    weather: new EvaluationWeather(testCase.rainMm),
    notifications: new EvaluationNotifications(),
    clock: new EvaluationClock(),
    ids: new EvaluationIds(testCase.id),
  })
  const execution = await service.execute({
    userId: context.userId,
    request: testCase.request,
    parcelId: testCase.parcelId,
  })
  const actualAgents = uniqueSpecialists(execution.steps)
  const decisionPassed =
    execution.run.finalDecision === testCase.expectedDecision
  const routingPassed =
    actualAgents.length === testCase.expectedAgents.length &&
    actualAgents.every((agent) => testCase.expectedAgents.includes(agent))
  const tracePassed = hasCompleteTrace(execution.steps)

  return {
    id: testCase.id,
    name: testCase.name,
    expectedDecision: testCase.expectedDecision,
    actualDecision: execution.run.finalDecision,
    expectedAgents: testCase.expectedAgents,
    actualAgents,
    decisionPassed,
    routingPassed,
    tracePassed,
    passed: decisionPassed && routingPassed && tracePassed,
  }
}

export async function runEvaluations(
  caseNames?: string[],
): Promise<EvaluationReport> {
  const selected = caseNames?.length
    ? EVALUATION_CASES.filter((testCase) => caseNames.includes(testCase.id))
    : EVALUATION_CASES
  const results = await Promise.all(selected.map(evaluate))
  const passed = results.filter((result) => result.passed).length
  const score = results.length === 0 ? 0 : (passed / results.length) * 100
  return {
    version: AGENCY_VERSION,
    total: results.length,
    passed,
    score,
    valid: score >= 85,
    results,
  }
}

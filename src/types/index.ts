export type Decision = 'regar' | 'esperar' | 'no_regar' | 'escalar'

export type RunStatus = 'pending' | 'running' | 'completed' | 'failed'

export type StepStatus = 'pending' | 'running' | 'completed' | 'failed'

export type ActionStatus = 'pending' | 'completed' | 'failed'

export type Agent =
  | 'farm_manager'
  | 'parcel_analyst'
  | 'weather_analyst'
  | 'irrigation_specialist'
  | 'operations_agent'

export type User = {
  id: string
  email: string
  name: string
  farmId: string
  createdAt: string
}

export type Farm = {
  id: string
  name: string
  location: string
}

export type Parcel = {
  id: string
  farmId: string
  name: string
  crop: string
  moisture: number | null
  previousMoisture: number | null
  minimumMoisture: number
  maximumMoisture: number
  lastIrrigatedAt: string | null
  forecastRainMm: number | null
  forecastTemperatureC: number | null
  updatedAt: string
}

export type RunPlanStep = {
  agent: Agent
  objective: string
}

export type RunEvidence = {
  label: string
  value: string
  source?: string
}

export type Run = {
  id: string
  userId: string
  farmId: string
  request: string
  plan: RunPlanStep[]
  status: RunStatus
  finalDecision: Decision | null
  startedAt: string
  completedAt: string | null
  latencyMs: number | null
  estimatedCost: number | null
}

export type RunStep = {
  id: string
  runId: string
  agent: Agent
  parentStepId: string | null
  input: Record<string, unknown>
  output: Record<string, unknown>
  evidence: RunEvidence[]
  status: StepStatus
  latencyMs: number | null
  estimatedCost: number | null
}

export type Action = {
  id: string
  runId: string
  parcelId: string
  type: Decision
  status: ActionStatus
  explanation: string
  confidence: number | null
  scheduledFor: string | null
  createdAt: string
}

export type Evaluation = {
  id: string
  name: string
  input: Record<string, unknown>
  expectedDecision: Decision
  actualDecision: Decision | null
  passed: boolean
  version: string
  createdAt: string
}

export type ApiSuccess<T> = {
  success: true
  data: T
}

export type ApiError = {
  error: string
}

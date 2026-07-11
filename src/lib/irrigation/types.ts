export type Decision = 'regar' | 'esperar' | 'no_regar' | 'escalar'

export type Workflow = 'full_analysis' | 'sensor_diagnosis' | 'alerts_summary'

export type AgentName =
  | 'farm_manager'
  | 'parcel_analyst'
  | 'weather_analyst'
  | 'irrigation_specialist'
  | 'operations_agent'

export type TraceStatus =
  'pending' | 'running' | 'completed' | 'failed' | 'insufficient'

export type Evidence = {
  code: string
  label: string
  value: string
  source?: string
}

export type IrrigationPolicy = {
  rainThresholdMm: number
  reviewDelayMinutes: number
}

export type ParcelSnapshot = {
  id: string
  farmId: string
  name: string
  crop: string | null
  moisture: number | null
  previousMoisture: number | null
  minimumMoisture: number | null
  maximumMoisture: number | null
  lastIrrigatedAt: string | null
  updatedAt: string | null
  previousUpdatedAt: string | null
}

export type FarmContext = {
  id: string
  name: string
  location: string
  policy: IrrigationPolicy
  parcels: ParcelSnapshot[]
}

export type TechnicianContext = {
  userId: string
  email: string
  farm: FarmContext
}

export type WeatherForecast = {
  parcelId: string
  rainMm: number | null
  temperatureC: number | null
  risk: 'low' | 'medium' | 'high' | 'unknown'
  observedAt: string
  evidence: Evidence[]
}

export type ParcelIssue = 'missing_essential_reading' | 'sensor_anomaly'

export type ParcelAnalysis = {
  parcelId: string
  issues: ParcelIssue[]
  evidence: Evidence[]
  moistureDelta: number | null
  elapsedMinutes: number | null
}

export type Recommendation = {
  parcelId: string
  parcelName: string
  decision: Decision
  confidence: number
  explanation: string
  nextStep: string
  scheduledReviewAt: string | null
  evidence: Evidence[]
}

export type ExistingAlert = {
  id: string
  parcelId: string
  parcelName: string
  decision: Decision
  explanation: string
  createdAt: string
}

export type AgencyPlanStep = {
  id: string
  agent: AgentName
  objective: string
  parentPlanStepId: string | null
}

export type AgencyPlan = {
  workflow: Workflow
  steps: AgencyPlanStep[]
}

export type TraceStep = {
  id: string
  runId: string
  agent: AgentName
  parentStepId: string | null
  input: Record<string, unknown>
  output: Record<string, unknown>
  evidence: Evidence[]
  status: TraceStatus
  startedAt: string
  completedAt: string | null
  latencyMs: number | null
  estimatedCost: number
}

export type ManagerReview = {
  status: 'approved' | 'insufficient'
  reasons: string[]
}

export type AgencyRun = {
  id: string
  userId: string
  farmId: string
  request: string
  workflow: Workflow
  plan: AgencyPlanStep[]
  status: 'running' | 'completed' | 'failed' | 'insufficient'
  finalDecision: Decision | null
  review: ManagerReview | null
  startedAt: string
  completedAt: string | null
  latencyMs: number | null
  estimatedCost: number
}

export type RecommendationAction = {
  id: string
  runId: string
  parcelId: string
  decision: Decision
  status: 'pending' | 'completed' | 'failed'
  explanation: string
  nextStep: string
  confidence: number
  scheduledFor: string | null
  createdAt: string
}

export type NotificationMessage = {
  id: string
  runId: string
  recipient: string
  parcelId: string
  parcelName: string
  decision: Decision
  confidence: number
  evidence: Evidence[]
  explanation: string
  nextStep: string
}

export type NotificationResult = {
  notificationId: string
  parcelId: string
  status: 'sent' | 'failed'
}

export type ExecutionCommit = {
  run: AgencyRun
  steps: TraceStep[]
  actions: RecommendationAction[]
  notifications: Array<NotificationMessage & { status: 'pending' }>
}

export type AgencyExecution = {
  run: AgencyRun
  steps: TraceStep[]
  recommendations: Recommendation[]
  actions: RecommendationAction[]
  notificationResults: NotificationResult[]
}

export type StoredExecution = Omit<AgencyExecution, 'recommendations'>

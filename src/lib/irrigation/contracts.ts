import type {
  AgentName,
  AgencyRun,
  ExecutionCommit,
  ExistingAlert,
  NotificationMessage,
  NotificationResult,
  StoredExecution,
  TechnicianContext,
  TraceStep,
  WeatherForecast,
} from '@/lib/irrigation/types'

export type PlanningStep = {
  agent: Exclude<AgentName, 'farm_manager'>
  objective: string
}

export type PlanningProposal = {
  steps: PlanningStep[]
  summary: string
}

export interface PlanningProvider {
  readonly source: string
  plan(input: { request: string; sessionId: string }): Promise<PlanningProposal>
}

export type RunContextQuery = {
  userId: string
  parcelId?: string
}

export type OperationsCompletion = {
  run: AgencyRun
  step: TraceStep
  notificationResults: NotificationResult[]
}

export interface AgencyPersistence {
  loadContext(query: RunContextQuery): Promise<TechnicianContext | null>
  createRun(run: AgencyRun): Promise<string>
  /** Must atomically persist the run, all trace steps, actions and pending notifications. */
  commitExecution(execution: ExecutionCommit): Promise<void>
  /** Must atomically finalize the run, operations step and notification/action statuses. */
  completeOperations(completion: OperationsCompletion): Promise<void>
  failRun(run: AgencyRun, steps: TraceStep[]): Promise<void>
  getExecutionForUser(
    runId: string,
    userId: string,
  ): Promise<StoredExecution | null>
  listAlerts(farmId: string): Promise<ExistingAlert[]>
}

export interface WeatherProvider {
  getForecast(input: {
    farmId: string
    location: string
    parcelIds: string[]
  }): Promise<WeatherForecast[]>
}

export interface NotificationProvider {
  send(message: NotificationMessage): Promise<NotificationResult>
}

export interface Clock {
  now(): Date
}

export interface IdGenerator {
  create(): string
}

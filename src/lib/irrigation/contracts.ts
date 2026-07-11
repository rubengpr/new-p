import type {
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

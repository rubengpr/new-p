import {
  AgencyService,
  type AgencyDependencies,
} from '@/lib/services/agency-service'
import { createAgencyService } from '@/lib/services/agency-composition'

export class AgencyRuntimeUnavailableError extends Error {}

let runtime: AgencyService | null = null

/** Composition root for the persistence, weather and notification adapters. */
export function configureAgencyRuntime(
  dependencies: AgencyDependencies,
): AgencyService {
  runtime = new AgencyService(dependencies)
  return runtime
}

export function getAgencyRuntime(): AgencyService {
  if (!runtime) {
    runtime = createAgencyService()
  }
  return runtime
}

export function resetAgencyRuntime(): void {
  runtime = null
}

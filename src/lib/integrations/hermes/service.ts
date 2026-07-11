import { createHermesPlan } from '@/lib/integrations/hermes/client'
import type {
  PlanningProposal,
  PlanningProvider,
} from '@/lib/irrigation/contracts'

export class HermesPlanningProvider implements PlanningProvider {
  readonly source = 'hermes'

  plan(input: {
    request: string
    sessionId: string
  }): Promise<PlanningProposal> {
    return createHermesPlan(input.request, input.sessionId)
  }
}

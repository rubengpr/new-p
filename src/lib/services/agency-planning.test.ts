// @vitest-environment node

import { describe, expect, it } from 'vitest'
import type {
  AgencyPersistence,
  PlanningProvider,
} from '@/lib/irrigation/contracts'
import type { TechnicianContext } from '@/lib/irrigation/types'
import { AgencyService } from '@/lib/services/agency-service'

const context: TechnicianContext = {
  userId: 'user-1',
  email: 'technician@example.test',
  farm: {
    id: 'farm-1',
    name: 'Almond',
    location: 'Lleida',
    policy: { rainThresholdMm: 5, reviewDelayMinutes: 360 },
    parcels: [],
  },
}

const persistence: AgencyPersistence = {
  async loadContext(query) {
    return query.userId === context.userId ? context : null
  },
  async createRun(run) {
    return run.id
  },
  async commitExecution() {},
  async completeOperations() {},
  async failRun() {},
  async getExecutionForUser() {
    return null
  },
  async listAlerts() {
    return []
  },
}

function createService(planning: PlanningProvider): AgencyService {
  let id = 0
  let tick = 0
  return new AgencyService({
    persistence,
    planning,
    weather: {
      async getForecast() {
        return []
      },
    },
    notifications: {
      async send(message) {
        return {
          notificationId: message.id,
          parcelId: message.parcelId,
          status: 'sent',
        }
      },
    },
    ids: { create: () => `id-${++id}` },
    clock: {
      now: () => new Date(Date.UTC(2026, 6, 11, 8, 0, 0, ++tick)),
    },
  })
}

describe('AgencyService planning provider', () => {
  it('uses the provider plan inside the execution trace', async () => {
    const service = createService({
      source: 'hermes',
      async plan() {
        return {
          summary: 'Only summarize existing alerts',
          steps: [{ agent: 'operations_agent', objective: 'Summarize alerts' }],
        }
      },
    })

    const execution = await service.execute({
      userId: context.userId,
      request: 'Resume las alertas ya detectadas',
    })

    expect(execution.run.plan[1]).toMatchObject({
      agent: 'operations_agent',
      objective: 'Summarize alerts',
    })
    expect(execution.steps[0].output).toMatchObject({
      planningSource: 'hermes',
      planningSummary: 'Only summarize existing alerts',
    })
  })

  it('falls back to deterministic routing when the provider fails', async () => {
    const service = createService({
      source: 'hermes',
      async plan() {
        throw new Error('Provider unavailable')
      },
    })

    const execution = await service.execute({
      userId: context.userId,
      request: 'Resume las alertas ya detectadas',
    })

    expect(execution.run.workflow).toBe('alerts_summary')
    expect(execution.steps[0].output).toMatchObject({
      planningSource: 'deterministic_fallback',
      planningSummary: 'safe_deterministic_routing',
    })
  })

  it('rejects unsafe operational claims from the provider', async () => {
    const service = createService({
      source: 'hermes',
      async plan() {
        return {
          summary: 'Válvula activada',
          steps: [{ agent: 'operations_agent', objective: 'Summarize alerts' }],
        }
      },
    })

    const execution = await service.execute({
      userId: context.userId,
      request: 'Resume las alertas ya detectadas',
    })

    expect(execution.steps[0].output).toMatchObject({
      planningSource: 'deterministic_fallback',
    })
  })
})

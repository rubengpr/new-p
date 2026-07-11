import { describe, expect, it, vi } from 'vitest'
import type {
  AgencyPersistence,
  Clock,
  IdGenerator,
  NotificationProvider,
} from '@/lib/irrigation/contracts'
import { OperationsAgent } from '@/lib/irrigation/agents'
import type {
  AgencyRun,
  Recommendation,
  TraceStep,
} from '@/lib/irrigation/types'

describe('OperationsAgent', () => {
  it('automatically sends the prepared report and persists its result', async () => {
    const persistence = {
      commitExecution: vi.fn().mockResolvedValue(undefined),
      completeOperations: vi.fn().mockResolvedValue(undefined),
    } as unknown as AgencyPersistence
    const notifier: NotificationProvider = {
      send: vi.fn().mockImplementation(async (message) => ({
        notificationId: message.id,
        parcelId: message.parcelId,
        status: 'sent' as const,
      })),
    }
    const clock: Clock = {
      now: vi
        .fn()
        .mockReturnValueOnce(new Date('2026-07-11T10:00:00.000Z'))
        .mockReturnValue(new Date('2026-07-11T10:00:01.000Z')),
    }
    const ids: IdGenerator = { create: vi.fn().mockReturnValue('message-1') }
    const agent = new OperationsAgent(persistence, notifier, clock, ids)
    const recommendation: Recommendation = {
      parcelId: 'parcel-1',
      parcelName: 'Parcela Norte',
      decision: 'regar',
      confidence: 0.95,
      explanation: 'La humedad está por debajo del mínimo.',
      nextStep: 'Revisar la recomendación de riego.',
      scheduledReviewAt: null,
      evidence: [{ code: 'moisture', label: 'Humedad', value: '18%' }],
    }
    const prepared = agent.prepare({
      runId: 'run-1',
      recipient: 'technician@example.com',
      recommendations: [recommendation],
    })
    const run: AgencyRun = {
      id: 'run-1',
      userId: 'user-1',
      farmId: 'farm-1',
      request: 'Analiza la explotación',
      workflow: 'full_analysis',
      plan: [],
      status: 'completed',
      finalDecision: 'regar',
      review: { status: 'approved', reasons: [] },
      startedAt: '2026-07-11T10:00:00.000Z',
      completedAt: null,
      latencyMs: null,
      estimatedCost: 0.01,
    }
    const operationStep: TraceStep = {
      id: 'step-1',
      runId: 'run-1',
      agent: 'operations_agent',
      parentStepId: null,
      input: {},
      output: {},
      evidence: [],
      status: 'completed',
      startedAt: '2026-07-11T10:00:00.000Z',
      completedAt: null,
      latencyMs: null,
      estimatedCost: 0.001,
    }

    const result = await agent.finalize({
      run,
      steps: [],
      operationStep,
      prepared,
    })

    expect(notifier.send).toHaveBeenCalledWith(
      expect.objectContaining({
        recipient: 'technician@example.com',
        parcelId: 'parcel-1',
      }),
    )
    expect(result.results).toEqual([
      {
        notificationId: 'message-1',
        parcelId: 'parcel-1',
        status: 'sent',
      },
    ])
    expect(persistence.completeOperations).toHaveBeenCalledWith(
      expect.objectContaining({ notificationResults: result.results }),
    )
  })
})

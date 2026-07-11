// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  execute: vi.fn(),
  getAuthenticatedUser: vi.fn(),
}))

vi.mock('@/app/api/runs/auth', () => ({
  getAuthenticatedUser: mocks.getAuthenticatedUser,
}))

vi.mock('@/lib/services/agency-runtime', () => ({
  getAgencyRuntime: () => ({ execute: mocks.execute }),
}))

import { POST } from '@/app/api/runs/route'

describe('POST /api/runs', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getAuthenticatedUser.mockResolvedValue({ id: 'user-1' })
    mocks.execute.mockResolvedValue({
      run: { id: 'run-1', status: 'completed' },
      steps: [
        {
          agent: 'farm_manager',
          output: { planningSource: 'hermes' },
        },
      ],
      actions: [],
      recommendations: [],
      notificationResults: [],
    })
  })

  it('creates the execution through AgencyService', async () => {
    const response = await POST(
      new Request('http://localhost/api/runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request: 'Analiza el riego de hoy' }),
      }),
    )

    expect(response.status).toBe(201)
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      data: {
        steps: [{ output: { planningSource: 'hermes' } }],
      },
    })
    expect(mocks.execute).toHaveBeenCalledWith({
      userId: 'user-1',
      request: 'Analiza el riego de hoy',
    })
  })
})

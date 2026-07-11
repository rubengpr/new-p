// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getAuthenticatedUser, getFarmOverview } = vi.hoisted(() => ({
  getAuthenticatedUser: vi.fn(),
  getFarmOverview: vi.fn(),
}))

vi.mock('@/lib/db/access', () => ({ getAuthenticatedUser }))
vi.mock('@/lib/db/overview', () => ({ getFarmOverview }))

import { GET } from '@/app/api/farm/route'

describe('GET /api/farm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns only the authenticated overview', async () => {
    getAuthenticatedUser.mockResolvedValue({ id: 'user-1' })
    getFarmOverview.mockResolvedValue({
      farm: { id: 'farm-1' },
      parcels: [{ id: 'parcel-1' }],
      runs: [],
      actions: [],
    })
    const response = await GET()
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      data: { farm: { id: 'farm-1' } },
    })
  })

  it('rejects unauthenticated access', async () => {
    getAuthenticatedUser.mockRejectedValue(new Error('Unauthorized'))
    const response = await GET()
    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: 'Unauthorized' })
  })
})

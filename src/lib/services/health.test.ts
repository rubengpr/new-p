import { describe, expect, it } from 'vitest'
import { getHealth } from '@/lib/services/health'

describe('getHealth', () => {
  it('reports a healthy application', () => {
    expect(getHealth()).toEqual({ status: 'ok' })
  })
})

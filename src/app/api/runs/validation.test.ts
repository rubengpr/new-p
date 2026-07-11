import { describe, expect, it } from 'vitest'
import { validateCreateRun } from '@/app/api/runs/validation'

describe('run API validation', () => {
  it('accepts only a request and optional parcel identifier', () => {
    expect(
      validateCreateRun({
        request: '  Analiza el riego de hoy  ',
        parcelId: 'north',
      }),
    ).toEqual({
      success: true,
      data: { request: 'Analiza el riego de hoy', parcelId: 'north' },
    })
  })

  it('rejects client-supplied farm and ownership claims', () => {
    expect(
      validateCreateRun({
        request: 'Analiza el riego de hoy',
        farmId: 'attacker-farm',
      }),
    ).toEqual({ success: false, error: 'Invalid request body' })
  })
})

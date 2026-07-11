// @vitest-environment node

import { describe, expect, it } from 'vitest'
import { AgencyService } from '@/lib/services/agency-service'
import {
  getAgencyRuntime,
  resetAgencyRuntime,
} from '@/lib/services/agency-runtime'

describe('agency composition root', () => {
  it('configures real adapters lazily instead of returning 503', () => {
    resetAgencyRuntime()
    expect(getAgencyRuntime()).toBeInstanceOf(AgencyService)
  })
})

import { request } from '@/lib/api/client'
import type { Action, Farm, Parcel, Run } from '@/types'

export type FarmOverview = {
  farm: Farm
  parcels: Parcel[]
  runs: Run[]
  actions: Action[]
}

export function getFarmOverview() {
  return request<FarmOverview>('/api/farm')
}

import { request } from '@/lib/api/client'
import type { Farm, Parcel } from '@/types'

export type FarmOverview = {
  farm: Farm
  parcels: Parcel[]
}

export function getFarmOverview() {
  return request<FarmOverview>('/api/farm')
}

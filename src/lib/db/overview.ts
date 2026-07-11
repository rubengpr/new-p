import { getSharedFarm } from '@/lib/db/farms'
import { listParcels } from '@/lib/db/parcels'
import { listRecentActions } from '@/lib/db/actions'
import { listRuns } from '@/lib/db/runs'

export async function getFarmOverview() {
  const [farm, parcels, runs, actions] = await Promise.all([
    getSharedFarm(),
    listParcels(),
    listRuns(5),
    listRecentActions(5),
  ])
  return { farm, parcels, runs, actions }
}

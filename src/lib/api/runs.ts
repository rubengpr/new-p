import { request } from '@/lib/api/client'
import type { Action, Run, RunStep } from '@/types'

export type RunDetail = {
  run: Run
  steps: RunStep[]
  actions: Action[]
  emailStatus: 'pending' | 'sent' | 'failed'
}

export function createRun(input: { request: string }) {
  return request<Run>('/api/runs', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function getRun(id: string) {
  return request<RunDetail>(`/api/runs/${encodeURIComponent(id)}`)
}

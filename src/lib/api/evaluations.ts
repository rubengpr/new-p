import { request } from '@/lib/api/client'
import type { Evaluation } from '@/types'

export type EvaluationSummary = {
  evaluations: Evaluation[]
  passed: number
  successRate: number
  version: string
}

export function getEvaluations() {
  return request<EvaluationSummary>('/api/evaluations')
}

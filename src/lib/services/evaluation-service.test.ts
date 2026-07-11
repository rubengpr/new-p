import { describe, expect, it } from 'vitest'
import {
  EVALUATION_CASES,
  runEvaluations,
} from '@/lib/services/evaluation-service'

describe('agency evaluations', () => {
  it.each(EVALUATION_CASES)('$name', async (testCase) => {
    const report = await runEvaluations([testCase.id])
    expect(report.total).toBe(1)
    expect(report.results[0]).toMatchObject({
      passed: true,
      decisionPassed: true,
      routingPassed: true,
      tracePassed: true,
    })
  })

  it('keeps the complete agency version above the validity threshold', async () => {
    const report = await runEvaluations()
    expect(report).toMatchObject({
      total: 6,
      passed: 6,
      score: 100,
      valid: true,
    })
  })
})

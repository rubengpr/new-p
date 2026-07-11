import { describe, expect, it } from 'vitest'
import { FarmManager } from '@/lib/irrigation/agents'
import { classifyWorkflow, createPlan } from '@/lib/irrigation/routing'

const ids = {
  count: 0,
  create() {
    this.count += 1
    return `step-${this.count}`
  },
}

describe('Farm Manager routing and review', () => {
  it('uses only Operations for an alert summary', () => {
    const plan = createPlan('Resume las alertas ya detectadas', ids)
    expect(plan.workflow).toBe('alerts_summary')
    expect(plan.steps.map((step) => step.agent)).toEqual([
      'farm_manager',
      'operations_agent',
    ])
    expect(plan.steps[1].parentPlanStepId).toBe(plan.steps[0].id)
  })

  it('omits weather for a sensor diagnosis', () => {
    expect(classifyWorkflow('Comprueba si el sensor está roto')).toBe(
      'sensor_diagnosis',
    )
  })

  it('returns insufficient when a specialist result is missing', () => {
    const manager = new FarmManager(ids)
    expect(
      manager.review({
        workflow: 'full_analysis',
        parcelCount: 1,
        recommendations: [],
        failedAgents: ['weather_analyst'],
        summaryAvailable: false,
      }),
    ).toMatchObject({ status: 'insufficient' })
  })
})

import { describe, expect, it } from 'vitest'
import { parseHermesPlan } from '@/lib/integrations/hermes/plan'

describe('Hermes plan parsing', () => {
  it('accepts a safe specialist proposal', () => {
    expect(
      parseHermesPlan(`Plan:\n\`\`\`json
        {"summary":"Review sensor evidence","steps":[
          {"agent":"parcel_analyst","objective":"Inspect the sensor"},
          {"agent":"irrigation_specialist","objective":"Assess the anomaly"},
          {"agent":"operations_agent","objective":"Record the result"}
        ]}
      \`\`\``),
    ).toMatchObject({ summary: 'Review sensor evidence' })
  })

  it('rejects unknown, duplicate and unfinished proposals', () => {
    expect(() =>
      parseHermesPlan(
        '{"summary":"Unsafe","steps":[{"agent":"valve_operator","objective":"Open valve"}]}',
      ),
    ).toThrow()
    expect(() =>
      parseHermesPlan(
        '{"summary":"Duplicate","steps":[{"agent":"operations_agent","objective":"One"},{"agent":"operations_agent","objective":"Two"}]}',
      ),
    ).toThrow()
    expect(() =>
      parseHermesPlan(
        '{"summary":"Incomplete","steps":[{"agent":"parcel_analyst","objective":"Inspect"}]}',
      ),
    ).toThrow()
  })
})

import { describe, expect, it } from 'vitest'
import { buildAudioBriefing } from '@/lib/integrations/elevenlabs/briefing'
import type { ExecutionReport } from '@/lib/integrations/execution-report'
import { normalizeWeatherEvidence } from '@/lib/integrations/linkup/normalize'
import { buildNotificationEmail } from '@/lib/integrations/resend/report'

const report: ExecutionReport = {
  runId: '00000000-0000-4000-8000-000000000001',
  finalDecision: 'Escalate',
  location: 'Lleida',
  actions: [
    {
      parcel: 'West Parcel <Sensor>',
      decision: 'Escalate',
      confidence: 0.99,
      explanation: 'Anomalous sensor change.',
      nextStep: 'Inspect the sensor.',
      evidence: [{ title: 'Sensor', value: '29-point change' }],
      moisture: 0,
      minimumMoisture: 25,
      forecastRainMm: 0,
      escalated: true,
    },
  ],
}

describe('integration content', () => {
  it('builds a dynamic briefing with evidence, next step and escalation', () => {
    const briefing = buildAudioBriefing(report)
    expect(briefing).toContain(report.runId)
    expect(briefing).toContain('29-point change')
    expect(briefing).toContain('Inspect the sensor')
    expect(briefing).toContain('human review')
  })

  it('renders every required email field and escapes HTML', () => {
    const email = buildNotificationEmail(
      report,
      'https://almond.test/en/runs/1',
    )
    expect(email.text).toContain('Parcel: West Parcel <Sensor>')
    expect(email.text).toContain('Decision: Escalate')
    expect(email.text).toContain('Evidence:')
    expect(email.text).toContain('Explanation:')
    expect(email.text).toContain('Next step:')
    expect(email.html).toContain('West Parcel &lt;Sensor&gt;')
    expect(email.html).not.toContain('<h2>West Parcel <Sensor></h2>')
  })

  it('keeps only complete evidence from official domains', () => {
    const evidence = normalizeWeatherEvidence({
      results: [
        {
          name: 'AEMET',
          url: 'https://www.aemet.es/es/eltiempo/prediccion',
          content: 'Official forecast.',
        },
        {
          name: 'Blog',
          url: 'https://example.com/weather',
          content: 'Unofficial source.',
        },
      ],
    })
    expect(evidence).toEqual([
      {
        title: 'AEMET',
        url: 'https://www.aemet.es/es/eltiempo/prediccion',
        snippet: 'Official forecast.',
      },
    ])
  })
})

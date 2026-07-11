import { describe, expect, it } from 'vitest'
import { buildAudioBriefing } from '@/lib/integrations/elevenlabs/briefing'
import type { ExecutionReport } from '@/lib/integrations/execution-report'
import { normalizeWeatherEvidence } from '@/lib/integrations/linkup/normalize'
import { buildNotificationEmail } from '@/lib/integrations/resend/report'

const report: ExecutionReport = {
  runId: '00000000-0000-4000-8000-000000000001',
  finalDecision: 'escalar',
  location: 'Lleida',
  actions: [
    {
      parcel: 'Parcela <Oeste>',
      decision: 'escalar',
      confidence: 0.99,
      explanation: 'Cambio anómalo del sensor.',
      nextStep: 'Inspeccionar el sensor.',
      evidence: [{ title: 'Sensor', value: 'Cambio de 29 puntos' }],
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
    expect(briefing).toContain('Cambio de 29 puntos')
    expect(briefing).toContain('Inspeccionar el sensor')
    expect(briefing).toContain('revisión humana')
  })

  it('renders every required email field and escapes HTML', () => {
    const email = buildNotificationEmail(
      report,
      'https://almond.test/es/runs/1',
    )
    expect(email.text).toContain('Parcela: Parcela <Oeste>')
    expect(email.text).toContain('Decisión: escalar')
    expect(email.text).toContain('Evidencia:')
    expect(email.text).toContain('Explicación:')
    expect(email.text).toContain('Siguiente paso:')
    expect(email.html).toContain('Parcela &lt;Oeste&gt;')
    expect(email.html).not.toContain('<h2>Parcela <Oeste></h2>')
  })

  it('keeps only complete evidence from official domains', () => {
    const evidence = normalizeWeatherEvidence({
      results: [
        {
          name: 'AEMET',
          url: 'https://www.aemet.es/es/eltiempo/prediccion',
          content: 'Previsión oficial.',
        },
        {
          name: 'Blog',
          url: 'https://example.com/weather',
          content: 'No oficial.',
        },
      ],
    })
    expect(evidence).toEqual([
      {
        title: 'AEMET',
        url: 'https://www.aemet.es/es/eltiempo/prediccion',
        snippet: 'Previsión oficial.',
      },
    ])
  })
})

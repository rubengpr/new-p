// @vitest-environment node

import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildAudioBriefing } from '@/lib/integrations/elevenlabs/briefing'
import type { ExecutionReport } from '@/lib/integrations/execution-report'
import { normalizeWeatherEvidence } from '@/lib/integrations/linkup/normalize'
import { buildNotificationEmail } from '@/lib/integrations/resend/report'
import { generateSpeech } from '@/lib/integrations/elevenlabs/client'
import { searchOfficialWeather } from '@/lib/integrations/linkup/client'
import { verifyTurnstile } from '@/lib/integrations/turnstile/client'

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
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })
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

  it('executes a live-shaped Linkup request and keeps its official source', async () => {
    vi.stubEnv('LINKUP_API_KEY', 'linkup-test')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            results: [
              {
                name: 'AEMET',
                url: 'https://www.aemet.es/es/eltiempo/prediccion',
                content: 'Previsión oficial para Lleida.',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    )
    await expect(searchOfficialWeather('Lleida')).resolves.toHaveLength(1)
    expect(fetch).toHaveBeenCalledWith(
      'https://api.linkup.so/v1/search',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('returns dynamic ElevenLabs audio bytes', async () => {
    vi.stubEnv('ELEVENLABS_API_KEY', 'eleven-test')
    vi.stubEnv('ELEVENLABS_VOICE_ID', 'voice-test')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(new Uint8Array([1, 2, 3]), {
          status: 200,
          headers: { 'Content-Type': 'audio/mpeg' },
        }),
      ),
    )
    const audio = await generateSpeech('Informe dinámico')
    expect(audio.byteLength).toBe(3)
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/text-to-speech/voice-test'),
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('validates Turnstile hostname and action server-side', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'turnstile-test')
    vi.stubEnv('TURNSTILE_EXPECTED_HOSTNAME', 'almond.test')
    vi.stubEnv('TURNSTILE_EXPECTED_ACTION', 'signup')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: true,
            hostname: 'almond.test',
            action: 'signup',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    )
    await expect(verifyTurnstile('valid-token')).resolves.toEqual({
      valid: true,
      configured: true,
      bypassed: false,
    })
  })
})

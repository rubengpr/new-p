import {
  IntegrationRequestError,
  IntegrationUnavailableError,
} from '@/lib/integrations/errors'
import { fetchWithTimeout } from '@/lib/integrations/fetch'
import { parseHermesPlan } from '@/lib/integrations/hermes/plan'
import type { PlanningProposal } from '@/lib/irrigation/contracts'
import { assertServerOnly } from '@/lib/integrations/server-only'

assertServerOnly()

type ChatCompletion = {
  choices?: Array<{ message?: { content?: unknown } }>
}

const MANAGER_INSTRUCTIONS = `You are the Farm Manager for Almond, an irrigation decision agency.
Create a dynamic execution plan from the technician request. Return JSON only with this shape:
{"summary":"short explanation","steps":[{"agent":"agent_name","objective":"specific objective"}]}

Allowed routes, in exact order:
1. parcel_analyst, weather_analyst, irrigation_specialist, operations_agent
2. parcel_analyst, irrigation_specialist, operations_agent
3. operations_agent
The final step must always be operations_agent. Use route 1 for normal irrigation analysis, route 2 for sensor-quality checks, and route 3 for summaries of existing alerts.
Do not decide whether to irrigate. Do not claim to operate valves or machinery. Deterministic backend rules make and validate every irrigation decision.`

function getConfiguration(): { apiUrl: string; apiKey: string; model: string } {
  const apiUrl = process.env.HERMES_API_URL?.trim().replace(/\/$/, '')
  const apiKey = process.env.HERMES_API_KEY?.trim()
  if (!apiUrl || !apiKey) {
    throw new IntegrationUnavailableError('Hermes unavailable')
  }

  let url: URL
  try {
    url = new URL(apiUrl)
  } catch {
    throw new IntegrationUnavailableError('Hermes unavailable')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new IntegrationUnavailableError('Hermes unavailable')
  }

  return {
    apiUrl: url.toString().replace(/\/$/, ''),
    apiKey,
    model: process.env.HERMES_MODEL?.trim() || 'hermes-agent',
  }
}

export async function createHermesPlan(
  request: string,
  sessionId: string,
): Promise<PlanningProposal> {
  const { apiUrl, apiKey, model } = getConfiguration()
  const response = await fetchWithTimeout(
    `${apiUrl}/v1/chat/completions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-Hermes-Session-Id': sessionId,
      },
      body: JSON.stringify({
        model,
        stream: false,
        messages: [
          { role: 'system', content: MANAGER_INSTRUCTIONS },
          { role: 'user', content: request },
        ],
      }),
    },
    20_000,
  )

  if (!response.ok) {
    throw new IntegrationRequestError('Hermes request failed')
  }

  let body: ChatCompletion
  try {
    body = (await response.json()) as ChatCompletion
  } catch {
    throw new IntegrationRequestError('Hermes request failed')
  }
  const content = body.choices?.[0]?.message?.content
  if (typeof content !== 'string') {
    throw new IntegrationRequestError('Hermes returned an invalid plan')
  }
  return parseHermesPlan(content)
}

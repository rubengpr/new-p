import {
  IntegrationRequestError,
  IntegrationUnavailableError,
} from '@/lib/integrations/errors'
import { fetchWithTimeout } from '@/lib/integrations/fetch'
import { assertServerOnly } from '@/lib/integrations/server-only'

assertServerOnly()

export async function generateSpeech(text: string): Promise<ArrayBuffer> {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim()
  const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim()
  if (!apiKey || !voiceId) {
    throw new IntegrationUnavailableError('Audio provider unavailable')
  }

  const response = await fetchWithTimeout(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': apiKey,
      },
      body: JSON.stringify({
        text,
        model_id:
          process.env.ELEVENLABS_MODEL_ID?.trim() || 'eleven_multilingual_v2',
      }),
    },
    20_000,
  )

  if (
    !response.ok ||
    !response.headers.get('content-type')?.startsWith('audio/')
  ) {
    throw new IntegrationRequestError('Audio request failed')
  }
  return response.arrayBuffer()
}

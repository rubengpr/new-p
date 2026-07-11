import type { ApiError, ApiSuccess } from '@/types'

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'ApiRequestError'
  }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })
  const payload = (await response.json()) as ApiSuccess<T> | ApiError

  if (!response.ok || 'error' in payload) {
    const message = 'error' in payload ? payload.error : 'Request failed'
    throw new ApiRequestError(message, response.status)
  }

  return payload.data
}

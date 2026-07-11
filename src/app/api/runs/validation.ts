export type CreateRunInput = {
  request: string
  parcelId?: string
}

type ValidationResult<T> =
  { success: true; data: T } | { success: false; error: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function validateCreateRun(
  value: unknown,
): ValidationResult<CreateRunInput> {
  if (!isRecord(value)) {
    return { success: false, error: 'Invalid request body' }
  }

  const allowed = new Set(['request', 'parcelId'])
  if (Object.keys(value).some((key) => !allowed.has(key))) {
    return { success: false, error: 'Invalid request body' }
  }

  if (
    typeof value.request !== 'string' ||
    value.request.trim().length < 3 ||
    value.request.trim().length > 1_000
  ) {
    return { success: false, error: 'Invalid request' }
  }

  if (
    value.parcelId !== undefined &&
    (typeof value.parcelId !== 'string' ||
      value.parcelId.trim().length === 0 ||
      value.parcelId.length > 100)
  ) {
    return { success: false, error: 'Invalid parcel' }
  }

  return {
    success: true,
    data: {
      request: value.request.trim(),
      ...(value.parcelId === undefined
        ? {}
        : { parcelId: value.parcelId.trim() }),
    },
  }
}

export function validateRunId(value: string): ValidationResult<string> {
  const id = value.trim()
  if (id.length === 0 || id.length > 100 || /[\u0000-\u001f]/.test(id)) {
    return { success: false, error: 'Invalid run id' }
  }
  return { success: true, data: id }
}

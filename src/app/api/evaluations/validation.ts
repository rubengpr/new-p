type EvaluationInput = {
  caseNames?: string[]
}

type ValidationResult =
  { success: true; data: EvaluationInput } | { success: false; error: string }

export function validateEvaluationInput(value: unknown): ValidationResult {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { success: false, error: 'Invalid request body' }
  }
  const record = value as Record<string, unknown>
  if (Object.keys(record).some((key) => key !== 'caseNames')) {
    return { success: false, error: 'Invalid request body' }
  }
  if (record.caseNames === undefined) return { success: true, data: {} }
  if (
    !Array.isArray(record.caseNames) ||
    record.caseNames.length === 0 ||
    record.caseNames.length > 20 ||
    record.caseNames.some(
      (name) =>
        typeof name !== 'string' || name.length === 0 || name.length > 100,
    )
  ) {
    return { success: false, error: 'Invalid evaluation cases' }
  }
  return {
    success: true,
    data: { caseNames: [...new Set(record.caseNames)] as string[] },
  }
}

export function validateAccessInput(
  input: unknown,
):
  | { success: true; data: { name: string } }
  | { success: false; error: string } {
  if (typeof input !== 'object' || input === null || !('name' in input)) {
    return { success: false, error: 'Invalid request' }
  }
  if (typeof input.name !== 'string') {
    return { success: false, error: 'Invalid request' }
  }
  const name = input.name.trim()
  if (!name || name.length > 120) {
    return { success: false, error: 'Invalid request' }
  }
  return { success: true, data: { name } }
}

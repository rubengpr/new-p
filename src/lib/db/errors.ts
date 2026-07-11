import type { PostgrestError } from '@supabase/supabase-js'

export class DatabaseError extends Error {
  constructor(operation: string, options?: { cause?: PostgrestError }) {
    super(`Database operation failed: ${operation}`, options)
    this.name = 'DatabaseError'
  }
}

export function throwDatabaseError(
  operation: string,
  error: PostgrestError | null,
): never {
  throw new DatabaseError(operation, { cause: error ?? undefined })
}

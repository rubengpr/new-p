export function assertServerOnly(): void {
  if (typeof window !== 'undefined') {
    throw new Error('Integration modules can only run on the server')
  }
}

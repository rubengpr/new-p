import type { ExecutionReport } from '@/lib/integrations/execution-report'

export function buildAudioBriefing(report: ExecutionReport): string {
  const actions = report.actions.map((action) => {
    const evidence = [
      action.moisture === null ? null : `moisture ${action.moisture} percent`,
      action.minimumMoisture === null
        ? null
        : `minimum ${action.minimumMoisture} percent`,
      action.forecastRainMm === null
        ? null
        : `forecast rain ${action.forecastRainMm} millimeters`,
      ...action.evidence.slice(0, 2).map((item) => item.value),
    ]
      .filter((item): item is string => Boolean(item))
      .join(', ')
    const escalation = action.escalated
      ? 'This case has been escalated and requires human review. '
      : ''
    return `${action.parcel}. Decision: ${action.decision}. Evidence: ${evidence || 'see the private trace'}. ${action.explanation}. Next step: ${action.nextStep}. ${escalation}`
  })

  return `Dynamic briefing for run ${report.runId}. Almond records recommendations and does not activate valves or machinery. ${actions.join(' ')}`
}

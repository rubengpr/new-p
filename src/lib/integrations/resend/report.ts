import type {
  ExecutionReport,
  ReportAction,
} from '@/lib/integrations/execution-report'

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function formatEvidence(action: ReportAction): string {
  const measured = [
    action.moisture === null ? null : `Current moisture: ${action.moisture}%`,
    action.minimumMoisture === null
      ? null
      : `Minimum threshold: ${action.minimumMoisture}%`,
    action.forecastRainMm === null
      ? null
      : `Forecast rain: ${action.forecastRainMm} mm`,
  ].filter((item): item is string => Boolean(item))
  const external = action.evidence.map((item) =>
    item.source
      ? `${item.title}: ${item.value} (${item.source})`
      : `${item.title}: ${item.value}`,
  )
  return (
    [...measured, ...external].join('\n') ||
    'Evidence recorded in the private trace.'
  )
}

export function buildNotificationEmail(
  report: ExecutionReport,
  traceUrl: string,
): { subject: string; text: string; html: string } {
  const subject = `Irrigation report — ${report.actions.map((item) => item.parcel).join(', ')}`
  const sections = report.actions.map((action) => {
    const confidence =
      action.confidence === null
        ? 'Not available'
        : `${Math.round(action.confidence * 100)}%`
    return [
      `Parcel: ${action.parcel}`,
      `Decision: ${action.decision}`,
      `Confidence: ${confidence}`,
      `Evidence:\n${formatEvidence(action)}`,
      `Explanation: ${action.explanation}`,
      `Next step: ${action.nextStep}`,
    ].join('\n')
  })
  const text = [
    'Almond has recorded recommendations; it has not activated valves or machinery.',
    ...sections,
    `Private trace: ${traceUrl}`,
  ].join('\n\n')

  return {
    subject,
    text,
    html: `<p>Almond has recorded recommendations; it has not activated valves or machinery.</p>${report.actions
      .map(
        (action) =>
          `<section><h2>${escapeHtml(action.parcel)}</h2><p><strong>Decision:</strong> ${escapeHtml(action.decision)}</p><p><strong>Evidence:</strong></p><pre>${escapeHtml(formatEvidence(action))}</pre><p><strong>Explanation:</strong> ${escapeHtml(action.explanation)}</p><p><strong>Next step:</strong> ${escapeHtml(action.nextStep)}</p></section>`,
      )
      .join(
        '',
      )}<p><a href="${escapeHtml(traceUrl)}">Open private trace</a></p>`,
  }
}

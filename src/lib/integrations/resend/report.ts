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
    action.moisture === null ? null : `Humedad actual: ${action.moisture}%`,
    action.minimumMoisture === null
      ? null
      : `Umbral mínimo: ${action.minimumMoisture}%`,
    action.forecastRainMm === null
      ? null
      : `Lluvia prevista: ${action.forecastRainMm} mm`,
  ].filter((item): item is string => Boolean(item))
  const external = action.evidence.map((item) =>
    item.source
      ? `${item.title}: ${item.value} (${item.source})`
      : `${item.title}: ${item.value}`,
  )
  return (
    [...measured, ...external].join('\n') ||
    'Evidencia registrada en la traza privada.'
  )
}

export function buildNotificationEmail(
  report: ExecutionReport,
  traceUrl: string,
): { subject: string; text: string; html: string } {
  const subject = `Informe de riego — ${report.actions.map((item) => item.parcel).join(', ')}`
  const sections = report.actions.map((action) => {
    const confidence =
      action.confidence === null
        ? 'No disponible'
        : `${Math.round(action.confidence * 100)}%`
    return [
      `Parcela: ${action.parcel}`,
      `Decisión: ${action.decision}`,
      `Confianza: ${confidence}`,
      `Evidencia:\n${formatEvidence(action)}`,
      `Explicación: ${action.explanation}`,
      `Siguiente paso: ${action.nextStep}`,
    ].join('\n')
  })
  const text = [
    'Almond ha registrado recomendaciones; no ha activado válvulas ni maquinaria.',
    ...sections,
    `Traza privada: ${traceUrl}`,
  ].join('\n\n')

  return {
    subject,
    text,
    html: `<p>Almond ha registrado recomendaciones; no ha activado válvulas ni maquinaria.</p>${report.actions
      .map(
        (action) =>
          `<section><h2>${escapeHtml(action.parcel)}</h2><p><strong>Decisión:</strong> ${escapeHtml(action.decision)}</p><p><strong>Evidencia:</strong></p><pre>${escapeHtml(formatEvidence(action))}</pre><p><strong>Explicación:</strong> ${escapeHtml(action.explanation)}</p><p><strong>Siguiente paso:</strong> ${escapeHtml(action.nextStep)}</p></section>`,
      )
      .join(
        '',
      )}<p><a href="${escapeHtml(traceUrl)}">Abrir traza privada</a></p>`,
  }
}

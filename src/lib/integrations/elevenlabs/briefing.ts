import type { ExecutionReport } from '@/lib/integrations/execution-report'

export function buildAudioBriefing(report: ExecutionReport): string {
  const actions = report.actions.map((action) => {
    const evidence = [
      action.moisture === null ? null : `humedad ${action.moisture} por ciento`,
      action.minimumMoisture === null
        ? null
        : `mínimo ${action.minimumMoisture} por ciento`,
      action.forecastRainMm === null
        ? null
        : `lluvia prevista ${action.forecastRainMm} milímetros`,
      ...action.evidence.slice(0, 2).map((item) => item.value),
    ]
      .filter((item): item is string => Boolean(item))
      .join(', ')
    const escalation = action.escalated
      ? 'Este caso está escalado y requiere revisión humana. '
      : ''
    return `${action.parcel}. Decisión: ${action.decision}. Evidencias: ${evidence || 'consultar la traza privada'}. ${action.explanation}. Siguiente paso: ${action.nextStep}. ${escalation}`
  })

  return `Informe dinámico de la ejecución ${report.runId}. Almond registra recomendaciones y no activa válvulas ni maquinaria. ${actions.join(' ')}`
}

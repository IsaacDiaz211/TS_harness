/**
 * Comando /metrics - Muestra métricas de la sesión.
 */

import { Default } from './registry';

/**
 * Referencia al agente principal.
 * Se establece desde main.ts.
 */
let agentRef: any = null;

export function setAgentRef(agent: any): void {
  agentRef = agent;
}

Default.register({
  name: '/metrics',
  description: 'Muestra métricas de la sesión',
  run: async (_args: string) => {
    if (!agentRef) {
      return 'Error: Agente no disponible';
    }

    const metrics = agentRef.metrics();

    const toolUsageText =
      metrics.toolUsage &&
      Object.keys(metrics.toolUsage).length > 0
        ? Object.entries(metrics.toolUsage)
            .map(([tool, count]) => `    • ${tool}: ${count}`)
            .join('\n')
        : '    Sin herramientas utilizadas';

    const lines = [
      '',
      '📊 MÉTRICAS DEL AGENTE',
      '────────────────────────────',
      `Consultas realizadas: ${metrics.totalQueries}`,
      '',
      `Tiempo promedio de respuesta: ${metrics.averageResponseTimeMs.toFixed(2)} ms`,
      `Turnos promedio por consulta: ${metrics.averageTurnsPerQuery.toFixed(2)}`,
      `Herramientas promedio por consulta: ${metrics.averageToolsPerQuery.toFixed(2)}`,
      '',
      `Tasa de éxito de herramientas: ${metrics.toolSuccessRate.toFixed(2)}%`,
      `Total ejecuciones de herramientas: ${metrics.toolExecutions}`,
      `Ejecuciones exitosas: ${metrics.successfulToolExecutions}`,
      '',
      `Máximo de turnos observado: ${metrics.maxObservedTurns}`,
      `Límite configurado: ${metrics.configuredMaxTurns}`,
      '',
      'Herramientas utilizadas:',
      toolUsageText,
      ''
    ];

    return lines.join('\n');
  },
});


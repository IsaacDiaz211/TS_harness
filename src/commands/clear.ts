/**
 * Comando /clear - Limpia el historial de conversación.
 */

import { Default } from './registry';

/**
 * Referencia al agente principal.
 * Se establece desde main.ts.
 */
let agentRef: { clear(): void } | null = null;

export function setAgentRef(agent: { clear(): void }): void {
  agentRef = agent;
}

Default.register({
  name: '/clear',
  description: 'Limpia el historial de conversación',
  run: async (_args: string) => {
    if (!agentRef) {
      return 'Error: Agente no disponible';
    }

    agentRef.clear();
    return 'Historial de conversación limpiado.';
  },
});

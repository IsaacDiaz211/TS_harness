/**
 * Comando /model - Muestra o cambia el modelo LLM.
 */

import { Default } from './registry';

/**
 * Referencia al agente principal.
 * Se establece desde main.ts.
 */
let agentRef: { provider: { model(): string; setModel(name: string): void } } | null = null;

export function setAgentRef(agent: { provider: { model(): string; setModel(name: string): void } }): void {
  agentRef = agent;
}

Default.register({
  name: '/model',
  description: 'Muestra o cambia el modelo LLM',
  run: async (args: string) => {
    if (!agentRef) {
      return 'Error: Agente no disponible';
    }

    // Si no hay argumentos, mostrar modelo actual
    if (!args) {
      return `Modelo actual: ${agentRef.provider.model()}`;
    }

    // Cambiar modelo
    const modelName = args.trim();
    agentRef.provider.setModel(modelName);
    
    return `Modelo cambiado a: ${modelName}`;
  },
});

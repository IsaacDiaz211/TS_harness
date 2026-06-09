/**
 * Comando /provider - Muestra o cambia el proveedor LLM.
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
  name: '/provider',
  description: 'Muestra o cambia el proveedor LLM',
  run: async (args: string) => {
    if (!agentRef) {
      return 'Error: Agente no disponible';
    }

    // Si no hay argumentos, mostrar proveedor actual
    if (!args) {
      return `Proveedor actual: openai (modelo: ${agentRef.provider.model()})`;
    }

    // Por ahora solo soportamos OpenAI
    const providerName = args.toLowerCase();
    if (providerName !== 'openai') {
      return `Proveedor no soportado: ${providerName}. Solo se soporta openai.`;
    }

    return `Proveedor: openai (modelo: ${agentRef.provider.model()})`;
  },
});

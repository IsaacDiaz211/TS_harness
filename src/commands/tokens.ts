/**
 * Comando /tokens - Muestra el uso de tokens.
 */

import { Default } from './registry';

/**
 * Referencia al agente principal.
 * Se establece desde main.ts.
 */
let agentRef: { 
  totalUsage(): { inputTokens: number; outputTokens: number };
  estimatedCostUSD(): number;
} | null = null;

export function setAgentRef(agent: { 
  totalUsage(): { inputTokens: number; outputTokens: number };
  estimatedCostUSD(): number;
}): void {
  agentRef = agent;
}

Default.register({
  name: '/tokens',
  description: 'Muestra el uso de tokens de la sesión',
  run: async (_args: string) => {
    if (!agentRef) {
      return 'Error: Agente no disponible';
    }

    const usage = agentRef.totalUsage();
    const cost = agentRef.estimatedCostUSD();
    
    const lines = [
      'Uso de tokens de la sesión:\n',
      `  Input tokens:  ${usage.inputTokens.toLocaleString()}`,
      `  Output tokens: ${usage.outputTokens.toLocaleString()}`,
      `  Total tokens:  ${(usage.inputTokens + usage.outputTokens).toLocaleString()}`,
    ];
    
    if (cost >= 0) {
      lines.push(`  Costo estimado: $${cost.toFixed(4)}`);
    }
    
    return lines.join('\n');
  },
});

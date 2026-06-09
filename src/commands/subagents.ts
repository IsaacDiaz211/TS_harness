/**
 * Comando /subagents - Lista los subagentes disponibles.
 */

import { Default } from './registry';

/**
 * Referencia al registro de subagentes.
 * Se establece desde main.ts.
 */
let subagentsRef: { list(): string[] } | null = null;

export function setSubagentsRef(subagents: { list(): string[] }): void {
  subagentsRef = subagents;
}

Default.register({
  name: '/subagents',
  description: 'Lista los subagentes disponibles',
  run: async (_args: string) => {
    if (!subagentsRef) {
      return 'Error: Registro de subagentes no disponible';
    }

    const subagents = subagentsRef.list();
    
    if (subagents.length === 0) {
      return 'No hay subagentes registrados.';
    }

    const lines = ['Subagentes disponibles:\n'];
    
    for (const subagent of subagents) {
      lines.push(`  - ${subagent}`);
    }
    
    return lines.join('\n');
  },
});

/**
 * Comando /tools - Lista las herramientas disponibles.
 */

import { Default } from './registry';

/**
 * Referencia al registro de herramientas.
 * Se establece desde main.ts.
 */
let toolsRef: { list(): string[] } | null = null;

export function setToolsRef(tools: { list(): string[] }): void {
  toolsRef = tools;
}

Default.register({
  name: '/tools',
  description: 'Lista las herramientas disponibles',
  run: async (_args: string) => {
    if (!toolsRef) {
      return 'Error: Registro de herramientas no disponible';
    }

    const tools = toolsRef.list();
    
    if (tools.length === 0) {
      return 'No hay herramientas registradas.';
    }

    const lines = ['Herramientas disponibles:\n'];
    
    for (const tool of tools) {
      lines.push(`  - ${tool}`);
    }
    
    return lines.join('\n');
  },
});

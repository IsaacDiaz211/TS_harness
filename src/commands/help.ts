/**
 * Comando /help - Muestra los comandos disponibles.
 */

import { Default } from './registry';

Default.register({
  name: '/help',
  description: 'Muestra los comandos disponibles',
  run: async (_args: string) => {
    const commands = Default.list();
    
    const lines = ['Comandos disponibles:\n'];
    
    for (const cmd of commands) {
      lines.push(`  ${cmd.name.padEnd(20)} ${cmd.description}`);
    }
    
    lines.push('\nEscribe cualquier texto para hablar con el agente.');
    
    return lines.join('\n');
  },
});

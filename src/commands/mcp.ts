/**
 * Comando /mcp - Gestión de servidores MCP.
 * Actualmente muestra un mensaje de "Próximamente".
 */

import { Default } from './registry';

Default.register({
  name: '/mcp',
  description: 'Gestión de servidores MCP (Próximamente)',
  run: async (_args: string) => {
    return 'La integración con MCP (Model Context Protocol) estará disponible en una versión futura.\n\nMCP permite conectar herramientas remotas al agente,扩展ando sus capacidades sin modificar el código.';
  },
});

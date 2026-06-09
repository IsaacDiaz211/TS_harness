/**
 * Herramienta para leer archivos del sistema de archivos.
 * Lee el contenido de un archivo y lo devuelve como texto.
 */

import { Tool, ToolResult } from './registry';
import { ToolDef } from '../api/types';
import { Default } from './registry';

export class ReadFileTool implements Tool {
  definition(): ToolDef {
    return {
      name: 'read_file',
      description: 'Lee el contenido de un archivo del sistema de archivos. Útil para examinar código, configuraciones, y documentación.',
      inputSchema: {
        path: {
          type: 'string',
          description: 'Ruta al archivo a leer',
        },
      },
      required: ['path'],
    };
  }

  async execute(input: string): Promise<ToolResult> {
    try {
      const { path } = JSON.parse(input);
      
      if (!path || typeof path !== 'string') {
        return {
          result: 'Error: Se requiere una ruta de archivo válida',
          isError: true,
        };
      }

      // Leer el archivo usando Bun
      const file = Bun.file(path);
      const exists = await file.exists();
      
      if (!exists) {
        return {
          result: `Error: El archivo no existe: ${path}`,
          isError: true,
        };
      }

      const content = await file.text();
      
      return {
        result: content,
        isError: false,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        result: `Error leyendo archivo: ${message}`,
        isError: true,
      };
    }
  }
}

// Auto-registro
Default.register(new ReadFileTool());

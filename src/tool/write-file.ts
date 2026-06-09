/**
 * Herramienta para escribir archivos en el sistema de archivos.
 * Escribe contenido en un archivo, creando directorios si es necesario.
 * 
 * Nota: En el harness Go, esta herramienta muestra un modal de aprobación
 * con el diff antes de escribir. Aquí escribimos directamente por simplicidad
 * didáctica. En producción, se debería integrar con el flujo de aprobación.
 */

import { Tool, ToolResult } from './registry';
import { ToolDef } from '../api/types';
import { Default } from './registry';
import { dirname } from 'path';

export class WriteFileTool implements Tool {
  /**
   * Callback opcional para solicitar aprobación antes de escribir.
   * Si no se establece, se escribe directamente.
   */
  static approveCallback: ((prompt: string, detail: string) => Promise<boolean>) | null = null;

  definition(): ToolDef {
    return {
      name: 'write_file',
      description: 'Escribe contenido en un archivo. Crea directorios padre si no existen. Útil para crear o modificar archivos de código, configuración, y documentación.',
      inputSchema: {
        path: {
          type: 'string',
          description: 'Ruta al archivo a escribir',
        },
        content: {
          type: 'string',
          description: 'Contenido a escribir en el archivo',
        },
      },
      required: ['path', 'content'],
    };
  }

  async execute(input: string): Promise<ToolResult> {
    try {
      const { path, content } = JSON.parse(input);
      
      if (!path || typeof path !== 'string') {
        return {
          result: 'Error: Se requiere una ruta de archivo válida',
          isError: true,
        };
      }

      if (content === undefined || typeof content !== 'string') {
        return {
          result: 'Error: Se requiere contenido válido',
          isError: true,
        };
      }

      // Si hay un callback de aprobación, solicitar confirmación
      if (WriteFileTool.approveCallback) {
        const detail = `Archivo: ${path}\n\nContenido:\n${content}`;
        const approved = await WriteFileTool.approveCallback(
          `¿Escribir en ${path}?`,
          detail
        );
        
        if (!approved) {
          return {
            result: 'Escritura cancelada por el usuario',
            isError: false,
          };
        }
      }

      // Crear directorios padre si no existen
      const dir = dirname(path);
      await Bun.write(path, content);
      
      return {
        result: `Archivo escrito exitosamente: ${path}`,
        isError: false,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        result: `Error escribiendo archivo: ${message}`,
        isError: true,
      };
    }
  }
}

// Auto-registro
Default.register(new WriteFileTool());

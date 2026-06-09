/**
 * Herramienta para buscar información en la memoria persistente.
 * Permite al agente recuperar información de sesiones anteriores.
 */

import { Tool, ToolResult } from './registry';
import { ToolDef } from '../api/types';
import { Default } from './registry';

/**
 * Referencia al store de memoria.
 * Se establece desde main.ts después de inicializar la memoria.
 */
let memoryStore: { recall: (query: string, limit?: number) => Promise<Array<{ content: string; tags: string[] }>> } | null = null;

export function setMemoryStore(store: { recall: (query: string, limit?: number) => Promise<Array<{ content: string; tags: string[] }>> }): void {
  memoryStore = store;
}

export class RecallTool implements Tool {
  definition(): ToolDef {
    return {
      name: 'recall',
      description: 'Busca información en la memoria persistente de sesiones anteriores. Útil para encontrar convenciones del proyecto, preferencias del usuario, y decisiones pasadas.',
      inputSchema: {
        query: {
          type: 'string',
          description: 'Texto a buscar en la memoria',
        },
        limit: {
          type: 'number',
          description: 'Número máximo de resultados (por defecto 5)',
        },
      },
      required: ['query'],
    };
  }

  async execute(input: string): Promise<ToolResult> {
    try {
      const { query, limit } = JSON.parse(input);
      
      if (!query || typeof query !== 'string') {
        return {
          result: 'Error: Se requiere una consulta válida',
          isError: true,
        };
      }

      if (!memoryStore) {
        return {
          result: 'Error: Sistema de memoria no disponible',
          isError: true,
        };
      }

      const entries = await memoryStore.recall(query, limit ?? 5);

      if (entries.length === 0) {
        return {
          result: 'No se encontraron recuerdos para esta consulta',
          isError: false,
        };
      }

      // Formatear resultados
      const formatted = entries.map((entry, i) => {
        const tags = entry.tags.length > 0 ? ` [${entry.tags.join(', ')}]` : '';
        return `${i + 1}. ${entry.content}${tags}`;
      }).join('\n\n');

      return {
        result: `Encontrados ${entries.length} recuerdos:\n\n${formatted}`,
        isError: false,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        result: `Error buscando en memoria: ${message}`,
        isError: true,
      };
    }
  }
}

// Auto-registro
Default.register(new RecallTool());

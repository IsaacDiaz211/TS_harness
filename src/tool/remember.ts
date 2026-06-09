/**
 * Herramienta para guardar información en la memoria persistente.
 * Permite al agente recordar información entre sesiones.
 */

import { Tool, ToolResult } from './registry';
import { ToolDef } from '../api/types';
import { Default } from './registry';

/**
 * Referencia al store de memoria.
 * Se establece desde main.ts después de inicializar la memoria.
 */
let memoryStore: { save: (entry: { kind: string; content: string; tags: string[] }) => Promise<void> } | null = null;

export function setMemoryStore(store: { save: (entry: { kind: string; content: string; tags: string[] }) => Promise<void> }): void {
  memoryStore = store;
}

export class RememberTool implements Tool {
  definition(): ToolDef {
    return {
      name: 'remember',
      description: 'Guarda información importante en la memoria persistente para uso futuro. Útil para recordar convenciones del proyecto, preferencias del usuario, y decisiones importantes.',
      inputSchema: {
        content: {
          type: 'string',
          description: 'Contenido a recordar',
        },
        kind: {
          type: 'string',
          description: 'Tipo de recuerdo: note, preference, session_summary',
          enum: ['note', 'preference', 'session_summary'],
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Etiquetas para categorizar el recuerdo',
        },
      },
      required: ['content', 'kind'],
    };
  }

  async execute(input: string): Promise<ToolResult> {
    try {
      const { content, kind, tags } = JSON.parse(input);
      
      if (!content || typeof content !== 'string') {
        return {
          result: 'Error: Se requiere contenido válido',
          isError: true,
        };
      }

      if (!kind || !['note', 'preference', 'session_summary'].includes(kind)) {
        return {
          result: 'Error: Se requiere un tipo válido (note, preference, session_summary)',
          isError: true,
        };
      }

      if (!memoryStore) {
        return {
          result: 'Error: Sistema de memoria no disponible',
          isError: true,
        };
      }

      await memoryStore.save({
        kind,
        content,
        tags: Array.isArray(tags) ? tags : [],
      });

      return {
        result: `Recordado: ${content.substring(0, 50)}${content.length > 50 ? '...' : ''}`,
        isError: false,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        result: `Error guardando en memoria: ${message}`,
        isError: true,
      };
    }
  }
}

// Auto-registro
Default.register(new RememberTool());

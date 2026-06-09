/**
 * Interfaz para estrategias de compactación.
 * La compactación reduce el historial de conversación para ahorrar tokens.
 */

import { Message } from '../api/types';

export interface CompactionStrategy {
  /**
   * Compacta el historial de mensajes si es necesario.
   * @param messages - Historial completo de la conversación
   * @returns Historial compactado (puede ser el mismo si no se necesita compactación)
   */
  compact(messages: Message[]): Promise<Message[]>;
}

/**
 * Estrategia de no compactación.
 * Devuelve los mensajes sin cambios.
 */
export class NoCompaction implements CompactionStrategy {
  async compact(messages: Message[]): Promise<Message[]> {
    return messages;
  }
}

/**
 * Encuentra un punto de división seguro en el historial.
 * Un punto seguro es justo antes de un mensaje de usuario que no contiene
 * resultados de herramientas (tool_result).
 */
export function findSafeSplitPoint(messages: Message[]): number {
  // Buscar hacia atrás desde el final
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    
    // Si es un mensaje de usuario sin resultados de herramientas, es un buen punto
    if (message.role === 'user') {
      const hasToolResults = message.content.some(block => block.type === 'tool_result');
      if (!hasToolResults) {
        return i;
      }
    }
  }
  
  // Si no encontramos un punto seguro, devolver 0
  return 0;
}

/**
 * Estrategia de compactación por ventana deslizante.
 * Mantiene solo los últimos N mensajes, asegurando puntos de división seguros.
 */

import { Message } from '../api/types';
import { CompactionStrategy, findSafeSplitPoint } from './strategy';

export interface SlidingWindowConfig {
  maxMessages: number;
}

export class SlidingWindow implements CompactionStrategy {
  private maxMessages: number;

  constructor(config: SlidingWindowConfig = { maxMessages: 50 }) {
    this.maxMessages = config.maxMessages;
  }

  async compact(messages: Message[]): Promise<Message[]> {
    // Si estamos bajo el límite, no hacer nada
    if (messages.length <= this.maxMessages) {
      return messages;
    }

    // Encontrar un punto de división seguro
    const splitPoint = findSafeSplitPoint(messages);
    
    // Si no encontramos un punto seguro, tomar los últimos maxMessages
    if (splitPoint === 0) {
      return messages.slice(-this.maxMessages);
    }
    
    // Tomar desde el punto de división hasta el final
    const compacted = messages.slice(splitPoint);
    
    // Si aún estamos sobre el líimo, truncar desde el inicio
    if (compacted.length > this.maxMessages) {
      return compacted.slice(-this.maxMessages);
    }
    
    return compacted;
  }
}

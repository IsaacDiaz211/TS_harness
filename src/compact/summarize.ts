/**
 * Estrategia de compactación por resumen.
 * Resume mensajes antiguos cuando el historial crece demasiado.
 */

import { Message, Block, renderTranscript } from '../api/types';
import { CompactionStrategy, findSafeSplitPoint } from './strategy';
import { Provider } from '../provider/provider';

export interface SummarizeConfig {
  threshold: number;
  maxTranscript: number;
}

export class Summarize implements CompactionStrategy {
  private provider: Provider;
  private threshold: number;
  private maxTranscript: number;

  constructor(provider: Provider, config: SummarizeConfig = { threshold: 50, maxTranscript: 50000 }) {
    this.provider = provider;
    this.threshold = config.threshold;
    this.maxTranscript = config.maxTranscript;
  }

  async compact(messages: Message[]): Promise<Message[]> {
    // Si estamos bajo el umbral, no hacer nada
    if (messages.length < this.threshold) {
      return messages;
    }

    // Encontrar un punto de división seguro para separar mensajes antiguos
    const splitPoint = findSafeSplitPoint(messages);
    
    // Si no hay un buen punto de división o los mensajes recientes son suficientes,
    // usar ventana deslizante simple
    if (splitPoint === 0 || messages.length - splitPoint < 10) {
      return messages.slice(-this.threshold);
    }

    // Tomar mensajes antiguos para resumir
    const oldMessages = messages.slice(0, splitPoint);
    const recentMessages = messages.slice(splitPoint);

    // Generar transcript de mensajes antiguos
    let transcript = renderTranscript(oldMessages);
    if (transcript.length > this.maxTranscript) {
      transcript = transcript.substring(0, this.maxTranscript) + '\n[...truncated...]';
    }

    // Crear prompt de resumen
    const instruction = `You are summarizing a coding-agent conversation for context compaction.

Output format, exactly:

<one paragraph summarizing the conversation so far, including what was worked on, decided, learned, or left open>

Keep it concise but informative. Focus on technical details, file names, and decisions made.

Transcript follows:

`;

    try {
      // Llamar al proveedor para generar el resumen
      const response = await this.provider.send(
        [{
          role: 'user',
          content: [{ type: 'text', text: instruction + transcript }],
        }],
        []
      );

      // Extraer texto del resumen
      const summaryParts: string[] = [];
      for (const block of response.content) {
        if (block.type === 'text' && block.text) {
          summaryParts.push(block.text);
        }
      }
      const summary = summaryParts.join('\n') || '(conversation summary)';

      // Crear mensaje de resumen
      const summaryMessage: Message = {
        role: 'user',
        content: [{
          type: 'text',
          text: `[Previous conversation summary]\n\n${summary}`,
        }],
      };

      // Devolver resumen + mensajes recientes
      return [summaryMessage, ...recentMessages];
    } catch (error) {
      // Si falla el resumen, usar ventana deslizante
      console.error('Summarization failed, falling back to sliding window:', error);
      return messages.slice(-this.threshold);
    }
  }
}

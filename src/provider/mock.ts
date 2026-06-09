/**
 * Mock provider para tests.
 * Permite probar el harness sin hacer llamadas reales a la API.
 */

import { Message, Response, ToolDef, Usage } from '../api/types';
import { Provider } from './provider';

export class MockProvider implements Provider {
  private modelName: string;
  private responses: Response[] = [];
  private responseIndex = 0;
  private usage: Usage = { inputTokens: 0, outputTokens: 0 };

  constructor(model: string = 'mock-model') {
    this.modelName = model;
  }

  /**
   * Configura las respuestas que devolverá el mock.
   */
  setResponses(responses: Response[]): void {
    this.responses = responses;
    this.responseIndex = 0;
  }

  async send(_messages: Message[], _tools: ToolDef[]): Promise<Response> {
    if (this.responseIndex >= this.responses.length) {
      // Respuesta por defecto si no hay más respuestas configuradas
      return {
        content: [{ type: 'text', text: 'Mock response' }],
        stopReason: 'end_turn',
        usage: { inputTokens: 10, outputTokens: 5 },
      };
    }

    const response = this.responses[this.responseIndex++];
    this.usage = addUsage(this.usage, response.usage);
    return response;
  }

  model(): string {
    return this.modelName;
  }

  setModel(name: string): void {
    this.modelName = name;
  }

  totalUsage(): Usage {
    return { ...this.usage };
  }

  estimatedCostUSD(): number {
    return 0; // Mock no tiene costo
  }
}

function addUsage(a: Usage, b: Usage): Usage {
  return {
    inputTokens: a.inputTokens + b.inputTokens,
    outputTokens: a.outputTokens + b.outputTokens,
  };
}

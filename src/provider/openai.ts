/**
 * Implementación del proveedor OpenAI.
 * Traduce entre los tipos internos y el SDK de OpenAI.
 */

import OpenAI from 'openai';
import { Message, Response, ToolDef, Usage, Block, addUsage } from '../api/types';
import { Provider } from './provider';

/**
 * Costos por token para diferentes modelos de OpenAI.
 * Actualizar según la página de precios de OpenAI.
 */
const MODEL_COSTS: Record<string, { input: number; output: number }> = {
  'gpt-4o': { input: 2.50 / 1_000_000, output: 10.00 / 1_000_000 },
  'gpt-4o-mini': { input: 0.15 / 1_000_000, output: 0.60 / 1_000_000 },
  'gpt-4-turbo': { input: 10.00 / 1_000_000, output: 30.00 / 1_000_000 },
  'gpt-4': { input: 30.00 / 1_000_000, output: 60.00 / 1_000_000 },
  'gpt-3.5-turbo': { input: 0.50 / 1_000_000, output: 1.50 / 1_000_000 },
};

export class OpenAIProvider implements Provider {
  private client: OpenAI;
  private modelName: string;
  private systemPrompt: string;
  private usage: Usage = { inputTokens: 0, outputTokens: 0 };

  /**
   * @param model - Nombre del modelo (ej: 'gpt-4o')
   * @param systemPrompt - Prompt del sistema
   * @param baseURL - URL base de la API (opcional, usa OPENAI_API_BASE_URL del env por defecto)
   */
  constructor(model: string, systemPrompt: string, baseURL?: string) {
    this.client = new OpenAI({
      baseURL: baseURL || process.env.BASE_URL || undefined,
    });
    this.modelName = model;
    this.systemPrompt = systemPrompt;
  }

  async send(messages: Message[], tools: ToolDef[]): Promise<Response> {
    // Convertir mensajes internos a formato OpenAI
    const openaiMessages = this.convertMessages(messages);
    
    // Convertir herramientas a formato OpenAI
    const openaiTools = this.convertTools(tools);

    // Llamada a la API de OpenAI (sin streaming para simplicidad didáctica)
    const response = await this.client.chat.completions.create({
      model: this.modelName,
      messages: openaiMessages,
      tools: openaiTools.length > 0 ? openaiTools : undefined,
      max_tokens: 4096,
    });

    // Acumular uso de tokens
    if (response.usage) {
      const callUsage: Usage = {
        inputTokens: response.usage.prompt_tokens,
        outputTokens: response.usage.completion_tokens,
      };
      this.usage = addUsage(this.usage, callUsage);
    }

    // Convertir respuesta de OpenAI a formato interno
    return this.convertResponse(response);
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
    const costs = MODEL_COSTS[this.modelName];
    if (!costs) return -1;
    
    return (
      this.usage.inputTokens * costs.input +
      this.usage.outputTokens * costs.output
    );
  }

  /**
   * Convierte mensajes internos al formato de OpenAI.
   * OpenAI usa un array de mensajes con roles system/user/assistant.
   */
  private convertMessages(messages: Message[]): OpenAI.Chat.ChatCompletionMessageParam[] {
    const result: OpenAI.Chat.ChatCompletionMessageParam[] = [];

    // Agregar prompt del sistema
    result.push({
      role: 'system',
      content: this.systemPrompt,
    });

    // Convertir cada mensaje
    for (const message of messages) {
      if (message.role === 'user') {
        // Los mensajes de usuario pueden contener tool_results
        const hasToolResults = message.content.some(b => b.type === 'tool_result');
        
        if (hasToolResults) {
          // Convertir tool_results a formato OpenAI
          for (const block of message.content) {
            if (block.type === 'tool_result') {
              result.push({
                role: 'tool',
                tool_call_id: block.toolUseId ?? '',
                content: block.toolResult ?? '',
              });
            }
          }
        } else {
          // Mensaje de usuario normal
          const textParts = message.content
            .filter(b => b.type === 'text')
            .map(b => b.text ?? '');
          
          if (textParts.length > 0) {
            result.push({
              role: 'user',
              content: textParts.join('\n'),
            });
          }
        }
      } else if (message.role === 'assistant') {
        // Los mensajes del asistente pueden contener texto y tool_calls
        const textParts: string[] = [];
        const toolCalls: OpenAI.Chat.ChatCompletionMessageToolCall[] = [];

        for (const block of message.content) {
          if (block.type === 'text' && block.text) {
            textParts.push(block.text);
          } else if (block.type === 'tool_use') {
            toolCalls.push({
              id: block.toolUseId ?? '',
              type: 'function',
              function: {
                name: block.toolName ?? '',
                arguments: block.toolInput ?? '{}',
              },
            });
          }
        }

        const assistantMessage: OpenAI.Chat.ChatCompletionAssistantMessageParam = {
          role: 'assistant',
        };

        if (textParts.length > 0) {
          assistantMessage.content = textParts.join('\n');
        }

        if (toolCalls.length > 0) {
          assistantMessage.tool_calls = toolCalls;
        }

        result.push(assistantMessage);
      }
    }

    return result;
  }

  /**
   * Convierte definiciones de herramientas al formato de OpenAI.
   */
  private convertTools(tools: ToolDef[]): OpenAI.Chat.ChatCompletionTool[] {
    return tools.map(tool => ({
      type: 'function' as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: {
          type: 'object',
          properties: tool.inputSchema,
          required: tool.required ?? [],
        },
      },
    }));
  }

  /**
   * Convierte la respuesta de OpenAI a nuestro formato interno.
   */
  private convertResponse(response: OpenAI.Chat.ChatCompletion): Response {
    const choice = response.choices[0];
    if (!choice) {
      return {
        content: [],
        stopReason: 'other',
        usage: { inputTokens: 0, outputTokens: 0 },
      };
    }

    const content: Block[] = [];
    const message = choice.message;

    // Agregar texto si existe
    if (message.content) {
      content.push({
        type: 'text',
        text: message.content,
      });
    }

    // Agregar tool_calls si existen
    if (message.tool_calls) {
      for (const toolCall of message.tool_calls) {
        content.push({
          type: 'tool_use',
          toolUseId: toolCall.id,
          toolName: toolCall.function.name,
          toolInput: toolCall.function.arguments,
        });
      }
    }

    // Determinar razón de parada
    let stopReason: 'end_turn' | 'tool_use' | 'other' = 'other';
    if (choice.finish_reason === 'stop') {
      stopReason = 'end_turn';
    } else if (choice.finish_reason === 'tool_calls') {
      stopReason = 'tool_use';
    }

    return {
      content,
      stopReason,
      usage: {
        inputTokens: response.usage?.prompt_tokens ?? 0,
        outputTokens: response.usage?.completion_tokens ?? 0,
      },
    };
  }
}

/**
 * Loop principal del agente.
 * Maneja la conversación entre el usuario y el LLM,
 * ejecutando herramientas cuando el modelo las solicita.
 */

import { Message, Response, Block, ToolDef, StopReason } from '../api/types';
import { Provider } from '../provider/provider';
import { ToolRegistry } from '../tool/registry';
import { CompactionStrategy, NoCompaction } from '../compact/strategy';

/**
 * Callback para solicitar aprobación del usuario.
 * Se usa para herramientas como write_file que modifican el sistema.
 */
export type ConfirmCallback = (prompt: string, detail: string) => Promise<boolean>;

export interface AgentConfig {
  provider: Provider;
  tools: ToolRegistry;
  systemPrompt: string;
  compactor?: CompactionStrategy;
  maxTurns?: number;
  confirm?: ConfirmCallback;
}

export class Agent {
  provider: Provider;
  tools: ToolRegistry;
  system: string;
  compactor: CompactionStrategy;
  maxTurns: number;
  confirm: ConfirmCallback | null;
  private messages: Message[] = [];
  // Métricas
  private totalQueries = 0;
  private totalTurns = 0;
  private totalResponseTime = 0;

  private toolExecutions = 0;
  private successfulToolExecutions = 0;

  private maxObservedTurns = 0;
  private totalToolsPerQuery = 0;
  // Herramientas usadas por nombre
  private toolUsage: Record<string, number> = {};

  constructor(config: AgentConfig) {
    this.provider = config.provider;
    this.tools = config.tools;
    this.system = config.systemPrompt;
    this.compactor = config.compactor ?? new NoCompaction();
    this.maxTurns = config.maxTurns ?? 50;
    this.confirm = config.confirm ?? null;
  }

  /**
   * Envía un mensaje del usuario y procesa la respuesta del modelo.
   * Ejecuta herramientas si el modelo las solicita.
   * @param input - Texto del usuario
   * @returns Texto de respuesta del modelo
   */
  async send(input: string): Promise<string> {
    const startTime = Date.now();
    let toolsUsedThisQuery = 0;
    this.totalQueries++;

    // Agregar mensaje del usuario
    this.messages.push({
      role: 'user',
      content: [{ type: 'text', text: input }],
    });

    const { response, toolsUsed } = await this.loop();

    toolsUsedThisQuery = toolsUsed;
    this.totalToolsPerQuery += toolsUsedThisQuery;

    const result = response;

    const endTime = Date.now();

    this.totalResponseTime += (endTime - startTime);

    return result;
  }

  /**
   * Loop principal del agente.
   * Continúa hasta que el modelo deje de usar herramientas o se alcance el límite.
   */
  private async loop(): Promise<{
                      response: string;
                      toolsUsed: number;
   }>{
    let turn = 0;
    let toolsUsed = 0;

    while (turn < this.maxTurns) {
      turn++;

      // Compactar mensajes si es necesario
      this.messages = await this.compactor.compact(this.messages);

      // Obtener definiciones de herramientas
      const toolDefs = this.tools.definitions();

      // Llamar al proveedor
      const response = await this.provider.send(this.messages, toolDefs);

      // Agregar respuesta del asistente al historial
      this.messages.push({
        role: 'assistant',
        content: response.content,
      });

      // Si no hay herramientas que ejecutar, devolver texto
      if (response.stopReason !== 'tool_use') {
        this.totalTurns += turn;
        if (turn > this.maxObservedTurns) {
          this.maxObservedTurns = turn;
        }
        return {
          response: this.extractText(response),
          toolsUsed
        };
      }

      // Ejecutar herramientas y agregar resultados
      const {
        toolResults,
        executedCount
      } = await this.executeTools(response);

      toolsUsed += executedCount;
      
      // Agregar resultados como mensaje del usuario
      this.messages.push({
        role: 'user',
        content: toolResults,
      });
    }
    this.totalTurns += turn;

    if (turn > this.maxObservedTurns) {
      this.maxObservedTurns = turn;
    }
    return {
      response: '(Se alcanzó el límite máximo de turnos)',
      toolsUsed
    };
  }

  /**
   * Ejecuta todas las herramientas solicitadas en la respuesta.
   */
  private async executeTools(
                              response: Response
                            ): Promise<{
                              toolResults: Block[];
                              executedCount: number;
                            }> 
  {
    let executedCount = 0;
    const results: Block[] = [];

    for (const block of response.content) {
      if (block.type !== 'tool_use') continue;

      const toolName = block.toolName ?? '';
      const toolInput = block.toolInput ?? '{}';
      const toolUseId = block.toolUseId ?? '';

      this.toolExecutions++;

      this.toolUsage[toolName] =
      (this.toolUsage[toolName] || 0) + 1;

      executedCount++;

      const result = await this.tools.execute(toolName, toolInput);

      if (!result.isError) {
        this.successfulToolExecutions++;
      }

      results.push({
        type: 'tool_result',
        toolUseId,
        toolResult: result.result,
        isError: result.isError,
      });
    }

    return {
      toolResults: results,
      executedCount
    };
  }

  /**
   * Extrae el texto de una respuesta.
   */
  private extractText(response: Response): string {
    const textParts: string[] = [];
    
    for (const block of response.content) {
      if (block.type === 'text' && block.text) {
        textParts.push(block.text);
      }
    }

    return textParts.join('\n') || '(sin respuesta)';
  }

  /**
   * Obtiene el historial de mensajes.
   */
  getMessages(): Message[] {
    return [...this.messages];
  }

  /**
   * Limpia el historial de mensajes.
   */
  clear(): void {
    this.messages = [];
  }

  /**
   * Obtiene el uso total de tokens del proveedor.
   */
  totalUsage() {
    return this.provider.totalUsage();
  }

  /**
   * Estima el costo en USD.
   */
  estimatedCostUSD(): number {
    return this.provider.estimatedCostUSD();
  }

  averageResponseTimeMs(): number {
  if (this.totalQueries === 0) return 0;

  return this.totalResponseTime / this.totalQueries;
}

averageTurnsPerQuery(): number {
  if (this.totalQueries === 0) return 0;

  return this.totalTurns / this.totalQueries;
}

toolSuccessRate(): number {
  if (this.toolExecutions === 0) return 100;

  return (
    this.successfulToolExecutions /
    this.toolExecutions
  ) * 100;
}

averageToolsPerQuery(): number {
  if (this.totalQueries === 0) return 0;

  return (
    this.totalToolsPerQuery /
    this.totalQueries
  );
}

metrics() {
  return {
    totalQueries: this.totalQueries,

    averageResponseTimeMs:
      this.averageResponseTimeMs(),

    averageTurnsPerQuery:
      this.averageTurnsPerQuery(),

    toolSuccessRate:
      this.toolSuccessRate(),

    toolExecutions:
      this.toolExecutions,

    successfulToolExecutions:
      this.successfulToolExecutions,

    maxObservedTurns:
      this.maxObservedTurns,

    configuredMaxTurns:
      this.maxTurns,

    averageToolsPerQuery:
      this.averageToolsPerQuery(),

    toolUsage:
      this.toolUsage,
  };
}
}

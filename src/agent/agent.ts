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
    // Agregar mensaje del usuario
    this.messages.push({
      role: 'user',
      content: [{ type: 'text', text: input }],
    });

    // Ejecutar el loop del agente
    return this.loop();
  }

  /**
   * Loop principal del agente.
   * Continúa hasta que el modelo deje de usar herramientas o se alcance el límite.
   */
  private async loop(): Promise<string> {
    let turn = 0;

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
        return this.extractText(response);
      }

      // Ejecutar herramientas y agregar resultados
      const toolResults = await this.executeTools(response);
      
      // Agregar resultados como mensaje del usuario
      this.messages.push({
        role: 'user',
        content: toolResults,
      });
    }

    return '(Se alcanzó el límite máximo de turnos)';
  }

  /**
   * Ejecuta todas las herramientas solicitadas en la respuesta.
   */
  private async executeTools(response: Response): Promise<Block[]> {
    const results: Block[] = [];

    for (const block of response.content) {
      if (block.type !== 'tool_use') continue;

      const toolName = block.toolName ?? '';
      const toolInput = block.toolInput ?? '{}';
      const toolUseId = block.toolUseId ?? '';

      // Ejecutar la herramienta
      const result = await this.tools.execute(toolName, toolInput);

      results.push({
        type: 'tool_result',
        toolUseId,
        toolResult: result.result,
        isError: result.isError,
      });
    }

    return results;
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
}

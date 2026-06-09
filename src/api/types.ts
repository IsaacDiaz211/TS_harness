/**
 * Tipos de mensajes compartidos entre todos los componentes del harness.
 * Los proveedores traducen desde/hacia su formato nativo;
 * las herramientas, estrategias de compactación y el loop del agente usan estos tipos.
 */

export type Role = 'user' | 'assistant';

export type BlockType = 'text' | 'tool_use' | 'tool_result';

/**
 * Un bloque de contenido de mensaje. Los campos se interpretan según el Type.
 */
export interface Block {
  type: BlockType;
  
  // Para BlockText
  text?: string;
  
  // Para BlockToolUse y BlockToolResult
  toolUseId?: string;
  toolName?: string;
  toolInput?: string; // JSON raw, pass-through al proveedor
  
  // Para BlockToolResult
  toolResult?: string;
  isError?: boolean;
}

export interface Message {
  role: Role;
  content: Block[];
}

/**
 * Verifica si el mensaje contiene bloques tool_result.
 * Usado por la compactación para encontrar puntos de división seguros
 * (un límite de conversación limpio es justo antes de un mensaje de usuario
 * que NO es resultados de herramientas).
 */
export function hasToolResult(message: Message): boolean {
  return message.content.some(block => block.type === 'tool_result');
}

export interface ToolDef {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  required?: string[];
}

export type StopReason = 'end_turn' | 'tool_use' | 'other';

export interface Response {
  content: Block[];
  stopReason: StopReason;
  usage: Usage;
}

/**
 * Reporta la contabilidad de tokens para una llamada a la API.
 * Los proveedores lo llenan; el harness acumula totales para la sesión.
 */
export interface Usage {
  inputTokens: number;
  outputTokens: number;
  cacheCreationTokens?: number; // tokens escritos en el cache del prompt
  cacheReadTokens?: number;     // tokens servidos desde el cache del prompt
}

/**
 * Suma dos objetos Usage campo por campo.
 * Los acumuladores de proveedores usan esto para doblar un Usage por llamada
 * en el total acumulado.
 */
export function addUsage(a: Usage, b: Usage): Usage {
  return {
    inputTokens: a.inputTokens + b.inputTokens,
    outputTokens: a.outputTokens + b.outputTokens,
    cacheCreationTokens: (a.cacheCreationTokens ?? 0) + (b.cacheCreationTokens ?? 0),
    cacheReadTokens: (a.cacheReadTokens ?? 0) + (b.cacheReadTokens ?? 0),
  };
}

/**
 * Serializa mensajes a un transcript legible por humanos.
 * Usado por prompts de resumen y logs de compactación.
 */
export function renderTranscript(messages: Message[]): string {
  const parts: string[] = [];
  
  for (const message of messages) {
    parts.push(`${message.role}: `);
    
    for (const block of message.content) {
      switch (block.type) {
        case 'text':
          if (block.text) parts.push(block.text);
          break;
        case 'tool_use':
          parts.push(`[called ${block.toolName} with ${block.toolInput}]`);
          break;
        case 'tool_result':
          parts.push(`[tool result: ${block.toolResult}]`);
          break;
      }
      parts.push('\n');
    }
  }
  
  return parts.join('');
}

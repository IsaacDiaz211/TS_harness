/**
 * Subagente de investigación.
 * Se especializa en leer archivos y responder preguntas sobre el código.
 */

import { Subagent } from './registry';
import { Provider } from '../provider/provider';
import { ToolRegistry } from '../tool/registry';
import { Agent } from '../agent/agent';

export interface ResearchConfig {
  provider: Provider;
  tools: ToolRegistry;
}

export class Research implements Subagent {
  private provider: Provider;
  private tools: ToolRegistry;

  constructor(config: ResearchConfig) {
    this.provider = config.provider;
    this.tools = config.tools;
  }

  name(): string {
    return 'research';
  }

  description(): string {
    return 'Investiga el código fuente y responde preguntas sobre la estructura del proyecto. Útil para encontrar definiciones, entender la arquitectura, y explorar archivos.';
  }

  async run(task: string): Promise<string> {
    // Crear un agente temporal para esta tarea
    const agent = new Agent({
      provider: this.provider,
      tools: this.tools,
      systemPrompt: `You are a research subagent. Your job is to investigate the codebase and answer questions about it.

You have access to the read_file tool. Use it to examine files and answer the user's question.

Be thorough but concise. Focus on finding the specific information requested.

Task: ${task}`,
      maxTurns: 10,
    });

    try {
      // Ejecutar la tarea
      const response = await agent.send(task);
      return response;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return `Research failed: ${message}`;
    }
  }
}

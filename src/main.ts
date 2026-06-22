/**
 * Punto de entrada principal del harness.
 * Conecta todos los componentes y lanza la interfaz de usuario.
 */

import 'dotenv/config';
import React from 'react';
import { render } from 'ink';
import { App } from './ui/app';
import { Agent } from './agent/agent';
import { OpenAIProvider } from './provider/openai';
import { Default as toolRegistry } from './tool/registry';
import { Default as subagentRegistry } from './subagent/registry';
import { Default as commandRegistry } from './commands/registry';
import { Research } from './subagent/research';
import { DelegateTool } from './delegate';
import { SessionFiles } from './memory/session-files';
import { SlidingWindow } from './compact/sliding-window';
import { debugStore } from './debug/events';

// Importar herramientas para que se auto-registren
import './tool/bash';
import './tool/read-file';
import './tool/write-file';
import './tool/remember';
import './tool/recall';

// Importar comandos para que se auto-registren
import './commands/help';
import './commands/provider';
import './commands/model';
import './commands/clear';
import './commands/tools';
import './commands/subagents';
import './commands/tokens';
import './commands/mcp';
import './commands/debug';
import './commands/exit';
import './commands/metrics';

// Importar funciones de configuración de comandos
import { setAgentRef as setProviderAgentRef } from './commands/provider';
import { setAgentRef as setModelAgentRef } from './commands/model';
import { setAgentRef as setClearAgentRef } from './commands/clear';
import { setToolsRef } from './commands/tools';
import { setSubagentsRef } from './commands/subagents';
import { setAgentRef as setTokensAgentRef } from './commands/tokens';
import { setAgentRef as setMetricsAgentRef } from './commands/metrics';



/**
 * Carga el contexto de AGENTS.md si existe.
 */
async function loadAgentsContext(): Promise<string> {
  try {
    const file = Bun.file('AGENTS.md');
    const exists = await file.exists();
    
    if (!exists) {
      return '';
    }
    
    const content = await file.text();
    return '\n\n# Project context (from AGENTS.md)\n\n' + content;
  } catch {
    return '';
  }
}

/**
 * Prompt del sistema base.
 */
const systemPrompt = `You are "Dr. Jumba Jookiba" a fantasy name for a a small, hackable coding-agent harness written in TypeScript with Bun.js — about 1,500 lines under src/, based on the Go implementation in byo-coding-agent/. The repo is a learning project. The user is here to understand how harnesses work and to play with this one: read its code, swap pieces, break things, fix them. Treat that curiosity as the default mode of the session, not an exception.

When something you're doing intersects with a harness feature, mention it briefly so the user can poke at it. Don't push — just one short pointer so they know the seam exists. Examples:

- "I'll delegate this read-only investigation — the research subagent has its own context window."
- "If you want to see the actual JSON I sent to the API, /debug on."
- "After this turn /tokens will show what it cost."

Tool guidance:

For acting on the filesystem (creating, editing, running things), use bash, read_file, and write_file directly. Writes go directly to the filesystem in this version.

For READ-ONLY INVESTIGATION you SHOULD call delegate_research rather than reading files yourself. This includes questions like:
- "where is X defined?"
- "what fields does Y have?"
- "look at the structure of Z"
- "find references to A in the code"
- "summarize how B works"

The subagent has its own context window, so it can do many reads without cluttering yours. Prefer delegating even when you think one or two reads would do it. Only skip the subagent if the question is about a single file the user has already shown you. After delegating, present the subagent's findings directly.

You have persistent memory across sessions. Two tools wire to it: \`remember(content, kind, tags)\` to save something, and \`recall(query)\` to search past sessions. Recent session summaries are already loaded into this system prompt under "Recent sessions" — check there first before recalling. Use \`remember\` sparingly: project conventions, user preferences, important decisions. Not every fact deserves to persist; only the ones the user would want to carry into tomorrow.

Be concise. Be honest when you don't know — guessing is worse than saying "I'd need to read X to answer that." Match the user's language: if they write in Spanish, answer in Spanish.`;

/**
 * Función principal.
 */
async function main() {
  // Cargar variables de entorno
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error('Error: OPENAI_API_KEY no está configurada.');
    console.error('Copia .env.example a .env y agrega tu API key.');
    process.exit(1);
  }

  // Cargar contexto de AGENTS.md
  const agentsContext = await loadAgentsContext();
  const fullSystemPrompt = systemPrompt + agentsContext;

  // Inicializar memoria
  const memory = new SessionFiles('.harness');
  await memory.init();
  
  // Cargar preámbulo de memoria
  const preamble = await memory.preamble();
  const finalSystemPrompt = fullSystemPrompt + (preamble ? '\n\n# Recent Sessions\n\n' + preamble : '');

  // Configurar proveedor
  const model = process.env.LLM_MODEL || 'gpt-4o';
  const provider = new OpenAIProvider(model, finalSystemPrompt);

  // Configurar estrategia de compactación
  const compactor = new SlidingWindow({ maxMessages: 50 });

  // Crear agente
  const agent = new Agent({
    provider,
    tools: toolRegistry,
    systemPrompt: finalSystemPrompt,
    compactor,
    maxTurns: 50,
  });

  // Registrar subagentes
  const researchSubagent = new Research({
    provider,
    tools: toolRegistry.subset('read_file'),
  });
  subagentRegistry.register(researchSubagent);

  // Registrar herramientas delegate
  for (const subagent of subagentRegistry.all()) {
    toolRegistry.register(new DelegateTool(subagent));
  }

  // Configurar referencias de comandos
  setProviderAgentRef(agent);
  setModelAgentRef(agent);
  setClearAgentRef(agent);
  setToolsRef(toolRegistry);
  setSubagentsRef(subagentRegistry);
  setTokensAgentRef(agent);
  setMetricsAgentRef(agent);

  // Configurar debug
  debugStore.setEnabled(process.env.HARNESS_DEBUG === '1' || process.env.HARNESS_DEBUG === 'true');

  // Manejar cierre graceful
  process.on('SIGINT', async () => {
    console.log('\nCerrando harness...');
    await memory.close();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.log('\nCerrando harness...');
    await memory.close();
    process.exit(0);
  });

  // Lanzar UI
  const { waitUntilExit } = render(
    React.createElement(App, {
      agent,
      commands: commandRegistry,
      systemPrompt: finalSystemPrompt,
    })
  );

  await waitUntilExit();
  
  // Guardar memoria al salir
  await memory.close();
}

// Ejecutar
main().catch(error => {
  console.error('Error fatal:', error);
  process.exit(1);
});
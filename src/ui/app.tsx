/**
 * Componente principal de la aplicación Ink.
 * Maneja la interfaz de usuario del harness.
 */

import React, { useState, useEffect, useRef } from 'react';
import { Box, Text, useInput, useApp, useStdin } from 'ink';
import { Agent } from '../agent/agent';
import { CommandRegistry } from '../commands/registry';

interface AppProps {
  agent: Agent;
  commands: CommandRegistry;
  systemPrompt: string;
}

type AppState = 'idle' | 'running' | 'awaiting_approval';

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export const App: React.FC<AppProps> = ({ agent, commands, systemPrompt }) => {
  const [state, setState] = useState<AppState>('idle');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [cursorPos, setCursorPos] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const { exit } = useApp();
  const viewportRef = useRef<any>(null);

  // Mensaje de bienvenida
  useEffect(() => {
    setMessages([{
      role: 'system',
      content: `Dr. Jumba Jookiba a tus servicio\nEscribe /help para ver los comandos disponibles.\nRecuerda que mis experimentos pueden ser impredecibles, así que ten cuidado con lo que me pides.`,
    }]);
  }, []);

  // Auto-scroll al final
  useEffect(() => {
    if (viewportRef.current) {
      // En Ink no hay scroll nativo, pero podemos mostrar los últimos mensajes
    }
  }, [messages]);

  // Manejar input del teclado
  useInput((inputChar, key) => {
    if (state === 'running') return; // Ignorar input mientras el agente procesa

    // Enter - enviar mensaje
    if (key.return) {
      if (input.trim()) {
        // Guardar en historial
        setHistory(prev => [...prev, input]);
        setHistoryIndex(-1);
        
        // Procesar input
        handleInput(input.trim());
        setInput('');
        setCursorPos(0);
      }
      return;
    }

    // Backspace
    if (key.backspace || key.delete) {
      if (cursorPos > 0) {
        setInput(prev => prev.slice(0, cursorPos - 1) + prev.slice(cursorPos));
        setCursorPos(prev => prev - 1);
      }
      return;
    }

    // Flechas - historial
    if (key.upArrow) {
      if (history.length > 0) {
        const newIndex = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);
        setHistoryIndex(newIndex);
        setInput(history[newIndex]);
        setCursorPos(history[newIndex].length);
      }
      return;
    }

    if (key.downArrow) {
      if (historyIndex >= 0) {
        const newIndex = historyIndex + 1;
        if (newIndex >= history.length) {
          setHistoryIndex(-1);
          setInput('');
          setCursorPos(0);
        } else {
          setHistoryIndex(newIndex);
          setInput(history[newIndex]);
          setCursorPos(history[newIndex].length);
        }
      }
      return;
    }

    // Flechas - cursor
    if (key.leftArrow) {
      setCursorPos(prev => Math.max(0, prev - 1));
      return;
    }

    if (key.rightArrow) {
      setCursorPos(prev => Math.min(input.length, prev + 1));
      return;
    }

    // Ctrl+C - salir
    if (key.ctrl && inputChar === 'c') {
      exit();
      return;
    }

    // Caracter normal
    if (inputChar && !key.ctrl && !key.meta) {
      setInput(prev => prev.slice(0, cursorPos) + inputChar + prev.slice(cursorPos));
      setCursorPos(prev => prev + 1);
    }
  });

  /**
   * Procesa la entrada del usuario.
   */
  const handleInput = async (text: string) => {
    // Agregar mensaje del usuario a la UI
    setMessages(prev => [...prev, { role: 'user', content: text }]);

    // Verificar si es un comando
    if (text.startsWith('/')) {
      const result = await commands.run(text);
      if (result.executed && result.output) {
        setMessages(prev => [...prev, { role: 'system', content: result.output! }]);
      }
      return;
    }

    // Ejecutar agente
    setState('running');
    
    try {
      const response = await agent.send(text);
      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setMessages(prev => [...prev, { role: 'system', content: `Error: ${message}` }]);
    } finally {
      setState('idle');
    }
  };

  /**
   * Renderiza un mensaje individual.
   */
  const renderMessage = (msg: Message, index: number) => {
    const roleColor = {
      user: 'blue',
      assistant: 'green',
      system: 'yellow',
    }[msg.role];

    const roleLabel = {
      user: 'You',
      assistant: 'Agent',
      system: 'System',
    }[msg.role];

    return (
      <Box key={index} flexDirection="column" marginBottom={1}>
        <Text color={roleColor} bold>
          {roleLabel}:
        </Text>
        <Text>{msg.content}</Text>
      </Box>
    );
  };

  /**
   * Renderiza la línea de estado.
   */
  const renderStatusLine = () => {
    const statusText = state === 'running' ? 'Procesando...' : 'Listo';
    const usage = agent.totalUsage();
    const cost = agent.estimatedCostUSD();
    
    return (
      <Box borderStyle="single" borderColor="gray" paddingX={1}>
        <Text color="gray">
          {statusText} | Tokens: {usage.inputTokens + usage.outputTokens} 
          {cost >= 0 ? ` | Costo: $${cost.toFixed(4)}` : ''}
        </Text>
      </Box>
    );
  };

  /**
   * Renderiza la línea de input.
   */
  const renderInputLine = () => {
    const prompt = state === 'running' ? '⏳ ' : '> ';
    
    return (
      <Box>
        <Text color="cyan">{prompt}</Text>
        <Text>{input.slice(0, cursorPos)}</Text>
        <Text inverse> </Text>
        <Text>{input.slice(cursorPos)}</Text>
      </Box>
    );
  };

  return (
    <Box flexDirection="column" height="100%">
      {/* Banner */}
      <Box marginBottom={1}>
        <Text color="cyan" bold>
          TypeScript Coding Agent Harness
        </Text>
      </Box>

      {/* Mensajes */}
      <Box flexDirection="column" flexGrow={1} ref={viewportRef}>
        {messages.map(renderMessage)}
      </Box>

      {/* Línea de estado */}
      {renderStatusLine()}

      {/* Input */}
      {renderInputLine()}

      {/* Hint */}
      <Box marginTop={1}>
        <Text color="gray" dimColor>
          Escribe /help para comandos | Ctrl+C para salir
        </Text>
      </Box>
    </Box>
  );
};

/**
 * Test básico para verificar que la configuración funciona.
 */

import { describe, it, expect } from 'vitest';
import { Message, Block, ToolDef, addUsage, renderTranscript } from '../src/api/types';

describe('API Types', () => {
  it('should create a message', () => {
    const message: Message = {
      role: 'user',
      content: [{ type: 'text', text: 'Hello' }],
    };

    expect(message.role).toBe('user');
    expect(message.content).toHaveLength(1);
    expect(message.content[0].type).toBe('text');
    expect(message.content[0].text).toBe('Hello');
  });

  it('should add usage correctly', () => {
    const usage1 = { inputTokens: 100, outputTokens: 50 };
    const usage2 = { inputTokens: 200, outputTokens: 100 };

    const total = addUsage(usage1, usage2);

    expect(total.inputTokens).toBe(300);
    expect(total.outputTokens).toBe(150);
  });

  it('should render transcript', () => {
    const messages: Message[] = [
      {
        role: 'user',
        content: [{ type: 'text', text: 'Hello' }],
      },
      {
        role: 'assistant',
        content: [{ type: 'text', text: 'Hi there!' }],
      },
    ];

    const transcript = renderTranscript(messages);

    expect(transcript).toContain('user: Hello');
    expect(transcript).toContain('assistant: Hi there!');
  });
});

describe('ToolDef', () => {
  it('should create a tool definition', () => {
    const toolDef: ToolDef = {
      name: 'test_tool',
      description: 'A test tool',
      inputSchema: {
        param: {
          type: 'string',
          description: 'A parameter',
        },
      },
      required: ['param'],
    };

    expect(toolDef.name).toBe('test_tool');
    expect(toolDef.description).toBe('A test tool');
    expect(toolDef.required).toContain('param');
  });
});

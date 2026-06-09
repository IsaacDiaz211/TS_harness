/**
 * Test para el mock provider.
 */

import { describe, it, expect } from 'vitest';
import { MockProvider } from '../src/provider/mock';
import { Message, Response } from '../src/api/types';

describe('MockProvider', () => {
  it('should return configured responses', async () => {
    const provider = new MockProvider();
    
    const responses: Response[] = [
      {
        content: [{ type: 'text', text: 'First response' }],
        stopReason: 'end_turn',
        usage: { inputTokens: 10, outputTokens: 5 },
      },
      {
        content: [{ type: 'text', text: 'Second response' }],
        stopReason: 'end_turn',
        usage: { inputTokens: 15, outputTokens: 8 },
      },
    ];

    provider.setResponses(responses);

    const messages: Message[] = [
      { role: 'user', content: [{ type: 'text', text: 'Hello' }] },
    ];

    const response1 = await provider.send(messages, []);
    expect(response1.content[0].text).toBe('First response');

    const response2 = await provider.send(messages, []);
    expect(response2.content[0].text).toBe('Second response');
  });

  it('should track usage', async () => {
    const provider = new MockProvider();
    
    const responses: Response[] = [
      {
        content: [{ type: 'text', text: 'Response' }],
        stopReason: 'end_turn',
        usage: { inputTokens: 100, outputTokens: 50 },
      },
    ];

    provider.setResponses(responses);

    const messages: Message[] = [
      { role: 'user', content: [{ type: 'text', text: 'Hello' }] },
    ];

    await provider.send(messages, []);

    const usage = provider.totalUsage();
    expect(usage.inputTokens).toBe(100);
    expect(usage.outputTokens).toBe(50);
  });

  it('should return default response when no responses configured', async () => {
    const provider = new MockProvider();

    const messages: Message[] = [
      { role: 'user', content: [{ type: 'text', text: 'Hello' }] },
    ];

    const response = await provider.send(messages, []);
    expect(response.content[0].text).toBe('Mock response');
  });
});

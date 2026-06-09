/**
 * Test para el tool registry.
 */

import { describe, it, expect } from 'vitest';
import { ToolRegistry, Tool, ToolResult } from '../src/tool/registry';
import { ToolDef } from '../src/api/types';

// Mock tool para testing
class MockTool implements Tool {
  private name: string;
  private result: ToolResult;

  constructor(name: string, result: ToolResult) {
    this.name = name;
    this.result = result;
  }

  definition(): ToolDef {
    return {
      name: this.name,
      description: `Mock tool: ${this.name}`,
      inputSchema: {},
    };
  }

  async execute(_input: string): Promise<ToolResult> {
    return this.result;
  }
}

describe('ToolRegistry', () => {
  it('should register and execute tools', async () => {
    const registry = new ToolRegistry();
    
    const tool = new MockTool('test_tool', {
      result: 'Success',
      isError: false,
    });

    registry.register(tool);

    const result = await registry.execute('test_tool', '{}');
    expect(result.result).toBe('Success');
    expect(result.isError).toBe(false);
  });

  it('should return error for unknown tool', async () => {
    const registry = new ToolRegistry();

    const result = await registry.execute('unknown_tool', '{}');
    expect(result.isError).toBe(true);
    expect(result.result).toContain('Herramienta desconocida');
  });

  it('should list registered tools', () => {
    const registry = new ToolRegistry();
    
    registry.register(new MockTool('tool1', { result: '', isError: false }));
    registry.register(new MockTool('tool2', { result: '', isError: false }));

    const tools = registry.list();
    expect(tools).toContain('tool1');
    expect(tools).toContain('tool2');
    expect(tools).toHaveLength(2);
  });

  it('should get tool definitions', () => {
    const registry = new ToolRegistry();
    
    registry.register(new MockTool('tool1', { result: '', isError: false }));
    registry.register(new MockTool('tool2', { result: '', isError: false }));

    const definitions = registry.definitions();
    expect(definitions).toHaveLength(2);
    expect(definitions[0].name).toBe('tool1');
    expect(definitions[1].name).toBe('tool2');
  });

  it('should create subset of tools', () => {
    const registry = new ToolRegistry();
    
    registry.register(new MockTool('tool1', { result: '', isError: false }));
    registry.register(new MockTool('tool2', { result: '', isError: false }));
    registry.register(new MockTool('tool3', { result: '', isError: false }));

    const subset = registry.subset('tool1', 'tool3');
    
    expect(subset.list()).toContain('tool1');
    expect(subset.list()).toContain('tool3');
    expect(subset.list()).not.toContain('tool2');
  });
});

/**
 * Herramienta delegate para delegar tareas a subagentes.
 * Vive en src/ para evitar ciclos de importación entre tool/ y subagent/.
 */

import { Tool, ToolResult } from './tool/registry';
import { ToolDef } from './api/types';
import { Subagent, tracker } from './subagent/registry';

export class DelegateTool implements Tool {
  private subagent: Subagent;

  constructor(subagent: Subagent) {
    this.subagent = subagent;
  }

  definition(): ToolDef {
    return {
      name: `delegate_${this.subagent.name()}`,
      description: this.subagent.description(),
      inputSchema: {
        task: {
          type: 'string',
          description: 'Descripción detallada de la tarea a delegar',
        },
      },
      required: ['task'],
    };
  }

  async execute(input: string): Promise<ToolResult> {
    try {
      const { task } = JSON.parse(input);
      
      if (!task || typeof task !== 'string') {
        return {
          result: 'Error: Se requiere una descripción de tarea válida',
          isError: true,
        };
      }

      // Marcar subagente como activo
      tracker.begin(this.subagent.name(), task);

      try {
        // Ejecutar la tarea
        const result = await this.subagent.run(task);
        
        return {
          result,
          isError: false,
        };
      } finally {
        // Marcar subagente como inactivo
        tracker.end(this.subagent.name());
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        result: `Error delegando tarea: ${message}`,
        isError: true,
      };
    }
  }
}

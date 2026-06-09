/**
 * Interfaz para herramientas del agente.
 * Cada herramienta define su esquema y cómo ejecutarse.
 * Los errores devuelven { result, isError: true } para que el modelo pueda recuperarse.
 */

import { ToolDef } from '../api/types';

export interface ToolResult {
  result: string;
  isError: boolean;
}

export interface Tool {
  /**
   * Devuelve la definición de la herramienta para el modelo.
   */
  definition(): ToolDef;
  
  /**
   * Ejecuta la herramienta con la entrada dada.
   * @param input - JSON string con los parámetros
   * @returns Resultado de la ejecución
   */
  execute(input: string): Promise<ToolResult>;
}

/**
 * Registro de herramientas.
 * Las herramientas se registran automáticamente al importar sus módulos.
 */
export class ToolRegistry {
  private tools: Map<string, Tool> = new Map();

  /**
   * Registra una herramienta en el registro global.
   */
  register(tool: Tool): void {
    const def = tool.definition();
    this.tools.set(def.name, tool);
  }

  /**
   * Ejecuta una herramienta por nombre.
   */
  async execute(name: string, input: string): Promise<ToolResult> {
    const tool = this.tools.get(name);
    if (!tool) {
      return {
        result: `Herramienta desconocida: ${name}`,
        isError: true,
      };
    }

    try {
      return await tool.execute(input);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        result: `Error ejecutando ${name}: ${message}`,
        isError: true,
      };
    }
  }

  /**
   * Obtiene las definiciones de todas las herramientas registradas.
   */
  definitions(): ToolDef[] {
    return Array.from(this.tools.values()).map(tool => tool.definition());
  }

  /**
   * Obtiene una herramienta por nombre.
   */
  get(name: string): Tool | undefined {
    return this.tools.get(name);
  }

  /**
   * Obtiene un subconjunto de herramientas por nombres.
   */
  subset(...names: string[]): ToolRegistry {
    const subset = new ToolRegistry();
    for (const name of names) {
      const tool = this.tools.get(name);
      if (tool) {
        subset.register(tool);
      }
    }
    return subset;
  }

  /**
   * Lista los nombres de todas las herramientas registradas.
   */
  list(): string[] {
    return Array.from(this.tools.keys());
  }
}

/**
 * Registro global de herramientas.
 * Las herramientas se registran aquí automáticamente al importar sus módulos.
 */
export const Default = new ToolRegistry();

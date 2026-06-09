/**
 * Herramienta bash para ejecutar comandos shell.
 * Ejecuta comandos en el sistema y devuelve stdout/stderr.
 */

import { Tool, ToolResult } from './registry';
import { ToolDef } from '../api/types';
import { Default } from './registry';

export class BashTool implements Tool {
  definition(): ToolDef {
    return {
      name: 'bash',
      description: 'Ejecuta un comando shell y devuelve la salida. Útil para instalar dependencias, ejecutar scripts, y realizar operaciones del sistema.',
      inputSchema: {
        command: {
          type: 'string',
          description: 'El comando a ejecutar',
        },
      },
      required: ['command'],
    };
  }

  async execute(input: string): Promise<ToolResult> {
    try {
      const { command } = JSON.parse(input);
      
      if (!command || typeof command !== 'string') {
        return {
          result: 'Error: Se requiere un comando válido',
          isError: true,
        };
      }

      // Ejecutar el comando usando Bun
      const proc = Bun.spawn(['sh', '-c', command], {
        stdout: 'pipe',
        stderr: 'pipe',
      });

      // Leer stdout y stderr
      const stdout = await new Response(proc.stdout).text();
      const stderr = await new Response(proc.stderr).text();
      
      // Esperar a que termine
      const exitCode = await proc.exited;

      if (exitCode !== 0) {
        return {
          result: `Comando falló con código ${exitCode}\n${stderr}`,
          isError: true,
        };
      }

      return {
        result: stdout || '(comando ejecutado exitosamente, sin salida)',
        isError: false,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        result: `Error ejecutando comando: ${message}`,
        isError: true,
      };
    }
  }
}

// Auto-registro
Default.register(new BashTool());

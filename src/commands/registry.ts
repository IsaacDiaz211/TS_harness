/**
 * Registro de comandos slash.
 * Los comandos se registran aquí y se ejecutan cuando el usuario los escribe.
 */

export interface Command {
  name: string;
  description: string;
  run: (args: string) => Promise<string>;
}

export class CommandRegistry {
  private commands: Map<string, Command> = new Map();

  /**
   * Registra un comando.
   */
  register(command: Command): void {
    this.commands.set(command.name, command);
  }

  /**
   * Ejecuta un comando si existe.
   * @param input - Entrada del usuario (debe empezar con /)
   * @returns true si el comando fue ejecutado, false si no es un comando
   */
  async run(input: string): Promise<{ executed: boolean; output?: string }> {
    if (!input.startsWith('/')) {
      return { executed: false };
    }

    // Parsear nombre y argumentos
    const spaceIndex = input.indexOf(' ');
    const name = spaceIndex === -1 ? input : input.substring(0, spaceIndex);
    const args = spaceIndex === -1 ? '' : input.substring(spaceIndex + 1).trim();

    // Buscar comando
    const command = this.commands.get(name);
    if (!command) {
      return {
        executed: true,
        output: `Comando desconocido: ${name}. Escribe /help para ver los comandos disponibles.`,
      };
    }

    try {
      const output = await command.run(args);
      return { executed: true, output };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        executed: true,
        output: `Error ejecutando comando: ${message}`,
      };
    }
  }

  /**
   * Lista todos los comandos registrados.
   */
  list(): Command[] {
    return Array.from(this.commands.values());
  }
}

/**
 * Registro global de comandos.
 */
export const Default = new CommandRegistry();

/**
 * Interfaz para subagentes.
 * Los subagentes son agentes especializados que pueden delegarse para tareas específicas.
 */

export interface Subagent {
  /**
   * Nombre del subagente (ej: 'research').
   */
  name(): string;
  
  /**
   * Descripción de qué hace el subagente.
   */
  description(): string;
  
  /**
   * Ejecuta una tarea y devuelve el resultado.
   * @param task - Descripción de la tarea a realizar
   * @returns Resultado de la tarea
   */
  run(task: string): Promise<string>;
}

/**
 * Registro de subagentes.
 * Los subagentes se registran explícitamente en main.ts porque necesitan
 * un Provider en tiempo de construcción.
 */
export class SubagentRegistry {
  private subagents: Map<string, Subagent> = new Map();

  /**
   * Registra un subagente.
   */
  register(subagent: Subagent): void {
    this.subagents.set(subagent.name(), subagent);
  }

  /**
   * Obtiene un subagente por nombre.
   */
  get(name: string): Subagent | undefined {
    return this.subagents.get(name);
  }

  /**
   * Lista todos los subagentes registrados.
   */
  all(): Subagent[] {
    return Array.from(this.subagents.values());
  }

  /**
   * Lista los nombres de todos los subagentes.
   */
  list(): string[] {
    return Array.from(this.subagents.keys());
  }
}

/**
 * Registro global de subagentes.
 */
export const Default = new SubagentRegistry();

/**
 * Rastreador de subagentes activos.
 * Permite a la UI mostrar qué subagentes están ejecutándose.
 */
export class ActiveTracker {
  private active: Map<string, { task: string; startTime: number }> = new Map();

  /**
   * Marca un subagente como activo.
   */
  begin(name: string, task: string): void {
    this.active.set(name, { task, startTime: Date.now() });
  }

  /**
   * Marca un subagente como inactivo.
   */
  end(name: string): void {
    this.active.delete(name);
  }

  /**
   * Obtiene la lista de subagentes activos.
   */
  activeList(): Array<{ name: string; task: string; elapsed: number }> {
    const now = Date.now();
    return Array.from(this.active.entries()).map(([name, info]) => ({
      name,
      task: info.task,
      elapsed: now - info.startTime,
    }));
  }

  /**
   * Verifica si un subagente está activo.
   */
  isActive(name: string): boolean {
    return this.active.has(name);
  }
}

/**
 * Rastreador global de subagentes activos.
 */
export const tracker = new ActiveTracker();

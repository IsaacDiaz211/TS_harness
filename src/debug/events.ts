/**
 * Sistema de eventos de debug.
 * Almacena eventos internos del harness para inspección.
 */

export interface DebugEvent {
  type: string;
  timestamp: number;
  data: Record<string, unknown>;
}

export class DebugEventStore {
  private events: DebugEvent[] = [];
  private maxEvents: number;
  private enabled: boolean = false;

  constructor(maxEvents: number = 1000) {
    this.maxEvents = maxEvents;
  }

  /**
   * Habilita o deshabilita la grabación de eventos.
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  /**
   * Verifica si la grabación está habilitada.
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Registra un evento.
   */
  record(type: string, data: Record<string, unknown> = {}): void {
    if (!this.enabled) return;

    const event: DebugEvent = {
      type,
      timestamp: Date.now(),
      data,
    };

    this.events.push(event);

    // Mantener solo los últimos maxEvents
    if (this.events.length > this.maxEvents) {
      this.events = this.events.slice(-this.maxEvents);
    }
  }

  /**
   * Obtiene todos los eventos.
   */
  all(): DebugEvent[] {
    return [...this.events];
  }

  /**
   * Obtiene eventos de un tipo específico.
   */
  byType(type: string): DebugEvent[] {
    return this.events.filter(event => event.type === type);
  }

  /**
   * Limpia todos los eventos.
   */
  clear(): void {
    this.events = [];
  }

  /**
   * Obtiene los últimos N eventos.
   */
  last(n: number): DebugEvent[] {
    return this.events.slice(-n);
  }
}

/**
 * Instancia global del store de debug.
 */
export const debugStore = new DebugEventStore();

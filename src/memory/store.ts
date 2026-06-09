/**
 * Interfaz para el sistema de memoria persistente.
 * Permite al agente recordar información entre sesiones.
 */

export interface MemoryEntry {
  kind: 'session_summary' | 'note' | 'preference';
  content: string;
  tags: string[];
  timestamp?: number;
}

export interface Store {
  /**
   * Guarda una entrada en la memoria.
   */
  save(entry: MemoryEntry): Promise<void>;
  
  /**
   * Busca entradas por consulta.
   * @param query - Texto a buscar
   * @param limit - Número máximo de resultados
   * @returns Entradas que coinciden con la consulta
   */
  recall(query: string, limit?: number): Promise<MemoryEntry[]>;
  
  /**
   * Obtiene un preámbulo con resúmenes de sesiones recientes.
   * Se inyecta en el prompt del sistema al inicio de cada sesión.
   */
  preamble(): Promise<string>;
  
  /**
   * Cierra el store y limpia recursos.
   */
  close(): Promise<void>;
}

/**
 * Implementación de Store que no hace nada.
 * Útil cuando no se quiere persistencia.
 */
export class NoMemory implements Store {
  async save(_entry: MemoryEntry): Promise<void> {
    // No-op
  }

  async recall(_query: string, _limit?: number): Promise<MemoryEntry[]> {
    return [];
  }

  async preamble(): Promise<string> {
    return '';
  }

  async close(): Promise<void> {
    // No-op
  }
}

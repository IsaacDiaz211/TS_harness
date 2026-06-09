/**
 * Implementación del sistema de memoria basada en archivos.
 * Guarda sesiones en archivos markdown y mantiene un índice JSON.
 */

import { join } from 'path';
import { MemoryEntry, Store } from './store';

interface SessionIndex {
  sessions: Array<{
    file: string;
    timestamp: number;
    summary: string;
    tags: string[];
  }>;
}

export class SessionFiles implements Store {
  private basePath: string;
  private drafts: MemoryEntry[] = [];
  private index: SessionIndex = { sessions: [] };
  private initialized = false;

  constructor(basePath: string = '.harness') {
    this.basePath = basePath;
  }

  /**
   * Inicializa el sistema de memoria.
   * Crea el directorio y carga el índice si existe.
   */
  async init(): Promise<void> {
    if (this.initialized) return;

    // Crear directorio si no existe
    const dir = Bun.file(join(this.basePath, 'sessions'));
    const exists = await dir.exists();
    
    if (!exists) {
      await Bun.write(join(this.basePath, '.keep'), '');
    }

    // Cargar índice si existe
    const indexFile = Bun.file(join(this.basePath, 'index.json'));
    const indexExists = await indexFile.exists();
    
    if (indexExists) {
      try {
        const content = await indexFile.text();
        this.index = JSON.parse(content);
      } catch {
        // Si el índice está corrupto, empezar vacío
        this.index = { sessions: [] };
      }
    }

    this.initialized = true;
  }

  async save(entry: MemoryEntry): Promise<void> {
    await this.init();
    
    // Agregar timestamp si no tiene
    const entryWithTimestamp: MemoryEntry = {
      ...entry,
      timestamp: entry.timestamp ?? Date.now(),
    };
    
    this.drafts.push(entryWithTimestamp);
  }

  async recall(query: string, limit: number = 5): Promise<MemoryEntry[]> {
    await this.init();
    
    const results: MemoryEntry[] = [];
    const queryLower = query.toLowerCase();
    
    // Buscar en drafts (sesión actual)
    for (const entry of this.drafts) {
      if (results.length >= limit) break;
      
      const contentMatch = entry.content.toLowerCase().includes(queryLower);
      const tagMatch = entry.tags.some(tag => tag.toLowerCase().includes(queryLower));
      
      if (contentMatch || tagMatch) {
        results.push(entry);
      }
    }
    
    // Buscar en sesiones anteriores
    for (const session of this.index.sessions) {
      if (results.length >= limit) break;
      
      const summaryMatch = session.summary.toLowerCase().includes(queryLower);
      const tagMatch = session.tags.some(tag => tag.toLowerCase().includes(queryLower));
      
      if (summaryMatch || tagMatch) {
        results.push({
          kind: 'session_summary',
          content: session.summary,
          tags: session.tags,
          timestamp: session.timestamp,
        });
      }
    }
    
    return results;
  }

  async preamble(): Promise<string> {
    await this.init();
    
    // Tomar las últimas 5 sesiones
    const recentSessions = this.index.sessions
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 5);
    
    if (recentSessions.length === 0) {
      return '';
    }
    
    const parts = ['# Recent Sessions\n'];
    
    for (const session of recentSessions) {
      const date = new Date(session.timestamp).toLocaleDateString();
      const tags = session.tags.length > 0 ? ` [${session.tags.join(', ')}]` : '';
      parts.push(`- ${date}: ${session.summary}${tags}`);
    }
    
    return parts.join('\n');
  }

  async close(): Promise<void> {
    await this.init();
    
    // Si no hay drafts, no hacer nada
    if (this.drafts.length === 0) return;
    
    // Crear nombre de archivo con timestamp
    const now = new Date();
    const dateStr = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const fileName = `${dateStr}.md`;
    const filePath = join(this.basePath, 'sessions', fileName);
    
    // Crear contenido markdown
    const content = this.buildSessionMarkdown();
    
    // Guardar archivo
    await Bun.write(filePath, content);
    
    // Actualizar índice
    this.index.sessions.push({
      file: fileName,
      timestamp: now.getTime(),
      summary: this.extractSummary(),
      tags: this.extractTags(),
    });
    
    // Guardar índice
    await Bun.write(join(this.basePath, 'index.json'), JSON.stringify(this.index, null, 2));
    
    // Limpiar drafts
    this.drafts = [];
  }

  /**
   * Construye el contenido markdown de la sesión.
   */
  private buildSessionMarkdown(): string {
    const parts: string[] = [
      '# Session Summary\n',
      `Date: ${new Date().toISOString()}\n`,
      '## Entries\n',
    ];
    
    for (const entry of this.drafts) {
      parts.push(`### ${entry.kind}\n`);
      parts.push(entry.content);
      
      if (entry.tags.length > 0) {
        parts.push(`\nTags: ${entry.tags.join(', ')}`);
      }
      
      parts.push('\n');
    }
    
    return parts.join('\n');
  }

  /**
   * Extrae un resumen de la sesión.
   */
  private extractSummary(): string {
    // Buscar el primer session_summary o note
    const summaryEntry = this.drafts.find(
      entry => entry.kind === 'session_summary' || entry.kind === 'note'
    );
    
    if (summaryEntry) {
      // Tomar las primeras 100 caracteres
      return summaryEntry.content.substring(0, 100) + 
        (summaryEntry.content.length > 100 ? '...' : '');
    }
    
    return 'Session with ' + this.drafts.length + ' entries';
  }

  /**
   * Extrae todas las tags de la sesión.
   */
  private extractTags(): string[] {
    const tags = new Set<string>();
    
    for (const entry of this.drafts) {
      for (const tag of entry.tags) {
        tags.add(tag);
      }
    }
    
    return Array.from(tags);
  }
}

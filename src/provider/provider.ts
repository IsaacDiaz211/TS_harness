/**
 * Interfaz del proveedor LLM.
 * El harness solo habla con proveedores a través de esta interfaz.
 * Cambiar implementaciones para cambiar modelos o SDKs.
 */

import { Message, Response, ToolDef, Usage } from '../api/types';

export interface Provider {
  /**
   * Envía mensajes al LLM y devuelve la respuesta.
   * @param messages - Historial de conversación
   * @param tools - Definiciones de herramientas disponibles
   * @returns Respuesta del modelo con contenido y metadatos
   */
  send(messages: Message[], tools: ToolDef[]): Promise<Response>;
  
  /**
   * Obtiene el nombre del modelo actual.
   */
  model(): string;
  
  /**
   * Cambia el modelo activo.
   * @param name - Nombre del modelo (ej: 'gpt-4o', 'gpt-4o-mini')
   */
  setModel(name: string): void;
  
  /**
   * Obtiene el uso total de tokens de la sesión.
   */
  totalUsage(): Usage;
  
  /**
   * Estima el costo en USD basado en el uso actual.
   */
  estimatedCostUSD(): number;
}

/**
 * Comando /debug - Controla el panel de debug.
 * Actualmente muestra un mensaje de "Próximamente".
 */

import { Default } from './registry';

Default.register({
  name: '/debug',
  description: 'Controla el panel de debug (Próximamente)',
  run: async (_args: string) => {
    return 'El panel de debug estará disponible en una versión futura.\n\nEl panel de debug mostrará eventos internos del harness como llamadas al proveedor, ejecución de herramientas, y decisiones de compactación.';
  },
});

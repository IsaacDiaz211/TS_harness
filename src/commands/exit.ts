/**
 * Comando /exit - Sale del harness.
 */

import { Default } from './registry';

Default.register({
  name: '/exit',
  description: 'Sale del harness',
  run: async (_args: string) => {
    process.exit(0);
  },
});

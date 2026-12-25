import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages project site for toanle88/Aquarium (issue #9 deploy
  // decision; see docs/specs/concept-decisions.md). Dev/preview serve
  // under this base too, so asset URLs always match production.
  base: '/Aquarium/',
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
    },
  },
});

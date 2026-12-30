import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';

// Harnais DOM de l'île de révision (diagnostic du 2026-12-30, retour du
// mainteneur sur #35) : monte ReviserApp dans jsdom + fake-indexeddb pour
// vérifier les symptômes réels — bloc de filtres absent sur /reviser/ nu,
// panneaux dépliés à l'arrivée, bouton de lancement supposé inerte.
export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'jsdom',
    include: ['tests-dom/**/*.test.js'],
  },
});
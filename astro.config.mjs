// Configuration Astro du site Aïkido Agro.
// Déploiement visé : GitHub Pages, https://ddorch.github.io/aikidoagro/ (carte #1).
import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://ddorch.github.io',
  base: '/aikidoagro/',
  trailingSlash: 'always',
  integrations: [vue()],
  vite: {
    plugins: [tailwindcss()],
  },
});
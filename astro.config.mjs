// Configuration Astro du site Aïkido Agro.
// Déploiement visé : GitHub Pages, https://ddorch.github.io/aikidoagro/ (carte #1).
import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://ddorch.github.io',
  base: '/aikidoagro/',
  trailingSlash: 'always',
  // Astro 7 applique par défaut les règles de blanc « jsx » (comme React) qui
  // suppriment les espaces significatifs entre éléments en ligne (« texte :\n<a> »
  // devenait « texte :<a> »). On revient à la compression « HTML-aware » (v6)
  // qui préserve un espace quand le rendu HTML en a besoin.
  compressHTML: true,
  integrations: [vue()],
  vite: {
    plugins: [tailwindcss()],
  },
});
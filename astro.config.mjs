// Configuration Astro du site Aïkido Agro.
// Deux cibles de déploiement (carte #82) :
//   - GitHub Pages (pré-version, noindex) : défauts ci-dessous,
//     https://ddorch.github.io/aikidoagro/ ;
//   - free.fr (production) : le daemon freebox (`deploy/freebox/`) passe
//     SITE_URL et SITE_BASE via l'environnement —
//     https://aikidoagro.pages-perso.free.fr/, servi à la racine.
import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://ddorch.github.io',
  base: process.env.SITE_BASE ?? '/aikidoagro/',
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
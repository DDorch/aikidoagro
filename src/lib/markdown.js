// Rendu Markdown des descriptions du référentiel (contenu de confiance :
// produit par notre propre script de migration, pas d'entrée externe).
import { marked } from 'marked';

marked.setOptions({ gfm: true });

export function markdownVersHtml(texte) {
  if (!texte) return '';
  return marked.parse(texte, { async: false });
}
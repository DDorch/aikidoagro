// Rendu Markdown des descriptions du référentiel (contenu de confiance :
// produit par notre propre script de migration, pas d'entrée externe).
import { marked } from 'marked';

marked.setOptions({ gfm: true });

export function markdownVersHtml(texte) {
  if (!texte) return '';
  return marked.parse(texte, { async: false });
}

// Texte brut d'une description Markdown, pour les meta description : les liens
// sont réduits à leur texte, les sauts de ligne aplatis. Seules les syntaxes
// présentes dans le corpus (liens, sauts de ligne) sont traitées ; le rendu
// visible passe par markdownVersHtml, qui gère l'ensemble du Markdown.
export function markdownVersTexte(texte) {
  if (!texte) return '';
  return texte
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
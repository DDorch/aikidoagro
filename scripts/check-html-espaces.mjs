#!/usr/bin/env node
// Boucle de retour : espaces manquants autour des liens/éléments en ligne dans
// le HTML buildé. Rouge si, entre deux éléments en ligne ou texte :
//   - « : » collé à une balise en ligne (deux-points sans espace) ;
//   - une balise en ligne de fermeture collée à un mot/ponctuation suivante.
// Usage : node check-espaces-liens.mjs <dossier> [extensions]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const racine = process.argv[2] ?? 'dist';
const exts = (process.argv[3] ?? 'html').split('|');
const INLINE = '(?:a|strong|em|code|span|sup|sub|b|i|mark|abbr)';
const motifs = [
  { nom: 'deux-points+élément en ligne', re: new RegExp(`:(<${INLINE}\\b)`, 'g') },
  { nom: 'élément en ligne+mot/ponctuation', re: new RegExp(`</${INLINE}>[a-zA-ZÀ-ÿ0-9(«—–]`, 'g') },
  { nom: 'élément en ligne+élément en ligne', re: new RegExp(`</${INLINE}><${INLINE}\\b`, 'g') },
];

const fichiers = [];
function parcours(dir) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    const st = statSync(p);
    if (st.isDirectory()) parcours(p);
    else if (exts.some((x) => e.endsWith('.' + x))) fichiers.push(p);
  }
}
parcours(racine);

let total = 0;
for (const f of fichiers) {
  const texte = readFileSync(f, 'utf8');
  for (const m of motifs) {
    let match;
    m.re.lastIndex = 0;
    while ((match = m.re.exec(texte)) !== null) {
      const debut = Math.max(0, match.index - 35);
      console.log(`${f} [${m.nom}] …${texte.slice(debut, match.index + 45).replace(/\n/g, '⏎').trim()}…`);
      total++;
    }
  }
}
console.log(total === 0 ? 'OK : aucun espace manquant détecté' : `ROUGE : ${total} occurrence(s)`);
process.exit(total === 0 ? 0 : 1);
#!/usr/bin/env node
// Boucle de retour : espacement des liens/éléments en ligne dans le HTML buildé.
// Rouge si, entre deux éléments en ligne ou texte :
//   - « : » collé à une balise en ligne (deux-points sans espace) ;
//   - une balise en ligne de fermeture collée à un mot/ponctuation suivante ;
//   - deux éléments en ligne collés ;
//   - un blanc en début ou en fin d'ancre suivi/précédé de texte : les espaces
//     de mise en forme à l'intérieur d'un <a> deviennent un espace cliquable
//     (bug de la playlist YouTube, carte #68 — passé deux fois par-dessus bord).
// Usage : node check-html-espaces.mjs <dossier> [extensions]
//
// Seam pure : detecterEspaces(texte) est testée dans
// tests/check-html-espaces.test.mjs ; le CLI ci-dessous ne fait que parcourir
// le dossier et formater la sortie, et ne tourne que lancé directement.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const INLINE = '(?:a|strong|em|code|span|sup|sub|b|i|mark|abbr)';

export function detecterEspaces(texte) {
  const motifs = [
    { nom: 'deux-points+élément en ligne', re: new RegExp(`:(<${INLINE}\\b)`, 'g') },
    { nom: 'élément en ligne+mot/ponctuation', re: new RegExp(`</${INLINE}>[a-zA-ZÀ-ÿ0-9(«—–]`, 'g') },
    { nom: 'élément en ligne+élément en ligne', re: new RegExp(`</${INLINE}><${INLINE}\\b`, 'g') },
    // Espace cliquable parasite : un blanc en début/fin d'ancre contigu à un
    // texte extérieur (le bug « Playlist YouTube… (lien simple) », carte #68 —
    // l'espace avant la parenthèse était à l'intérieur du lien). Un blanc en
    // début/fin d'ancre sans texte adjacent (lien de navigation dans une liste,
    // ancre d'icône) est sans artefact : non signalé.
    // — début : texte, puis éventuels blancs, puis <a>…blanc…texte. Le regard
    //   arrière [^\s>] exclut la fermeture d'une balise précédent l'ancre.
    //   Arbitrage accepté (revue de la branche) : un blanc dont le voisin le
    //   plus proche est une balise fermante (texte</strong><a>…) échappe au
    //   regard — cas rare, sans artefact quand le voisin est un bloc ; élargir
    //   le regard réintroduirait les faux positifs des ancres de navigation.
    // — fin : texte, blancs, </a> (fermeture entière), puis (blancs puis) un
    //   caractère non-blanc ni « < » : la ponctuation ou le texte qui suit
    //   colle à l'espace du lien. Sans le « > » consommé, la classe attraperait
    //   la fermeture elle-même et signalerait chaque ancre.
    { nom: 'ancre+texte (blanc en début)', re: /(?<=[^\s>])\s*<a\b[^>]*>\s+[^\s<]/g },
    { nom: 'ancre (blanc en fin)', re: /[^<>\s]\s+<\/a>\s*[^\s<]/g },
  ];
  const trouvailles = [];
  for (const m of motifs) {
    let match;
    m.re.lastIndex = 0;
    while ((match = m.re.exec(texte)) !== null) {
      trouvailles.push({ nom: m.nom, index: match.index });
    }
  }
  return trouvailles;
}

const execute = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (execute) {
  const racine = process.argv[2] ?? 'dist';
  const exts = (process.argv[3] ?? 'html').split('|');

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
    for (const t of detecterEspaces(texte)) {
      const debut = Math.max(0, t.index - 35);
      console.log(`${f} [${t.nom}] …${texte.slice(debut, t.index + 45).replace(/\n/g, '⏎').trim()}…`);
      total++;
    }
  }
  console.log(total === 0 ? 'OK : aucun problème d\'espacement détecté' : `ROUGE : ${total} occurrence(s)`);
  process.exit(total === 0 ? 0 : 1);
}

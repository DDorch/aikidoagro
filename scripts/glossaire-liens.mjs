#!/usr/bin/env node
// Liens croisés du glossaire public — script reproductible (étape 7 de la
// spec docs/glossaire/specification-page-glossaire.md).
//
// Portage Node du script Python de recherche `correspondances-glossaire-match.py`
// (branche research/glossaire-liens, commit 873c039) : il calcule les LIENS
// DURS par correspondance exacte terme ↔ entité du référentiel, puis fusionne
// au build ces liens automatiques avec `data/glossaire-liens-manuels.json`
// (« voir aussi » validés humainement par le mainteneur). La logique pure vit
// dans src/lib/glossaire-liens.js ; ce CLI la pilote sur les données du dépôt
// et en rend compte.
//
// Règles dures (spec « Liens croisés ») :
//   - cibles uniquement /techniques/<slug>/, /attaques/<slug>/,
//     /situations/<slug>/ — JAMAIS /progressions/ ;
//   - aucun lien terme → mouvement primaire ;
//   - le script ÉCHOUE (exit 1) sur un lien cassé (cible inexistante),
//     interdit ou malformé — il est câblé à `npm run build` et rejouable à
//     chaque changement du référentiel :
//       node scripts/glossaire-liens.mjs
//
// Le script ne réécrit aucun fichier : la page /glossaire/ refait la même
// fusion au build d'Astro à partir des mêmes sources (data/glossaire.json,
// data/referentiel.json, data/glossaire-liens-manuels.json).

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { fusionnerLiens } from '../src/lib/glossaire-liens.js';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const lireJson = (chemin) => JSON.parse(readFileSync(join(racine, chemin), 'utf8'));

const glossaire = lireJson('data/glossaire.json');
const referentiel = lireJson('data/referentiel.json');
const manuels = lireJson('data/glossaire-liens-manuels.json');

let fusion;
try {
  fusion = fusionnerLiens({
    termes: glossaire.termes,
    referentiel,
    liensManuels: manuels.liens ?? [],
  });
} catch (erreur) {
  console.error(erreur.message);
  console.error('\nÉchec : liens du glossaire invalides — corriger data/glossaire-liens-manuels.json ou le référentiel.');
  process.exit(1);
}

const { liens } = fusion;
const totaux = { dur: 0, 'voir-aussi': 0 };
for (const liste of Object.values(liens)) {
  for (const l of liste) totaux[l.type] += 1;
}
const termesAvec = Object.keys(liens).length;

console.log('Liens croisés du glossaire (build) :');
console.log(`  termes du glossaire        : ${glossaire.termes.length}`);
console.log(`  termes avec au moins un lien : ${termesAvec}`);
console.log(`  liens durs (correspondances exactes) : ${totaux.dur}`);
console.log(`  liens « voir aussi » (manuels validés) : ${totaux['voir-aussi']}`);
console.log(`  termes sans lien : ${glossaire.termes.length - termesAvec}`);
if (totaux.dur > 0) {
  console.log('\nDétail des liens durs :');
  const parTerme = Object.entries(liens).sort(([a], [b]) => a.localeCompare(b, 'fr'));
  for (const [termeId, liste] of parTerme) {
    const durs = liste.filter((l) => l.type === 'dur');
    if (durs.length === 0) continue;
    const cibles = durs.map((l) => `${l.url} (${l.via})`).join(', ');
    console.log(`  ${termeId} → ${cibles}`);
  }
}
console.log('\nOK : aucun lien cassé, aucune cible /progressions/ ni mouvement.');
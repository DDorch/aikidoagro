#!/usr/bin/env node
/**
 * Validation de data/referentiel.json :
 *   1. JSON Schema (docs/schema/referentiel.schema.json, draft 2020-12) ;
 *   2. contrôles d'intégrité référentielle (cibles, unicité des IDs, des slugs,
 *      des legacyIds par type, cohérence des vidéos) ;
 *   3. critères d'acceptation de la spécification de migration.
 *
 * Le script échoue (code 1) au premier écart. Il ne dépend pas du build du site.
 */

import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FICHIER = resolve(RACINE, 'data/referentiel.json');
const SCHEMA = resolve(RACINE, 'docs/schema/referentiel.schema.json');
const ID_GENERIQUE = 'Kg0qELpCIGA';

const erreurs = [];
const verifier = (condition, message) => {
  if (!condition) erreurs.push(message);
};

if (!existsSync(FICHIER)) {
  console.error('data/referentiel.json absent — lancer `npm run migrate` d\'abord.');
  process.exit(1);
}
const donnees = JSON.parse(readFileSync(FICHIER, 'utf8'));

// --- 1. JSON Schema ---------------------------------------------------------

const ajv = new Ajv2020({ allErrors: true });
addFormats(ajv);
const valider = ajv.compile(JSON.parse(readFileSync(SCHEMA, 'utf8')));
if (!valider(donnees)) {
  for (const e of valider.errors) {
    erreurs.push('Schéma : ' + (e.instancePath || '(racine)') + ' ' + e.message);
  }
}

// --- 2. Intégrité référentielle ---------------------------------------------

const familles = ['techniques', 'attaques', 'situations', 'progressions', 'sources'];
const parId = new Map();
for (const cle of familles) {
  const vue = new Set();
  const legacy = new Set();
  for (const e of donnees[cle] ?? []) {
    verifier(!vue.has(e.id), cle + ' : id dupliqué ' + e.id);
    vue.add(e.id);
    for (const lid of e.legacyIds ?? []) {
      verifier(!legacy.has(lid), cle + ' : legacyId dupliqué ' + lid + ' (' + e.id + ')');
      legacy.add(lid);
    }
    parId.set(e.id, { famille: cle, entite: e });
  }
}

const slugsMouvements = new Set();
const idsMouvements = new Set();
const legacyVus = new Map(); // legacyId → id mouvement
for (const m of donnees.mouvements ?? []) {
  verifier(!idsMouvements.has(m.id), 'mouvements : id dupliqué ' + m.id);
  idsMouvements.add(m.id);
  verifier(!slugsMouvements.has(m.slug), 'mouvements : slug dupliqué ' + m.slug);
  slugsMouvements.add(m.slug);
  for (const lid of m.legacyIds ?? []) {
    verifier(!legacyVus.has(lid), 'legacyId ' + lid + ' partagé par ' + legacyVus.get(lid) + ' et ' + m.id);
    legacyVus.set(lid, m.id);
  }
  for (const [champ, famille] of [['situationId', 'situations'], ['attaqueId', 'attaques'], ['techniqueId', 'techniques']]) {
    if (m[champ] !== undefined) {
      verifier(parId.get(m[champ])?.famille === famille, 'mouvement ' + m.id + ' : ' + champ + ' non résolu (' + m[champ] + ')');
    }
  }
  for (const p of m.progressions ?? []) {
    verifier(parId.get(p)?.famille === 'progressions', 'mouvement ' + m.id + ' : progression non résolue (' + p + ')');
  }
  for (const s of m.sources ?? []) {
    verifier(parId.get(s)?.famille === 'sources', 'mouvement ' + m.id + ' : source non résolue (' + s + ')');
  }
  // Vidéos : URL YouTube normalisée, generique booléen, variantes connues.
  for (const v of m.videos ?? []) {
    verifier(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}(?:&t=\d+)?$/.test(v.url), 'mouvement ' + m.id + ' : URL vidéo non normalisée (' + v.url + ')');
    verifier(typeof v.generique === 'boolean', 'mouvement ' + m.id + ' : generique manquant (' + v.url + ')');
    for (const variante of v.variantes ?? []) {
      verifier(variante === 'omote' || variante === 'ura', 'mouvement ' + m.id + ' : variante inconnue (' + variante + ')');
    }
    const id = v.url.match(/[?&]v=([\w-]{11})/)[1];
    verifier((id === ID_GENERIQUE) === Boolean(v.generique), 'mouvement ' + m.id + ' : generique incohérent avec l\'identifiant (' + v.url + ')');
  }
}

// Jo dori : présente, sans mouvement.
const joDori = parId.get('jo-dori');
verifier(Boolean(joDori), 'situations : Jo dori absente');
if (joDori) {
  const utilisee = (donnees.mouvements ?? []).some((m) => m.situationId === 'jo-dori');
  verifier(!utilisee, 'situations : Jo dori est utilisée alors qu\'aucun mouvement ne doit la porter');
}

// Une seule fusion : le groupe 154/180/203 porte trois legacyIds.
const fusionnees = (donnees.mouvements ?? []).filter((m) => (m.legacyIds ?? []).length > 1);
verifier(fusionnees.length === 1, 'attendu une seule fusion, trouvé ' + fusionnees.length);
if (fusionnees.length === 1) {
  const f = fusionnees[0];
  verifier(f.id === '154', 'la fusion doit porter l\'ID 154, trouvé ' + f.id);
  verifier(JSON.stringify([...f.legacyIds].sort()) === JSON.stringify(['154', '180', '203']), 'legacyIds de la fusion incorrects : ' + f.legacyIds.join(','));
}

// Correction 201 : Nikyo, pas Ikkyo.
const m201 = (donnees.mouvements ?? []).find((m) => m.id === '201');
verifier(m201?.techniqueId === 'nikyo', 'mouvement 201 : technique attendue nikyo, trouvé ' + m201?.techniqueId);

// 190 reconstruit depuis son titre : situation + attaque, sans technique, jyuwaza.
const m190 = (donnees.mouvements ?? []).find((m) => m.id === '190');
verifier(m190?.nature === 'jyuwaza', 'mouvement 190 : nature attendue jyuwaza');
verifier(Boolean(m190?.situationId) && Boolean(m190?.attaqueId) && !m190?.techniqueId, 'mouvement 190 : situation/attaque reconstruites attendues, sans technique');

// 190, 193, 197 : jyuwaza sans technique.
for (const id of ['190', '193', '197']) {
  const m = (donnees.mouvements ?? []).find((x) => x.id === id);
  verifier(m?.nature === 'jyuwaza' && !m?.techniqueId, 'mouvement ' + id + ' : jyuwaza sans technique attendu');
}

// 145 : exercice.
const m145 = (donnees.mouvements ?? []).find((m) => m.id === '145');
verifier(m145?.nature === 'exercice', 'mouvement 145 (Shikko) : nature attendue exercice');

// --- 3. Critères d'acceptation (comptages) -----------------------------------

const compte = (fn) => (donnees.mouvements ?? []).filter(fn).length;
verifier(donnees.techniques.length === 21, 'techniques : attendu 21, trouvé ' + donnees.techniques.length);
verifier(donnees.attaques.length === 17, 'attaques : attendu 17, trouvé ' + donnees.attaques.length);
verifier(donnees.situations.length === 6, 'situations : attendu 6, trouvé ' + donnees.situations.length);
verifier(donnees.progressions.length === 15, 'progressions : attendu 15, trouvé ' + donnees.progressions.length);
verifier(donnees.sources.length === 9, 'sources : attendu 9, trouvé ' + donnees.sources.length);
verifier(donnees.mouvements.length === 157, 'mouvements : attendu 157, trouvé ' + donnees.mouvements.length);

const enregistrements = donnees.mouvements.reduce((n, m) => n + m.videos.length, 0);
const urls = new Set();
const ids = new Set();
for (const m of donnees.mouvements) for (const v of m.videos) {
  urls.add(v.url);
  ids.add(v.url.match(/[?&]v=([\w-]{11})/)[1]);
}
verifier(enregistrements === 216, 'enregistrements vidéo : attendu 216, trouvé ' + enregistrements);
verifier(ids.size === 175, 'identifiants YouTube : attendu 175, trouvé ' + ids.size);
verifier(urls.size === 214, 'URL vidéo distinctes : attendu 214, trouvé ' + urls.size);
verifier(compte((m) => m.videos.length === 0) === 8, 'mouvements sans vidéo : attendu 8, trouvé ' + compte((m) => m.videos.length === 0));
verifier(compte((m) => m.videos.length > 0 && m.videos.every((v) => v.generique)) === 9, 'mouvements à vidéo générale seule : attendu 9, trouvé ' + compte((m) => m.videos.length > 0 && m.videos.every((v) => v.generique)));
verifier(compte((m) => m.description) === 73, 'descriptions de mouvements : attendu 73, trouvé ' + compte((m) => m.description));

// Descriptions de mots-clés : 20 dans le JSON ; deux sources réduites à leur URL
// (Aïkido Club Cheminots, Patrice Reuschlé) ; la note « Aucune référence » reste
// hors du modèle (rapport de migration).
const avecDescription = familles.reduce((n, f) => n + donnees[f].filter((e) => e.description).length, 0);
verifier(avecDescription === 20, 'descriptions de mots-clés dans le JSON : attendu 20, trouvé ' + avecDescription);
for (const id of ['aikido-club-cheminots', 'patrice-reuschle']) {
  const s = parId.get(id)?.entite;
  verifier(Boolean(s?.url) && !s?.description, 'source ' + id + ' : URL attendue, description omise');
}

// --- Bilan --------------------------------------------------------------------

if (erreurs.length > 0) {
  console.error('Validation échouée — ' + erreurs.length + ' écart(s) :');
  for (const e of erreurs) console.error('  - ' + e);
  process.exit(1);
}
console.log('Validation réussie : schéma, intégrité référentielle et critères d\'acceptation conformes.');
console.log('  157 mouvements, 216 enregistrements vidéo (175 identifiants, 214 URL), 8 sans vidéo, 9 à vidéo générale seule.');
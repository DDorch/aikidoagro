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
    if (v.variante !== undefined) {
      verifier(typeof v.variante === 'boolean', 'mouvement ' + m.id + ' : variante non booléenne (' + v.url + ')');
    }
    for (const variante of v.variantes ?? []) {
      verifier(variante === 'omote' || variante === 'ura', 'mouvement ' + m.id + ' : variante inconnue (' + variante + ')');
    }
    const id = v.url.match(/[?&]v=([\w-]{11})/)[1];
    verifier((id === ID_GENERIQUE) === Boolean(v.generique), 'mouvement ' + m.id + ' : generique incohérent avec l\'identifiant (' + v.url + ')');
  }
  // La vidéo de référence (première vidéo dédiée) ne peut pas être déclarée
  // variante : le champ `variante` désigne une vidéo autre que la référence.
  const premiereDediee = (m.videos ?? []).find((v) => !v.generique);
  verifier(!premiereDediee?.variante, 'mouvement ' + m.id + ' : la vidéo de référence ne peut pas être déclarée variante');
}

// D1 (ticket #27) : chaque vidéo porte un sourceId (chaîne YouTube qui l'a mise
// en ligne). Les 11 vidéos sans sourceId (403 — ticket #11) et la vidéo 404
// C03UA01N7Cs (mv 213) ont été retirées du référentiel le 2027-01-01 (décision
// du mainteneur, #11) : plus aucune vidéo sans sourceId. Le 404 antérieur
// 6Xib9Igafyc (mv 36) avait déjà été retiré (c6f8230).
let sansSourceId = 0;
for (const m of donnees.mouvements ?? []) {
  for (const v of m.videos ?? []) {
    if (v.sourceId === undefined) { sansSourceId++; continue; }
    verifier(parId.get(v.sourceId)?.famille === 'sources', 'mouvement ' + m.id + ' : sourceId non résolu (' + v.sourceId + ')');
  }
}
verifier(sansSourceId === 0, 'vidéos sans sourceId : attendu 0, trouvé ' + sansSourceId);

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
verifier(donnees.techniques.length === 27, 'techniques : attendu 27, trouvé ' + donnees.techniques.length);
verifier(donnees.attaques.length === 21, 'attaques : attendu 21, trouvé ' + donnees.attaques.length);
verifier(donnees.situations.length === 6, 'situations : attendu 6, trouvé ' + donnees.situations.length);
verifier(donnees.progressions.length === 25, 'progressions : attendu 25, trouvé ' + donnees.progressions.length);
verifier(donnees.sources.length === 21, 'sources : attendu 21, trouvé ' + donnees.sources.length);
verifier(donnees.mouvements.length === 269, 'mouvements : attendu 269, trouvé ' + donnees.mouvements.length);

const enregistrements = donnees.mouvements.reduce((n, m) => n + m.videos.length, 0);
const urls = new Set();
const ids = new Set();
for (const m of donnees.mouvements) for (const v of m.videos) {
  urls.add(v.url);
  ids.add(v.url.match(/[?&]v=([\w-]{11})/)[1]);
}
// Le mv 36 perd sa vidéo 6Xib9Igafyc (retirée de YouTube, HTTP 404) → 353, 311, 350.
// Vidéo dédiée de François Pichereau (tIvmcUfdhYY) ajoutée au mv 37 (Tachi waza,
// Shomen uchi, Uchi kaiten nage) → 354, 312, 351.
// Vidéo dédiée d'Aikido Dojo Darmstadt (MQgDSlsfNlQ) ajoutée au mv 60 (Suwari
// waza, Katate dori gyaku hanmi, Irimi nage) → 355, 313, 352.
// Audit chaîne Pichereau, lot 1 : 105 vidéos dédiées rattachées à 104 mouvements
// existants (dont le mv 71 pour la vidéo « Seiza ») → 460, 418, 457.
// Audit chaîne Pichereau, lot 2 : 60 nouveaux mouvements (ids 248 à 307) créés
// pour les combinaisons jusqu'ici absentes, chacun avec sa vidéo dédiée → 520,
// 478, 517.
// Audit chaîne Pichereau, lot 3 : 3 techniques (kubi-nage, uki-otoshi,
// ude-garami) et 2 attaques (ushiro-hage-ijime, sode-dori) créées, avec leurs
// 5 mouvements (ids 308 à 312) → 525, 483, 522.
// Lot 4 : technique aiki-nage (distincte d'Aiki otoshi, consigne du
// mainteneur) et frappe confirmée pour « Aiki ototshi » → Aiki otoshi ;
// mouvements 313 et 314 → 527, 485, 524.
// Retrait des 12 vidéos en échec confirmé (11× 403 + C03UA01N7Cs 404),
// décision du mainteneur (#11, 2027-01-01) ; la vidéo 401 lP_ktzor27k (mv 66)
// est conservée, rétrogradée en fin de liste → 515, 473, 512.
verifier(enregistrements === 515, 'enregistrements vidéo : attendu 515, trouvé ' + enregistrements);
verifier(ids.size === 473, 'identifiants YouTube : attendu 473, trouvé ' + ids.size);
verifier(urls.size === 512, 'URL vidéo distinctes : attendu 512, trouvé ' + urls.size);
// D1 : le mv 49 (sans vidéo) reçoit sa première vidéo cheminots ; les mv 88 et
// 137 (vidéo générale seule) reçoivent une vidéo dédiée → 7 et 7.
// Paul Muller « techniques par attaques » : 46 vidéos dédiées ajoutées ; le mv 51
// reçoit sa première vidéo ; les mv 107, 110, 132, 136 et 139 passent de la vidéo
// générale seule à une vidéo dédiée → 6 et 2.
// Complément Paul Muller (questions 1 à 3 du référent) : 38 nouveaux mouvements
// (ids 210 à 247, dont 1 jyuwaza niningake), 2 attaques (mae geri, niningake) et
// 2 techniques (ashi barai, ushiro kiri otoshi) ; la vidéo 7Vj485enEm8 quitte le
// mv 154 (c'est du ryote dori) ; 3 vidéos « uchi kaiten sankyo » sont déplacées
// des mv 37, 121 et 90 vers les nouveaux mouvements uchi kaiten sankyo — le mv 37,
// qui ne portait que celle-là, devient sans vidéo → 7 et 2.
// Vidéo dédiée de François Pichereau (tIvmcUfdhYY) ajoutée au mv 37 → 6 sans vidéo.
// Vidéo dédiée d'Aikido Dojo Darmstadt (MQgDSlsfNlQ) ajoutée au mv 60 → 5 sans vidéo.
// Audit chaîne Pichereau, lot 1 : les mv 109 et 138 (vidéo générale seule)
// reçoivent une vidéo dédiée → 5 et 0. Le lot 2 crée 60 mouvements déjà pourvus
// d'une vidéo dédiée : les compteurs ne bougent plus.
// Retrait des 12 vidéos en échec confirmé (#11, 2027-01-01) : le mv 104
// (hanmi-handachi-waza, shomen-uchi, nikyo) perd sa seule vidéo (403) et
// rejoint les mouvements sans vidéo → 6 et 0.
verifier(compte((m) => m.videos.length === 0) === 6, 'mouvements sans vidéo : attendu 6, trouvé ' + compte((m) => m.videos.length === 0));
verifier(compte((m) => m.videos.length > 0 && m.videos.every((v) => v.generique)) === 0, 'mouvements à vidéo générale seule : attendu 0, trouvé ' + compte((m) => m.videos.length > 0 && m.videos.every((v) => v.generique)));
// Les mouvements n'ont plus de champ description ; les consignes de repérage
// vivent sur les vidéos (mv 41, 44, 56 et 57 — le mv 36 a perdu sa vidéo
// 6Xib9Igafyc, retirée de YouTube).
const nbConsignes = donnees.mouvements.reduce((n, m) => n + m.videos.filter((v) => v.consigne).length, 0);
verifier(nbConsignes === 4, 'consignes de repérage sur les vidéos : attendu 4, trouvé ' + nbConsignes);

// Descriptions de mots-clés : 47 dans le JSON ; les 6 progressions Strasbourg
// Université Club y ajoutées référencent la page de grade d'où vient leur liste
// (site Paul Muller) et l'origine de la section d'aïkido du club ; la source
// Aïkido Clubs Cheminots est réduite à son URL (fusion silencieuse de Patrice
// Reuschlé, ticket #27) ; la note « Aucune référence » reste hors du modèle
// (rapport de migration). Lot 3 Pichereau : la nouvelle attaque
// ushiro-hage-ijime porte sa description (encerclement du corps au niveau des
// coudes) → 48. Carte #75 (tickets #79, #81) : les 4 progressions Hombu Dojo
// 4ème → 1er Kyu + la description du 5ème Kyu existant (source citée, lacunes
// recensées) → 53.
const avecDescription = familles.reduce((n, f) => n + donnees[f].filter((e) => e.description).length, 0);
verifier(avecDescription === 53, 'descriptions de mots-clés dans le JSON : attendu 53, trouvé ' + avecDescription);
for (const id of ['aikido-club-cheminots']) {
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
console.log('  ' + donnees.mouvements.length + ' mouvements, ' + enregistrements + ' enregistrements vidéo (' + ids.size + ' identifiants, ' + urls.size + ' URL), ' + compte((m) => m.videos.length === 0) + ' sans vidéo, ' + compte((m) => m.videos.length > 0 && m.videos.every((v) => v.generique)) + ' à vidéo générale seule, ' + sansSourceId + ' sans source identifiée.');
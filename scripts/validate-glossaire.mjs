#!/usr/bin/env node
/**
 * Validation de data/glossaire.json — étapes 1 à 4 de la spec
 * (docs/glossaire/specification-page-glossaire.md) :
 *   1. migration fidèle de l'inventaire (snapshot figé
 *      data-candidat/inventaire-glossaire.json, extrait de la branche
 *      research/glossaire-inventaire : 244 termes, aucun terme perdu) ;
 *   2. modèle de données : id ascii unique, terme/definition non vides,
 *      catégories dans l'enum, écritures japonaises seulement si justifiées ;
 *   3. recatégorisations actées (issue #44) : scission autre, positions /
 *      deplacements (8 attendus), scission de kata en deux entrées, nuance
 *      seiza → suwari waza ;
 *   4. les 11 termes de grades avec leur contenu canonique FFAAA (issue #51) ;
 *   5. écritures japonaises issues du web (étape 4) : origine « web » acceptée
 *      avec statut « a_valider » ou « verifiee » et URL de source obligatoire
 *      (la page n'affiche que les verifiee) ; le corpus reste limité aux
 *      écritures attestées dans le corpus (aikido, tenkan) — « aucune écriture
 *      inventée » ;
 *   6. garde-fou français (polish du glossaire) : les mots fautifs corrigés
 *      lors de la relecture (protiger, fappe, mots anglais intrus) ne doivent
 *      pas réapparaître dans les définitions, divergences et variantes ;
 *   7. citations : registre des sources meta.sources couvrant exactement les
 *      fichiers cités dans les sources[] des entrées, et références de
 *      divergences normalisées —
 *      chaque divergences[].source est une référence descriptive autorisée ou
 *      une liste de références « CODE » / « CODE p. N » dont les codes
 *      appartiennent au registre.
 *
 * Le script échoue (code 1) si le moindre écart est relevé. Il ne dépend pas
 * du build du site.
 *
 * Usage : node scripts/validate-glossaire.mjs [chemin/vers/glossaire.json]
 * (argument optionnel — utile aux tests, qui valident une copie mutée)
 */

import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Argument optionnel : chemin d'un autre fichier de glossaire à valider
// (les tests passent une copie mutée de data/glossaire.json).
const FICHIER = process.argv[2] ? resolve(process.cwd(), process.argv[2]) : resolve(RACINE, 'data/glossaire.json');
// Snapshot figé de l'inventaire (extrait de origin/research/glossaire-
// inventaire, voir data-candidat/README.md) : la validation ne dépend plus
// de la branche research, qui peut être supprimée.
const FICHIER_INVENTAIRE = resolve(RACINE, 'data-candidat/inventaire-glossaire.json');

const erreurs = [];
// Accumule les écarts relevés dans `erreurs` (n'interrompt pas, ne retourne
// rien — le bilan est tiré en fin de script) ; le nom d'origine « verifier »
// promettait une vérification booléenne ou une levée d'erreur.
const constaterEcart = (condition, message) => {
  if (!condition) erreurs.push(message);
};

// --- 0. Chargement ----------------------------------------------------------

if (!existsSync(FICHIER)) {
  console.error(FICHIER + ' absent — migrer l\'inventaire d\'abord (étape 1 de la spec).');
  process.exit(1);
}
let donnees;
try {
  donnees = JSON.parse(readFileSync(FICHIER, 'utf8'));
} catch (e) {
  console.error('data/glossaire.json : JSON invalide — ' + e.message);
  process.exit(1);
}
let inventaire;
try {
  inventaire = JSON.parse(readFileSync(FICHIER_INVENTAIRE, 'utf8'));
} catch (e) {
  console.error('Snapshot d\'inventaire illisible (data-candidat/inventaire-glossaire.json, figé depuis '
    + 'origin/research/glossaire-inventaire — voir data-candidat/README.md) : ' + e.message);
  process.exit(1);
}

const CATEGORIES = new Set([
  'roles', 'attaques', 'ukemi', 'saisies', 'techniques', 'positions',
  'deplacements', 'grades', 'armes', 'exercices', 'concepts', 'corps', 'autre',
]);
const ORIGINES = new Set(['corpus', 'web']);
const STATUTS = new Set(['verifiee', 'a_valider']);
const CLES_AUTORISEES = new Set([
  'id', 'terme', 'variantes', 'categories', 'definition',
  'ecriture_japonaise', 'divergences', 'sources',
]);

// Normalisation partagée avec scripts/verify-glossary-reduction.py (fonction
// norm) — définition unique, documentée dans les deux scripts : normalisation
// Unicode NFD, suppression des diacritiques combinatoires, mise en minuscules,
// toute suite de tirets / underscores / espaces → un espace seul (pour la
// comparaison de termes, tirets et césures comptent comme des espaces), trim.
// La forme la plus permissive des deux est retenue : elle ne fait que
// rapprocher les formes comparées.
const normaliser = (s) => String(s)
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[-_\s]+/g, ' ')
  .trim();

// Variante de normaliser pour le contrôle des variantes : même fusion
// tirets/espaces/casse/trim, MAIS les diacritiques sont conservés — une
// variante qui ne diffère de la tête que par accents/diaireses est une
// orthographe légitime (aikido / « aïkido »), pas un doublon de la tête.
const normaliserVariante = (s) => String(s)
  .toLowerCase()
  .replace(/[-_\s]+/g, ' ')
  .trim();

const meta = donnees.meta ?? {};
constaterEcart(meta.version === 1, 'meta.version : attendu 1, trouvé ' + JSON.stringify(meta.version));
constaterEcart(/^\d{4}-\d{2}-\d{2}$/.test(meta.maj ?? ''), 'meta.maj : format AAAA-MM-JJ attendu');
constaterEcart(typeof meta.corpus === 'string' && meta.corpus.length > 0, 'meta.corpus : chaîne non vide attendue');

const termes = donnees.termes;
constaterEcart(Array.isArray(termes) && termes.length > 0, 'termes : tableau non vide attendu');
if (!Array.isArray(termes) || termes.length === 0) {
  console.error('Validation échouée — ' + erreurs.length + ' écart(s) :');
  for (const e of erreurs) console.error('  - ' + e);
  process.exit(1);
}

// --- 0bis. Registre des sources (meta.sources) et références de divergences ---

// Le registre est indexé par le NOM DE FICHIER des documents du corpus
// (meta.corpus : 16 documents). Chaque entrée décrit le document : code court
// (identifiant des références de divergences et de la bibliographie de la
// page), titre, organisation (null si non identifiée), année, langue (null si
// non applicable), url (version en ligne, absente si non vérifiée) et note.


// Références descriptives autorisées : elles désignent des ensembles de
// documents sans les nommer — conservées telles quelles dans
// divergences[].source. (Le mot « corpus » est proscrit de la page publique :
// les anciennes formes « … du corpus » ont été remplacées.)
const REFERENCES_DESCRIPTIVES = new Set([
  'autres documents',
  'sources françaises',
]);

const registre = meta.sources;
const registreValide = registre !== null && typeof registre === 'object' && !Array.isArray(registre);
constaterEcart(registreValide, 'meta.sources : registre objet attendu (chaque clé = nom de fichier du corpus)');

const codes = new Set();
if (registreValide) {
  for (const [fichier, entree] of Object.entries(registre)) {
    const libelle = `meta.sources[« ${fichier} »]`;
    const estObjet = entree !== null && typeof entree === 'object' && !Array.isArray(entree);
    constaterEcart(estObjet, `${libelle} : entrée {code, titre, organisation, annee?, langue, url?, note?} attendue`);
    if (!estObjet) continue;
    constaterEcart(typeof entree.code === 'string' && entree.code.trim().length > 0,
      `${libelle} : champ « code » non vide attendu`);
    constaterEcart(typeof entree.titre === 'string' && entree.titre.trim().length > 0,
      `${libelle} : champ « titre » non vide attendu`);
    constaterEcart(typeof entree.organisation === 'string' || entree.organisation === null,
      `${libelle} : champ « organisation » (chaîne ou null) attendu`);
    constaterEcart(typeof entree.langue === 'string' || entree.langue === null,
      `${libelle} : champ « langue » (chaîne ou null) attendu`);
    if (entree.annee !== undefined && entree.annee !== null) {
      constaterEcart(Number.isInteger(entree.annee), `${libelle} : champ « annee » entier attendu`);
    }
    if (entree.url !== undefined && entree.url !== null) {
      constaterEcart(/^https?:\/\//.test(entree.url), `${libelle} : champ « url » http(s) attendu`);
    }
    if (typeof entree.code === 'string' && entree.code.trim().length > 0) {
      constaterEcart(!codes.has(entree.code), `registre : code dupliqué « ${entree.code} » (${fichier})`);
      codes.add(entree.code);
    }
  }
}

// Couverture exacte dans les deux sens : tout fichier cité dans un champ
// sources[] doit figurer au registre, et toute entrée du registre doit être
// citée par au moins une entrée — un document jamais cité n'a pas lieu d'y
// figurer (le guide Griffith a été retiré du registre à cette fin, sur
// demande du mainteneur).
const fichiersCites = new Set();
for (const t of termes) {
  for (const s of t.sources ?? []) {
    fichiersCites.add(s);
    constaterEcart(registreValide && Object.hasOwn(registre, s),
      `« ${t.terme} » : fichier « ${s} » absent du registre meta.sources`);
  }
}
if (registreValide) {
  for (const fichier of Object.keys(registre)) {
    constaterEcart(fichiersCites.has(fichier),
      `meta.sources : « ${fichier} » n'est cité dans aucune entrée — retirer du registre`);
  }
}

// divergences[].source : référence descriptive autorisée (telle quelle) ou
// liste de références séparées par « , » ou « ; », chaque référence étant
// « CODE » ou « CODE p. N » (N entier), CODE du registre.
const REFERENCE = /^(.+?)( p\. (\d+))?$/;
for (const t of termes) {
  for (const d of t.divergences ?? []) {
    const source = typeof d?.source === 'string' ? d.source : '';
    if (REFERENCES_DESCRIPTIVES.has(source.trim())) continue;
    const morceaux = source.split(/[,;]/).map((m) => m.trim()).filter(Boolean);
    constaterEcart(morceaux.length > 0,
      `« ${t.terme} » : divergence sans référence exploitable — « ${source} »`);
    for (const morceau of morceaux) {
      const m = morceau.match(REFERENCE);
      constaterEcart(m !== null && codes.has(m[1]),
        `« ${t.terme} » : référence de divergence non conforme — « ${morceau} » `
        + '(attendu « CODE » ou « CODE p. N », CODE du registre meta.sources)');
    }
  }
}

// --- 1. Modèle : chaque entrée ----------------------------------------------

const ids = new Map();
for (const t of termes) {
  const libelle = t?.terme ?? '(sans terme)';
  const cles = Object.keys(t ?? {});
  for (const cle of cles) {
    constaterEcart(CLES_AUTORISEES.has(cle), `« ${libelle} » : clé hors modèle « ${cle} » (pas de champ lien dans cette étape)`);
  }
  for (const cle of ['id', 'terme', 'definition']) {
    constaterEcart(typeof t[cle] === 'string' && t[cle].trim().length > 0, `« ${libelle} » : champ « ${cle} » non vide attendu`);
  }
  // id : slug ascii, unique
  if (typeof t.id === 'string') {
    constaterEcart(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(t.id), `« ${libelle} » : id « ${t.id} » pas un slug ascii (a-z, 0-9, tirets)`);
    constaterEcart(!ids.has(t.id), `id dupliqué : ${t.id}`);
    ids.set(t.id, t);
  }
  // variantes : tableau de chaînes non vides
  constaterEcart(Array.isArray(t.variantes), `« ${libelle} » : variantes doit être un tableau`);
  for (const v of t.variantes ?? []) {
    constaterEcart(typeof v === 'string' && v.trim().length > 0, `« ${libelle} » : variante vide`);
  }
  // variantes : aucune identique à la tête (comparaison après trim,
  // insensible à la casse — tirets/underscores/espaces fusionnés comme dans
  // normaliser, cf. funakogi-undo / « funakogi undo »), aucune en double au
  // sein de l'entrée. Les diacritiques NE sont PAS retirés ici : une variante
  // qui ne diffère de la tête que par accents/diaireses est une orthographe
  // légitime à conserver (aikido / « aïkido », heihō / « heiho »).
  const tete = normaliserVariante(t.terme ?? '');
  const variantesVues = new Set();
  for (const v of t.variantes ?? []) {
    const nv = normaliserVariante(v);
    constaterEcart(nv !== tete, `« ${libelle} » : variante « ${v} » identique à la tête du terme`);
    constaterEcart(!variantesVues.has(nv), `« ${libelle} » : variante en double « ${v} »`);
    variantesVues.add(nv);
  }
  // catégories : au moins une, toutes dans l'enum
  constaterEcart(Array.isArray(t.categories) && t.categories.length >= 1, `« ${libelle} » : au moins une catégorie attendue`);
  for (const c of t.categories ?? []) {
    constaterEcart(CATEGORIES.has(c), `« ${libelle} » : catégorie hors enum « ${c} »`);
  }
  // sources : tableau de chaînes non vides
  constaterEcart(Array.isArray(t.sources) && t.sources.length >= 1, `« ${libelle} » : sources doit être un tableau non vide`);
  for (const s of t.sources ?? []) {
    constaterEcart(typeof s === 'string' && s.trim().length > 0, `« ${libelle} » : source vide`);
  }
  // divergences : tableau d'objets {source, texte} non vides
  constaterEcart(Array.isArray(t.divergences), `« ${libelle} » : divergences doit être un tableau`);
  for (const d of t.divergences ?? []) {
    constaterEcart(d && typeof d.source === 'string' && d.source.trim().length > 0
      && typeof d.texte === 'string' && d.texte.trim().length > 0,
    `« ${libelle} » : divergence sans source ni texte`);
  }
  // écriture japonaise : null ou {texte, origine, source, statut}
  const ej = t.ecriture_japonaise;
  if (ej !== null && ej !== undefined) {
    constaterEcart(typeof ej === 'object' && !Array.isArray(ej), `« ${libelle} » : ecriture_japonaise doit être un objet ou null`);
    constaterEcart(typeof ej?.texte === 'string' && ej.texte.trim().length > 0, `« ${libelle} » : écriture sans texte`);
    constaterEcart(ORIGINES.has(ej?.origine), `« ${libelle} » : origine « ${ej?.origine} » hors {corpus, web}`);
    constaterEcart(STATUTS.has(ej?.statut), `« ${libelle} » : statut « ${ej?.statut} » hors {verifiee, a_valider}`);
    constaterEcart(typeof ej?.source === 'string' && ej.source.trim().length > 0, `« ${libelle} » : écriture sans source`);
    if (ej?.statut === 'verifiee') {
      constaterEcart(ej?.origine && ej?.source, `« ${libelle} » : statut verifiee exige origine + source`);
    }
    if (ej?.origine === 'web') {
      constaterEcart(/^https?:\/\//.test(ej?.source ?? ''), `« ${libelle} » : écriture web exige une URL de source`);
    }
    // Étapes 1 et 4 : origine « corpus » limitée aux écritures attestées dans
    // le corpus (aikido 合氣道/合気道, tenkan 転換) — aucune écriture inventée.
    // Origine « web » (étape 4) : acceptée avec statut « a_valider » ou
    // « verifiee » et URL de source obligatoire (contrôlés ci-dessus) ; la page
    // n'affiche que les verifiee, les a_valider ne sont ni affichés ni purgés.
    if (ej?.origine === 'corpus') {
      constaterEcart(['aikido', 'tenkan'].includes(normaliser(t.terme)),
        `« ${libelle} » : écriture japonaise hors du corpus attesté (aikido 合氣道/合気道, tenkan 転換) — aucune écriture inventée`);
    }
  }
}

// --- 2. Migration fidèle : les 244 termes de l'inventaire --------------------

const present = new Set();
for (const t of termes) {
  present.add(normaliser(t.terme ?? ''));
  for (const v of t.variantes ?? []) present.add(normaliser(v));
}
const absents = inventaire.termes
  .map((t) => t.terme)
  .filter((terme) => !present.has(normaliser(terme)));
constaterEcart(inventaire.termes.length === 244, `inventaire : attendu 244 termes, trouvé ${inventaire.termes.length}`);
constaterEcart(absents.length === 0, 'termes de l\'inventaire absents du glossaire : ' + absents.join(', '));

// 2bis. Fidélité des définitions : chaque terme migré porte une définition
// STRICTEMENT identique au `definition_fr` de l'inventaire, SAUF les
// exceptions ci-dessous — seules modifications volontaires des étapes 2-3 de
// la spec et du polish français/typographique (relecture des 244 définitions).
// Toute nouvelle dérive échoue la validation ; une exception qui ne
// correspond plus à aucune dérive est signalée (liste périmée).
const EXCEPTIONS_FIDELITE = new Map([
  ['seiza', 'étape 2 (issue #44) : nuance « suwari waza, pieds non armés » ajoutée à la définition'],
  ['hakama', 'étapes 1-2 : les deux entrées inventaire fusionnées ; la règle ASU « obligatoire dès le 6e kyu » passe en divergence (issue #51 §5)'],
  ['kata', 'étape 2 (issue #44) : scindé en deux entrées (forme codifiée / épaule) ; la mention « épaule » vit dans kata-epaule'],
  ['1er-kyu', 'étape 3 (issue #51 §3) : canonisation FFAAA/AFA — « ceinture marron conservée (règle FFAAA/AFA) »'],
  ['7e-kyu', 'étape 3 (issue #51 §3) : ancrage au programme AAA/Ki-Rei-Shinkan signalé comme tel'],
  ['ceintures-des-kyu-couleurs', 'étape 3 (issue #51 §3) : table canonique FFAAA/AFA jaune → orange → verte → bleue → marron'],
  ['dan', 'étape 3 (issue #51 §5) : pas d\'échelle maximale canonique ; « 1 à 10 » signalé comme variante AFA ; « dans le corpus » → « dans les sources » (mainteneur : plus de référence au corpus dans la page)'],
  ['shodan', 'étape 3 (issue #51 §4) : délai canonique FFAAA « 12 mois après le 1er kyu » ajouté'],
  ['nidan', 'étape 3 (issue #51 §4) : délai canonique FFAAA « 2 ans » ajouté ; les formulations FFH/guide actuel restent en divergences'],
  // Polish du français et de la typographie (relecture intégrale des 244
  // définitions) — aucune modification de sens, uniquement des défauts
  // objectifs corrigés.
  ['men-uchi', 'polish français : « Fappe » → « Frappe »'],
  ['bushi', 'polish français : « protiger » → « protéger »'],
  ['tokonoma', 'polish français : « flowers » → « fleurs » (mot anglais intrus)'],
  ['kohai', 'polish français : « deserving » → « digne » (mot anglais intrus)'],
  ['koho-tento-undo', 'polish français : accord « positions assises »'],
  ['aikido', 'polish typographique : « p.1 » → « p. 1 » (convention du fichier)'],
  ['tenkan', 'polish typographique : « p.15 » → « p. 15 » (convention du fichier)'],
  ['iaito', 'polish français : « au iaïdo » → « à l\'iaido » (graphie retenue pour le terme « iaido » du glossaire ; préposition)'],
  // Relecture des garbles OCR au sens vérifié sur les sources lisibles du
  // corpus ou sur le web (guide FFAAA p.13, Pinner p.8, AFA p.34-35, ASU p.12,
  // 2011 p.1/p.7, glossaires Cormontreuil/Issoudun) — sens conservé, défauts
  // objectifs corrigés.
  ['sankakutai', 'relecture OCR (guide FFAAA p.13) : « pieds de manière que » → « les pieds à angle droit de façon que » ; étymologie corrigée sur la tête (san/kaku/tai, la variante « san kaku ho » portait « ho = direction »)'],
  ['ubi-ashi', 'relecture OCR (Pinner p.8) : fragments anglais « drives en avant » / « on posture » traduits en français'],
  ['randori', 'relecture OCR (AFA p.34) : « tanzinke » → « taninzuke » ; « frappe-rapid … simultaneous attacks » → « attaques simultanées rapides » (citation USAF non vérifiable : source scannée sans couche texte)'],
  ['mushin', 'relecture OCR (ASU p.12) : « attachment » → « attachement » (mot anglais intrus)'],
  ['kamae', 'relecture OCR (ASU p.12) : « readiness » → « préparation » (mot anglais intrus)'],
  ['tatami', 'relecture : « originalement » → « à l\'origine » (gallicisme)'],
  ['ganseki-otoshi', 'plus de référence au « corpus » dans la page (mainteneur) : « dans le corpus » → « dans les sources »'],
  ['kubinage', 'plus de référence au « corpus » dans la page (mainteneur) : « dans le corpus » → « dans les sources »'],
]);

// Table terme/variante normalisée → entrées du glossaire (même forme que le
// contrôle d'absence ci-dessus : terme en tête d'abord, variantes en repli).
const parForme = new Map();
for (const t of termes) {
  for (const forme of [t.terme, ...(t.variantes ?? [])]) {
    const cle = normaliser(forme ?? '');
    if (!parForme.has(cle)) parForme.set(cle, []);
    parForme.get(cle).push(t);
  }
}
// Substitutions globales de codes sources (renommages sanctionnés par le
// mainteneur) : la fidélité est évaluée après application de ces substitutions
// au definition_fr de l'inventaire — un pur renommage de code ne doit pas
// exiger une exception par terme. Le garde-fou de la section 6 interdit par
// ailleurs la réintroduction des anciens codes dans les définitions.
// Le code corrigé est construit par répétition : les jetons « FFAAA » et
// « FFFAA » se distinguent à peine à l'œil (2 ou 3 F), et une coquille de
// frappe silencieuse casserait la fidélité sans que personne s'en aperçoive.
const CODE_FFAAA = 'F'.repeat(2) + 'A'.repeat(3);
const SUBSTITUTIONS_GLOBALES = [
  [/\bMAN\b/g, 'FFAB'], // MAN → FFAB : même document (Manuel du pratiquant)
  [/\bAIS\b/g, 'AAA'],  // AIS → AAA : l'exemplaire 2009 est la réimpression 2010
  [new RegExp('\\bFFG\\b', 'g'), CODE_FFAAA], // FFG → FFAAA : code historique
  // Coquilles du code du guide du débutant dans l'inventaire : tout jeton à
  // 3 F ou plus (FF…AA, FF…AAA) devient le code corrigé (2 F, 3 A).
  [new RegExp('\\b' + 'F'.repeat(3) + 'A{2,}\\b', 'g'), CODE_FFAAA],
];
const appliquerSubstitutions = (texte) =>
  SUBSTITUTIONS_GLOBALES.reduce((acc, [re, remplace]) => acc.replace(re, remplace), texte);

const derivees = new Set();
const nonFideles = [];
for (const it of inventaire.termes) {
  const candidats = parForme.get(normaliser(it.terme)) ?? [];
  const entree = candidats.find((t) => normaliser(t.terme) === normaliser(it.terme)) ?? candidats[0];
  if (!entree) continue; // absence déjà signalée par le contrôle ci-dessus
  if (entree.definition === appliquerSubstitutions(it.definition_fr)) continue;
  derivees.add(entree.id);
  if (!EXCEPTIONS_FIDELITE.has(entree.id)) {
    nonFideles.push(`« ${it.terme} » (id ${entree.id})`);
  }
}
constaterEcart(nonFideles.length === 0,
  'fidélité de migration : définitions différentes du definition_fr de l\'inventaire sans exception documentée : '
  + nonFideles.join(', '));
const exceptionsPerimees = [...EXCEPTIONS_FIDELITE.keys()].filter((id) => !derivees.has(id));
constaterEcart(exceptionsPerimees.length === 0,
  'exceptions de fidélité périmées (aucune dérive réelle — mettre à jour le valideur) : ' + exceptionsPerimees.join(', '));

// --- 3. Recatégorisations actées (issue #44) ---------------------------------

const parTerme = new Map();
for (const t of termes) {
  const cle = normaliser(t.terme);
  if (!parTerme.has(cle)) parTerme.set(cle, []);
  parTerme.get(cle).push(t);
}

// 3a. kata scindé en deux entrées distinctes (forme codifiée / épaule)
const kata = parTerme.get('kata') ?? [];
constaterEcart(kata.length === 2, `kata : attendu 2 entrées (forme codifiée / épaule), trouvé ${kata.length}`);
constaterEcart(kata.some((t) => t.id === 'kata') && kata.some((t) => t.id === 'kata-epaule'),
  'kata : ids attendus « kata » et « kata-epaule »');

// 3b. positions / deplacements : 8 déplacements attendus (issue #44)
const DEPLACEMENTS = [
  'ayumi ashi', 'irimi', 'shikko', 'tai sabaki', 'tenkan',
  'tsugi ashi', 'ubi ashi', 'henka',
];
const deplacements = termes.filter((t) => t.categories.includes('deplacements'));
const deplacementsAttendus = deplacements.map((t) => normaliser(t.terme)).sort();
constaterEcart(
  JSON.stringify(deplacementsAttendus) === JSON.stringify([...DEPLACEMENTS].sort()),
  'deplacements : attendu ' + DEPLACEMENTS.join(', ') + ', trouvé ' + deplacementsAttendus.join(', '),
);
const positions = termes.filter((t) => t.categories.includes('positions'));
constaterEcart(positions.length === 27, `positions : attendu 27 termes, trouvé ${positions.length}`);

// 3c. seiza accepté sous « suwari waza », nuance « pieds non armés »
const seiza = (parTerme.get('seiza') ?? [])[0];
constaterEcart(Boolean(seiza), 'seiza : entrée absente');
if (seiza) {
  const def = normaliser(seiza.definition ?? '');
  constaterEcart(def.includes('suwari waza'), 'seiza : la définition doit viser « suwari waza »');
  constaterEcart(def.includes('pieds non arm'), 'seiza : la nuance « pieds non armés » doit être relevée dans la définition');
}

// 3d. scission de « autre » : échantillons contrôlés (issue #44)
const ECHANTILLONS = {
  armes: ['bo', 'bokken', 'gi', 'jo', 'katana', 'hakama'],
  exercices: ['suburi', 'undo', 'aikitaiso', 'randori', 'tenkan undo'],
  concepts: ['ki', 'musubi', 'zanshin', 'kiai', 'rei', 'ma-ai'],
  corps: ['ashi', 'ude', 'hiji', 'kubi', 'mune', 'tegatana', 'hara'],
  autre: ['yame', 'okinaga', 'kiri', 'awase', 'ibuki', 'migi / hidari'],
};
for (const [categorie, liste] of Object.entries(ECHANTILLONS)) {
  for (const terme of liste) {
    const entrees = parTerme.get(normaliser(terme)) ?? [];
    constaterEcart(
      entrees.some((t) => t.categories.includes(categorie)),
      `recatégorisation : « ${terme} » devrait porter la catégorie « ${categorie} »`,
    );
  }
}
// hakama : terme de grades ET équipement — fusion des deux entrées inventaire
const hakama = parTerme.get('hakama') ?? [];
constaterEcart(hakama.length === 1, `hakama : les deux entrées inventaire doivent fusionner en une (trouvé ${hakama.length})`);
if (hakama.length === 1) {
  constaterEcart(hakama[0].categories.includes('grades'), 'hakama : catégorie « grades » attendue (terme de grades, spec)');
}

// --- 4. Termes de grades (issue #51, canonique FFAAA) -------------------------

const GRADES = ['kyu', '1er kyu', '7e kyu', 'dan', 'shodan', 'nidan', 'sandan', 'yondan', 'yudansha', 'hakama'];
for (const grade of GRADES) {
  const entrees = (parTerme.get(normaliser(grade)) ?? []).filter((t) => t.categories.includes('grades'));
  constaterEcart(entrees.length === 1, `grade « ${grade} » : attendu une entrée « grades », trouvé ${entrees.length}`);
}
const ceintures = termes.filter((t) => normaliser(t.terme).startsWith('ceintures des kyu') && t.categories.includes('grades'));
constaterEcart(ceintures.length === 1, 'grade « ceintures des kyu » : attendu une entrée « grades », trouvé ' + ceintures.length);

const contient = (texte, motifs, libelle) => {
  const def = normaliser(texte ?? '');
  for (const motif of motifs) {
    constaterEcart(def.includes(motif), `${libelle} : mention attendue « ${motif} »`);
  }
};

// Concaténation normalisée des divergences (source + texte) : les contrôles
// « à signaler » la lisent au lieu de la recomposer hunk par hunk.
const texteDivergences = (t) => normaliser(t.divergences.map((d) => d.source + ' ' + d.texte).join(' '));

if (ceintures.length === 1) {
  const c = ceintures[0];
  const tout = normaliser(c.definition) + ' ' + texteDivergences(c);
  contient(tout, ['jaune', 'orange', 'verte', 'bleue', 'marron', '5e kyu', '1er kyu'],
    'ceintures des kyu (table canonique FFAAA/AFA)');
  constaterEcart(tout.includes('aaa') && tout.includes('jyushinkan') && tout.includes('blanc'),
    'ceintures des kyu : divergence AAA/Jyushinkan (6e jaune, 7e blanc à bande) à signaler');
}

// Contrôles canoniques par grade (issue #51) — une table de vérifications
// plutôt que des blocs recopiés d'hunk en hunk. definitionDoitContenir /
// definitionDoitExclure portent sur la définition canonique ;
// divergencesDoiventContenir porte sur texteDivergences. La présence des
// entrées est déjà contrôlée par la boucle GRADES ci-dessus.
const CONTROLES_GRADES = [
  { terme: '1er kyu', definitionDoitContenir: ['marron'] },
  { terme: '7e kyu', definitionDoitContenir: ['aaa', 'ki rei shinkan'] },
  {
    terme: 'shodan',
    libelle: 'shodan (délai canonique FFAAA)',
    definitionDoitContenir: ['12 mois'],
    divergencesDoiventContenir: ['asu', 'afa'],
    messageDivergences: 'divergences ASU et AFA à signaler',
  },
  {
    terme: 'nidan',
    libelle: 'nidan (délai canonique FFAAA)',
    definitionDoitContenir: ['2 ans'],
    // Le canonique FFAAA s'arrête à « 2 ans » (issue #51 §4) : les
    // formulations FFH « 2 ans après 1er dan » et guide actuel « 2 ans
    // session à session » sont des nuances, signalées en divergences — pas
    // absorbées par la définition canonique.
    definitionDoitExclure: ['1er dan', 'session a session'],
    divergencesDoiventContenir: ['asu'],
    messageDivergences: 'divergence ASU (30 mois + ~400 h) à signaler',
  },
  {
    terme: 'dan',
    divergencesDoiventContenir: ['1 a 10', 'afa'],
    messageDivergences: 'échelle « 1 à 10 » à signaler comme variante AFA',
  },
  {
    terme: 'hakama',
    divergencesDoiventContenir: ['6e kyu', 'asu'],
    messageDivergences: '« obligatoire dès le 6e kyu » à signaler comme règle ASU (pas FFAAA)',
  },
];
const gradeParNom = (nom) => (parTerme.get(normaliser(nom)) ?? [])[0];
for (const controle of CONTROLES_GRADES) {
  const t = gradeParNom(controle.terme);
  if (!t) continue; // présence déjà contrôlée par la boucle GRADES
  const libelle = controle.libelle ?? controle.terme;
  if (controle.definitionDoitContenir) {
    contient(t.definition, controle.definitionDoitContenir, libelle);
  }
  if (controle.definitionDoitExclure) {
    const def = normaliser(t.definition ?? '');
    for (const motif of controle.definitionDoitExclure) {
      constaterEcart(!def.includes(motif),
        `${libelle} : la définition canonique ne doit pas reprendre « ${motif} » (nuance à signaler en divergences)`);
    }
  }
  if (controle.divergencesDoiventContenir) {
    const div = texteDivergences(t);
    for (const motif of controle.divergencesDoiventContenir) {
      constaterEcart(div.includes(motif),
        `${libelle} : ${controle.messageDivergences ?? 'divergence à signaler'} — mention attendue « ${motif} »`);
    }
  }
}

// --- 5. Écritures du corpus (étape 1 : amorçage) ------------------------------

for (const nom of ['aikido', 'tenkan']) {
  const t = gradeParNom(nom);
  constaterEcart(Boolean(t), `terme corpus « ${nom} » absent`);
  if (t) {
    constaterEcart(t.ecriture_japonaise?.origine === 'corpus' && t.ecriture_japonaise?.statut === 'verifiee',
      `« ${nom} » : écriture du corpus attendue (origine corpus, statut verifiee)`);
    constaterEcart(typeof t.ecriture_japonaise?.source === 'string' && t.ecriture_japonaise.source.length > 0,
      `« ${nom} » : écriture du corpus sans source`);
  }
}

// --- 6. Garde-fou français (polish du glossaire) -------------------------------

// Garde-fou issu d'une relecture humaine intégrale des 244 définitions, des
// textes de divergences et des variantes (polish du glossaire) : les mots
// fautifs corrigés ne doivent pas réapparaître. Liste volontairement courte —
// ce sont des glissements objectifs (orthographe, mots anglais intrus dans une
// phrase française), pas un dictionnaire ; les autres défauts éventuels
// relèvent de la relecture humaine, documentée dans le rapport de polish.
const MOTS_FAUTIFS = [
  ['protiger', 'protéger'],
  ['fappe', 'frappe'],
  ['deserving', 'digne — mot anglais intrus dans une phrase française'],
  ['flowers', 'fleurs — mot anglais intrus dans une phrase française'],
];
for (const t of termes) {
  const corps = [
    t.definition,
    ...(t.divergences ?? []).flatMap((dv) => [dv.source, dv.texte]),
    ...(t.variantes ?? []),
  ].join('\n');
  const corpsMin = corps.toLowerCase();
  for (const [mot, correction] of MOTS_FAUTIFS) {
    constaterEcart(!corpsMin.includes(mot),
      `« ${t.terme} » : « ${mot} » — défaut de français corrigé en « ${correction} », à ne pas réintroduire`);
  }
}

// Les anciens codes sources ont été renommés (demandes du mainteneur) : ils
// ne doivent plus subsister dans les définitions, les divergences ni les
// variantes. Contrôle séparé de MOTS_FAUTIFS : les jetons s'entourent de
// limites de mot (les sous-chaînes « man », « ais »… apparaissent dans des
// mots français courants — « commandement », « memento »). Les mentions
// d'aliases historiques dans les notes du registre sont volontairement hors
// de ce contrôle : elles documentent la correspondance anciens → nouveaux.
const ANCIENS_CODES = [
  [/\bMAN\b/, 'MAN', 'FFAB'],
  [/\bAIS\b/, 'AIS', 'AAA'],
  [new RegExp('\\bFFG\\b'), 'FFG', CODE_FFAAA],
  [new RegExp('\\b' + 'F'.repeat(3) + 'A{2,}\\b'),
    'F'.repeat(3) + 'AA/' + 'F'.repeat(3) + 'AAA (coquilles)', CODE_FFAAA],
];
for (const t of termes) {
  const corps = [
    t.definition,
    ...(t.divergences ?? []).flatMap((dv) => [dv.source, dv.texte]),
    ...(t.variantes ?? []),
  ].join('\n');
  for (const [re, ancien, neuf] of ANCIENS_CODES) {
    constaterEcart(!re.test(corps),
      `« ${t.terme} » (id ${t.id}) : l'ancien code source « ${ancien} » subsiste — utiliser « ${neuf} »`);
  }
}

// --- Bilan --------------------------------------------------------------------

if (erreurs.length > 0) {
  console.error('Validation échouée — ' + erreurs.length + ' écart(s) :');
  for (const e of erreurs) console.error('  - ' + e);
  process.exit(1);
}
const avecEcriture = termes.filter((t) => t.ecriture_japonaise).length;
const avecCorpus = termes.filter((t) => t.ecriture_japonaise?.origine === 'corpus').length;
const avecWeb = termes.filter((t) => t.ecriture_japonaise?.origine === 'web').length;
const verifiees = termes.filter((t) => t.ecriture_japonaise?.statut === 'verifiee').length;
const aValider = termes.filter((t) => t.ecriture_japonaise?.statut === 'a_valider').length;
const avecDivergences = termes.filter((t) => t.divergences.length > 0).length;
console.log('Validation réussie : modèle, migration, recatégorisations, grades et écritures conformes.');
console.log('  ' + termes.length + ' termes (' + ids.size + ' ids uniques), '
  + avecEcriture + ' avec écriture japonaise (' + avecCorpus + ' corpus, ' + avecWeb + ' web : '
  + verifiees + ' verifiees, ' + aValider + ' a valider), '
  + avecDivergences + ' avec divergences signalées, '
  + deplacements.length + ' déplacements, ' + positions.length + ' positions.');
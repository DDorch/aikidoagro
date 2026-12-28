#!/usr/bin/env node
/**
 * D1 — Migration du référentiel : source par vidéo + intégration cheminots.
 * Carte wayfinder #23, ticket #27 (Aïkido Agro).
 *
 * Ce que fait ce script (une seule passe, refus de repasser) :
 *   1. attribue à chaque vidéo existante un `sourceId` = la chaîne YouTube qui
 *      l'a mise en ligne (table R1 `scripts/donnees-d1/video-canal-d1.json`,
 *      dérivée de `research/r1-chaines-youtube` via oEmbed public) ;
 *   2. crée les 13 entités source nouvelles (canaux R1) ;
 *   3. enrichit les sources existantes : champ `youtube` (chaîne), url pour
 *      La Vaudoise (confirmée par le mainteneur) ;
 *   4. fusionne silencieusement `patrice-reuschle` → `aikido-club-cheminots`
 *      (renommé « Aïkido Clubs Cheminots », aucune mention de Patrice Reuschlé) ;
 *   5. intègre 41 vidéos « Aïkido Clubs Cheminots » (R2 + décisions) et
 *      16 vidéos « La Vaudoise Aikido Budo » (canal @abh70dotcom) ;
 *   6. crée 7 mouvements nouveaux (trios absents du référentiel mais filmés).
 *
 * Décisions verrouillées avec le mainteneur (revue D1, 2026-12-28) :
 *   - Nh_8QCAZwwI → mv 79 uniquement (Tachi waza / Katate dori gyaku hanmi /
 *     Ude kime nage) ;
 *   - nzpAA12t6pU « Mae ryo kata dori - kokyunage » → mv 179 ;
 *   - 0vOxybyieAU « kata men uchi - kokyunage » → mouvement créé
 *     tachi-waza-kata-dori-men-uchi-kokyu-nage ;
 *   - trios R2 manquants créés : Ryote dori/Shihoo nage, Katate dori (Gyaku
 *     hanmi)/Koshi nage, Yokomen uchi/Sankyo (debout) ;
 *   - trios La Vaudoise manquants créés : Shomen uchi/Ude kime nage, Shomen
 *     uchi/Koshi nage, Ushiro ryote dori/Kokyu nage ;
 *   - La Vaudoise Aikido Budo ↔ @abh70dotcom : confirmé ;
 *   - 12 vidéos indisponibles (11× 403 « LOGIN_REQUIRED » + 1× 404) : sans
 *     source, liste confiée au ticket #12 ;
 *   - lP_ktzor27k : récupérée via la page de visionnage (oEmbed 401 à tort)
 *     → Paul Muller Aikido ;
 *   - Howcast : source créée (principe verrouillé : on attribue à qui a mis
 *     en ligne) — chaîne généraliste, signalée comme telle dans sa description.
 *
 * Dérivation R1 : chaque id vidéo → oEmbed public → auteur (chaîne) → source
 * par url source, handle YouTube ou nom ; table complète dans le fichier de
 * données ci-dessous (163 vidéos ; les 12 indisponibles en sont absentes).
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import videoCanal from './donnees-d1/video-canal-d1.json' with { type: 'json' };

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FICHIER = resolve(RACINE, 'data/referentiel.json');
const brut = readFileSync(FICHIER, 'utf8');
const FIN = brut.endsWith('\n') ? '\n' : '';
const d = JSON.parse(brut);
const erreurs = [];
const verifier = (cond, msg) => { if (!cond) erreurs.push(msg); };

// --- Garde : état avant migration + idempotence ------------------------------
verifier(d.sources.length === 9, `état inattendu : ${d.sources.length} sources (9 attendu avant migration)`);
verifier(d.mouvements.length === 157, `état inattendu : ${d.mouvements.length} mouvements (157 attendu)`);
verifier(!d.mouvements.some((m) => m.videos.some((v) => v.sourceId !== undefined)),
  'migration déjà appliquée (des vidéos portent un sourceId) — abandon');
if (erreurs.length) { console.error(erreurs.join('\n')); process.exit(1); }

// --- Données de décision ------------------------------------------------------

// Chaîne YouTube → source, pour mémoire (table complète : R1, branche
// `research/r1-chaines-youtube`, `raw/videos_channels.csv`) :
//   @francoispichereau5103 → francois-pichereau   @paulmulleraikido2154 → paul-muller
//   @aikidopatrice → aikido-club-cheminots (fusion)   @thelondonaikidoclub → aikido-club-de-londres
//   @aikidoamtmem → edojo   @aikidodojodarmstadt → aikido-dojo-darmstadt   @abh70dotcom → la-vaudoise-aikido-budo
//   @aikidocantabria → aikido-cantabria   @gelya1981 → angelina-demilhanova   @bloganimatech → bloganimatech
//   @IntelligentCombatApplications → intelligent-combat-applications   @Alvarado4449 → alvarado4449
//   @AIKIDOSILVERDALE → aikido-silverdale   @BodoRödelShihan6.DanAikikai → bodo-rodel-shihan
//   @aikidoklubcentar → aikido-klub-centar   @alextomosei → tomosei-aikido-dojo   @ondrejmalina666 → ondrej-malina
//   @AikidoeDintorni → aikidoe-dintorni   @deutscheaikidorenmei → deutsche-aikido-renmei   @howcast → howcast

// 12 vidéos indisponibles (11× 403, 1× 404) — sans source, liste → #12.
const INDISPONIBLES = new Set([
  'JRHCOGJ0Gf8', 'quaPafaZmog', 'sqk0t3-Ln_U', '_rMIt6g8HVk', 'GAYr5w5HhQI',
  'aQH8x1-7zVs', 'nS95DZghM4w', 'jY270B9YV2g', '4tOqZBTkQww', '71hCqUhHVlc',
  'cy3I3nSX2fM', '6Xib9Igafyc',
]);

// Chaîne YouTube des sources existantes (champ `youtube`, distinct de `url`).
const YOUTUBE_EXISTANTES = {
  'paul-muller': 'https://www.youtube.com/@paulmulleraikido2154',
  'francois-pichereau': 'https://www.youtube.com/@francoispichereau5103',
  'aikido-club-de-londres': 'https://www.youtube.com/@thelondonaikidoclub',
  'aikido-club-cheminots': 'https://www.youtube.com/@aikidopatrice',
};

// 13 entités source nouvelles (un par canal nouveau R1).
const NOUVELLES_SOURCES = [
  { id: 'aikido-cantabria', nom: 'Aikido Cantabria', url: 'https://www.youtube.com/@aikidocantabria',
    description: "Chaîne YouTube du club espagnol Aikido Cantabria (aïkido traditionnel, Iwama Ryu / Takemusu) : [aikidocantabria](https://www.youtube.com/@aikidocantabria)." },
  { id: 'angelina-demilhanova', nom: 'Angelina Demilhanova', url: 'https://www.youtube.com/@gelya1981',
    description: "Chaîne YouTube : [@gelya1981](https://www.youtube.com/@gelya1981)." },
  { id: 'bloganimatech', nom: 'bloganimatech', url: 'https://www.youtube.com/@bloganimatech',
    description: "Chaîne YouTube du club d'aïkido de Privas (Ardèche) : [bloganimatech](https://www.youtube.com/@bloganimatech)." },
  { id: 'intelligent-combat-applications', nom: 'Intelligent Combat Applications', url: 'https://www.youtube.com/@IntelligentCombatApplications',
    description: "Chaîne YouTube de vidéos didactiques d'autodéfense et d'arts martiaux ; diffuse des vidéos de Christian Tissier : [IntelligentCombatApplications](https://www.youtube.com/@IntelligentCombatApplications)." },
  { id: 'alvarado4449', nom: 'Alvarado4449', url: 'https://www.youtube.com/@Alvarado4449',
    description: "Chaîne YouTube : [@Alvarado4449](https://www.youtube.com/@Alvarado4449)." },
  { id: 'aikido-silverdale', nom: 'AIKIDO SILVERDALE', url: 'https://www.youtube.com/@AIKIDOSILVERDALE',
    description: "Chaîne YouTube du dojo Aikido Silverdale (Auckland, Nouvelle-Zélande), dirigé par Dunken Francis 6e dan : [@AIKIDOSILVERDALE](https://www.youtube.com/@AIKIDOSILVERDALE)." },
  { id: 'bodo-rodel-shihan', nom: 'Bodo Rödel Shihan, 6e dan Aikikai', url: 'https://www.youtube.com/@BodoR%C3%B6delShihan6.DanAikikai',
    description: "Chaîne YouTube : [@BodoRödelShihan6.DanAikikai](https://www.youtube.com/@BodoR%C3%B6delShihan6.DanAikikai)." },
  { id: 'aikido-klub-centar', nom: 'Aikido klub Centar', url: 'https://www.youtube.com/@aikidoklubcentar',
    description: "Chaîne YouTube officielle du club de Belgrade (Serbie) : [aikidoklubcentar](https://www.youtube.com/@aikidoklubcentar)." },
  { id: 'tomosei-aikido-dojo', nom: 'TomoSei Aikido-Dojo', url: 'https://www.youtube.com/@alextomosei',
    description: "Chaîne YouTube du dojo allemand TomoSei : [@alextomosei](https://www.youtube.com/@alextomosei)." },
  { id: 'ondrej-malina', nom: 'Ondřej Malina', url: 'https://www.youtube.com/@ondrejmalina666',
    description: "Chaîne YouTube : [@ondrejmalina666](https://www.youtube.com/@ondrejmalina666)." },
  { id: 'aikidoe-dintorni', nom: 'AikidoeDintorni', url: 'https://www.youtube.com/@AikidoeDintorni',
    description: "Chaîne YouTube : [@AikidoeDintorni](https://www.youtube.com/@AikidoeDintorni)." },
  { id: 'deutsche-aikido-renmei', nom: 'Deutsche Aikido Renmei e.V.', url: 'https://www.youtube.com/@deutscheaikidorenmei',
    description: "Chaîne YouTube de l'association allemande Deutsche Aikido Renmei e.V. (aïkido selon les principes enseignés par Nishio Shoji Sensei) : [@deutscheaikidorenmei](https://www.youtube.com/@deutscheaikidorenmei)." },
  { id: 'howcast', nom: 'Howcast', url: 'https://www.youtube.com/@howcast',
    description: "Chaîne YouTube généraliste de didacticiels (États-Unis) — la vidéo référencée est un tutoriel d'aïkido ponctuel : [@howcast](https://www.youtube.com/@howcast)." },
];

// 7 mouvements nouveaux (trio absent du référentiel, mais filmé).
const NOUVEAUX_MV = [
  { id: '203', slug: 'tachi-waza-ryote-dori-shihoo-nage', attaqueId: 'ryote-dori', techniqueId: 'shihoo-nage',
    video: { id: 'BVvEhAbz3Vs', source: 'aikido-club-cheminots' } },
  { id: '204', slug: 'tachi-waza-katate-dori-gyaku-hanmi-koshi-nage', attaqueId: 'katate-dori-gyaku-hanmi', techniqueId: 'koshi-nage',
    video: { id: 'DgKy9g71eOw', source: 'aikido-club-cheminots' } },
  { id: '205', slug: 'tachi-waza-yokomen-uchi-sankyo', attaqueId: 'yokomen-uchi', techniqueId: 'sankyo',
    video: { id: 'VY1dTZCYSpw', source: 'aikido-club-cheminots', variantes: ['omote', 'ura'] } },
  { id: '206', slug: 'tachi-waza-kata-dori-men-uchi-kokyu-nage', attaqueId: 'kata-dori-men-uchi', techniqueId: 'kokyu-nage',
    video: { id: '0vOxybyieAU', source: 'aikido-club-cheminots' } },
  { id: '207', slug: 'tachi-waza-shomen-uchi-ude-kime-nage', attaqueId: 'shomen-uchi', techniqueId: 'ude-kime-nage',
    video: { id: 'GwuvgoYZePU', source: 'la-vaudoise-aikido-budo' } },
  { id: '208', slug: 'tachi-waza-shomen-uchi-koshi-nage', attaqueId: 'shomen-uchi', techniqueId: 'koshi-nage',
    video: { id: 'TPhw7TjY8AM', source: 'la-vaudoise-aikido-budo' } },
  { id: '209', slug: 'tachi-waza-ushiro-ryote-dori-kokyu-nage', attaqueId: 'ushiro-ryote-dori', techniqueId: 'kokyu-nage',
    video: { id: 'h7KKARliIs8', source: 'la-vaudoise-aikido-budo' } },
];

// 37 vidéos cheminots à ajouter à des mouvements existants (35 appariements R2
// + l'ambiguë Nh_8QCAZwwI résolue vers 79 + nzpAA12t6pU vers 179).
// Les 3 vidéos déjà sur le site (i1yBTthM28U, 3P1vJSocCgo, 1_eExXhiD2w) ne
// sont PAS ajoutées : elles reçoivent seulement leur sourceId.
const CHEMINOTS_AJOUTS = [
  { id: '06JwDjxdQCQ', mv: '48' },
  { id: '0F4EZvc96I8', mv: '39' },
  { id: '4i7ZJElOMdQ', mv: '194' },
  { id: 'ACvrpWQuX8c', mv: '158', variantes: ['omote', 'ura'] },
  { id: 'Ad5Sp-wiou4', mv: '147' },
  { id: 'BJGRevH5i9s', mv: '191' },
  { id: 'DI5fjEtuCM0', mv: '146' },
  { id: 'Kgz-P72jPYQ', mv: '88' },
  { id: 'Nh_8QCAZwwI', mv: '79' },
  { id: 'nzpAA12t6pU', mv: '179' },
  { id: 'OgnJciEwMCk', mv: '72' },
  { id: 'QA5ioqiHOV8', mv: '56' },
  { id: 'RFU4r4Y4DEg', mv: '36', variantes: ['omote'] },
  { id: 'SdYAeRI3n0E', mv: '33' },
  { id: 'UcLR386LpCs', mv: '45' },
  { id: 'WAVmjeOpkuI', mv: '49' },
  { id: 'Y69RNSwFy6U', mv: '34' },
  { id: 'YcAotXibAfo', mv: '148' },
  { id: 'ZN0xDA6iwig', mv: '41' },
  { id: '_aeT-Bd8jwg', mv: '80' },
  { id: 'c1IGa--L7F8', mv: '84' },
  { id: 'd9EdYRlV5ZA', mv: '68' },
  { id: 'eujBtLK8ZX4', mv: '47' },
  { id: 'hs4CwP6fnCY', mv: '74', variantes: ['omote', 'ura'] },
  { id: 'krcNKdZ8vKU', mv: '86', variantes: ['omote'] },
  { id: 'ltsk47HgX9w', mv: '18' },
  { id: 'nLsIrMSNIp4', mv: '61' },
  { id: 'oIZtN3p0NxA', mv: '22' },
  { id: 'ptPG8pT9k3U', mv: '82', variantes: ['omote', 'ura'] },
  { id: 'sRprJWkXwFE', mv: '64' },
  { id: 'tqEbgxsl-H8', mv: '90', variantes: ['omote', 'ura'] },
  { id: 'uc0Grd7kpRg', mv: '89', variantes: ['omote'] },
  { id: 'v9xkRJy7FFQ', mv: '149' },
  { id: 'wgQGWFfxJeA', mv: '66', variantes: ['omote'] },
  { id: 'x28RBYW8Mt0', mv: '43' },
  { id: 'x3B16x9PKQc', mv: '188' },
  { id: 'yKRKAjww4-Q', mv: '46' },
];

// 16 vidéos La Vaudoise : 13 vers des mouvements existants, 3 vers les
// mouvements neufs 207/208/209 (ci-dessus).
const VAUDOISE_AJOUTS = [
  { id: 'YOxmclQq5aU', mv: '194' },
  { id: 'DfsTzqnEHGQ', mv: '135' },
  { id: '4pSucOPndCc', mv: '167' },
  { id: 'n2-TuaLkbzI', mv: '169' },
  { id: 'oBemHYAktFg', mv: '69', variantes: ['omote'] },
  { id: 'bAjCfSIo-6Q', mv: '69', variantes: ['ura'] },
  { id: '4QoSY7W34A8', mv: '70' },
  { id: 'W3t9154Z6Zc', mv: '35' },
  { id: 'CVrtBW1v3LQ', mv: '86' },
  { id: 'URvW5iuAaOA', mv: '191', variantes: ['omote'] },
  { id: 'ps9c5AcmBj4', mv: '137', variantes: ['ura'] },
  { id: '_lwQ6kuBeUw', mv: '73', variantes: ['omote'] },
  { id: 'tkIExIdBhTI', mv: '73', variantes: ['ura'] },
];

// --- 1. Sources ---------------------------------------------------------------

const parIdSource = new Map(d.sources.map((s) => [s.id, s]));

// Fusion silencieuse Patrice Reuschlé → Aïkido Clubs Cheminots.
const cheminots = parIdSource.get('aikido-club-cheminots');
verifier(Boolean(cheminots), 'source aikido-club-cheminots absente');
const reuschle = parIdSource.get('patrice-reuschle');
verifier(Boolean(reuschle), 'source patrice-reuschle absente');
cheminots.nom = 'Aïkido Clubs Cheminots';
cheminots.legacyIds = [...(cheminots.legacyIds ?? []), ...(reuschle.legacyIds ?? [])];
d.sources = d.sources.filter((s) => s.id !== 'patrice-reuschle');
let reatribues = 0;
for (const m of d.mouvements) {
  if ((m.sources ?? []).includes('patrice-reuschle')) {
    m.sources = m.sources.map((s) => (s === 'patrice-reuschle' ? 'aikido-club-cheminots' : s));
    reatribues++;
  }
}

// Enrichissement des sources existantes.
for (const [id, ytb] of Object.entries(YOUTUBE_EXISTANTES)) {
  const s = parIdSource.get(id);
  verifier(Boolean(s), `source ${id} absente pour l'enrichissement`);
  if (s) s.youtube = ytb;
}
parIdSource.get('la-vaudoise-aikido-budo').url = 'https://www.youtube.com/@abh70dotcom';

// Ajout des 13 nouvelles sources.
for (const ns of NOUVELLES_SOURCES) {
  verifier(!parIdSource.has(ns.id), `source ${ns.id} déjà présente`);
  d.sources.push(ns);
  parIdSource.set(ns.id, ns);
}

// --- 2. sourceId des vidéos existantes ----------------------------------------

const EXTRAIRE_ID = /(?:[?&]v=|youtu\.be\/)([\w-]{11})/;
let attribuees = 0;
let sansSource = 0;
const idsAvecSource = new Set();
const idsSansSource = new Set();
for (const m of d.mouvements) {
  for (const v of m.videos) {
    const vid = EXTRAIRE_ID.exec(v.url)?.[1];
    verifier(Boolean(vid), `mv ${m.id} : id vidéo non extrait (${v.url})`);
    if (!vid) continue;
    if (videoCanal[vid]) { v.sourceId = videoCanal[vid]; attribuees++; idsAvecSource.add(vid); }
    else if (INDISPONIBLES.has(vid)) { sansSource++; idsSansSource.add(vid); }
    else { erreurs.push(`mv ${m.id} : vidéo ${vid} hors table R1 et hors indisponibles`); }
  }
}
// 216 enregistrements pour 175 identifiants uniques (certaines vidéos
// servent plusieurs mouvements) : 163 identifiants résolus, 12 indisponibles.
verifier(attribuees + sansSource === 216, `couverture : ${attribuees} attribués + ${sansSource} sans source ≠ 216 enregistrements`);
verifier(idsAvecSource.size === 163, `identifiants avec source : ${idsAvecSource.size} (163 attendu)`);
verifier(idsSansSource.size === 12, `identifiants sans source : ${idsSansSource.size} (12 attendu)`);

// --- 3. Mouvements nouveaux ----------------------------------------------------

const parIdMv = new Map(d.mouvements.map((m) => [m.id, m]));
const slugs = new Set(d.mouvements.map((m) => m.slug));
const attaques = new Set(d.attaques.map((a) => a.id));
const techniques = new Set(d.techniques.map((t) => t.id));

for (const nm of NOUVEAUX_MV) {
  verifier(!parIdMv.has(nm.id), `mv ${nm.id} existe déjà`);
  verifier(!slugs.has(nm.slug), `slug dupliqué ${nm.slug}`);
  verifier(attaques.has(nm.attaqueId), `attaque inconnue ${nm.attaqueId}`);
  verifier(techniques.has(nm.techniqueId), `technique inconnue ${nm.techniqueId}`);
  verifier(parIdSource.has(nm.video.source), `source inconnue ${nm.video.source}`);
  const enregistrement = {
    url: `https://www.youtube.com/watch?v=${nm.video.id}`,
    generique: false,
  };
  if (nm.video.variantes) enregistrement.variantes = nm.video.variantes;
  enregistrement.sourceId = nm.video.source;
  const mv = {
    id: nm.id,
    slug: nm.slug,
    nature: 'combinaison',
    situationId: 'tachi-waza',
    attaqueId: nm.attaqueId,
    techniqueId: nm.techniqueId,
    videos: [enregistrement],
    progressions: [],
    sources: [nm.video.source],
  };
  d.mouvements.push(mv);
  parIdMv.set(mv.id, mv);
  slugs.add(mv.slug);
}

// --- 4. Ajouts cheminots + La Vaudoise -----------------------------------------

const ajouter = (liste, source) => {
  let n = 0;
  for (const a of liste) {
    const mv = parIdMv.get(a.mv);
    if (!mv) { erreurs.push(`mv cible absent : ${a.mv} (vidéo ${a.id})`); continue; }
    const url = `https://www.youtube.com/watch?v=${a.id}`;
    if (mv.videos.some((v) => v.url === url)) { erreurs.push(`vidéo ${a.id} déjà présente dans mv ${a.mv}`); continue; }
    const enregistrement = { url, generique: false };
    if (a.variantes) enregistrement.variantes = a.variantes;
    enregistrement.sourceId = source;
    mv.videos.push(enregistrement);
    n++;
  }
  return n;
};
const nCheminots = ajouter(CHEMINOTS_AJOUTS, 'aikido-club-cheminots');
const nVaudoise = ajouter(VAUDOISE_AJOUTS, 'la-vaudoise-aikido-budo');

// --- 5. Bilan final ------------------------------------------------------------

const enregistrements = d.mouvements.reduce((n, m) => n + m.videos.length, 0);
const ids = new Set();
const urls = new Set();
for (const m of d.mouvements) for (const v of m.videos) {
  ids.add(EXTRAIRE_ID.exec(v.url)[1]);
  urls.add(v.url);
  if (v.sourceId !== undefined) verifier(parIdSource.has(v.sourceId), `sourceId inconnu : ${v.sourceId}`);
}
verifier(d.mouvements.length === 164, `mouvements : ${d.mouvements.length} (164 attendu)`);
verifier(d.sources.length === 21, `sources : ${d.sources.length} (21 attendu)`);
verifier(enregistrements === 273, `enregistrements vidéo : ${enregistrements} (273 attendu)`);
verifier(ids.size === 232, `identifiants YouTube : ${ids.size} (232 attendu)`);
verifier(urls.size === 271, `URL distinctes : ${urls.size} (271 attendu)`);

if (erreurs.length) {
  console.error(`Migration refusée — ${erreurs.length} écart(s) :`);
  for (const e of erreurs) console.error('  - ' + e);
  process.exit(1);
}

writeFileSync(FICHIER, JSON.stringify(d, null, 2) + FIN);
console.log('Migration D1 appliquée :');
console.log(`  sources : 21 (9 − 1 fusion + 13 nouvelles ; ${reatribues} mouvements réattribués)`);
console.log(`  sourceId : ${attribuees} enregistrements existants attribués (163 identifiants), ${sansSource} sans source (12 identifiants indisponibles)`);
console.log(`  mouvements : +7 (${NOUVEAUX_MV.map((m) => m.id).join(', ')}) → ${d.mouvements.length}`);
console.log(`  vidéos ajoutées : ${nCheminots} cheminots + ${nVaudoise} La Vaudoise (+7 dans les mouvements neufs) → ${enregistrements} enregistrements`);
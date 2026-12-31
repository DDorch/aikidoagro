// Liens croisés du glossaire public (étape 7 de la spec
// docs/glossaire/specification-page-glossaire.md, ticket #45/#44).
//
// Portage Node du script reproductible de recherche
// `data-candidat/correspondances-glossaire-match.py` (branche
// research/glossaire-liens) : il calcule les LIENS DURS par correspondance
// EXACTE terme ↔ entité du référentiel, et fusionne au build les liens
// automatiques avec `data/glossaire-liens-manuels.json` (« voir aussi »
// validés humainement par le mainteneur).
//
// Règles dures (spec « Liens croisés ») :
//   - cibles uniquement /techniques/<slug>/, /attaques/<slug>/,
//     /situations/<slug>/ — JAMAIS /progressions/ ;
//   - aucun lien terme → mouvement primaire ;
//   - le build échoue sur un lien cassé (cible inexistante dans le
//     référentiel) : fusionnerLiens lève une erreur.
//
// Logique pure, sans accès disque : le glossaire, le référentiel et les
// liens manuels sont injectés. Deux consommateurs :
//   - scripts/glossaire-liens.mjs (CLI rejouable à chaque changement du
//     référentiel, câblé au build via npm run build) ;
//   - src/pages/glossaire/index.astro (fusion au build d' Astro).
//
// Règles de correspondance exacte (reprises du script Python, plafond
// « plausible » exclu — seuls les liens exacts sont durs) :
//   - égalité de chaîne normalisée (minuscules, sans accents, sans
//     ponctuation) avec le nom ou un alias de l'entité ;
//   - égalité des ensembles de jetons (ordre libre), à partir de 2 jetons.
// Les variantes « X / Y » sont scindées ; les variantes d'un seul mot
// générique (waza, nage, dori…) ne produisent aucun lien.

// Familles du référentiel que les liens durs peuvent viser. `progressions`
// et les mouvements en sont EXCUS (règle dure de la spec).
export const FAMILLES_LIEES = ['techniques', 'attaques', 'situations'];

// Jetons de famille génériques exclus du match en mot seul (liste du script
// Python de recherche).
const MOTS_GENERIQUES = new Set([
  'waza', 'nage', 'dori', 'geri', 'tsuki', 'otoshi', 'gaeshi', 'ukemi',
  'undo', 'kyu', 'dan', 'shime',
  'ushiro', 'mae', 'yoko', 'soto', 'uchi', 'ura', 'omote',
  'kote', 'kubi', 'mune', 'ude', 'hiji', 'hiza', 'ashi', 'aiki',
  'kata', 'kiri', 'dojo', 'ai',
]);
const PHRASES_GENERIQUES = new Set(['nagewaza']);

// Décompose en NFD puis retire les marques combinantes (équivalent de
// unicodedata.combining du script Python) — \p{M} couvre les diacritiques.
function sansMarques(s) {
  return String(s)
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '')
    .toLowerCase();
}

// Minuscules, sans accents (NFD décomposé), sans ponctuation ni espace.
export function normaliser(s) {
  return sansMarques(s).replace(/[^a-z0-9]+/g, '');
}

// Jetons : mots alpha-numériques normalisés.
export function jetons(s) {
  return sansMarques(s)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function memeEnsemble(a, b) {
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

// Terme + variantes, avec scindage des variantes « X / Y » ; déduplication
// sur la forme normalisée (miroir de variantes_pleines du script Python).
function variantesPleines(t) {
  const brutes = [t.terme, ...(t.variantes ?? [])];
  const vues = new Set();
  const dedup = [];
  const pousser = (c) => {
    const k = normaliser(c);
    if (k && !vues.has(k)) {
      vues.add(k);
      dedup.push(c);
    }
  };
  for (const c of brutes) {
    pousser(c);
    for (const partie of String(c).split(/\s*\/\s*/)) {
      const p = partie.trim();
      if (p && p !== c) pousser(p);
    }
  }
  return dedup;
}

// Entités du référentiel éligibles aux liens durs (jamais progressions),
// avec leurs clés normalisées (nom + alias) et leurs jetons.
function entitesLiees(referentiel) {
  const entites = [];
  for (const famille of FAMILLES_LIEES) {
    for (const e of referentiel[famille] ?? []) {
      const cles = new Map();
      cles.set(normaliser(e.nom), 'nom');
      for (const alias of e.alias ?? []) {
        const k = normaliser(alias);
        if (k && !cles.has(k)) cles.set(k, 'alias');
      }
      entites.push({ famille, id: e.id, nom: e.nom, cles, jetonsEntite: new Set(jetons(e.nom)) });
    }
  }
  return entites;
}

// Liens durs automatiques : correspondance EXACTE terme ↔ entité.
// Renvoie { [terme_id]: [{ url, label, famille, id, via }] } ; les termes
// sans équivalent site sont absents de l'objet.
export function calculerLiensAutomatiques(termes, referentiel) {
  const entites = entitesLiees(referentiel);
  const liens = {};
  for (const t of termes) {
    const vus = new Set();
    const trouve = [];
    const ajouter = (e, via) => {
      const url = `/${e.famille}/${e.id}/`;
      if (vus.has(url)) return;
      vus.add(url);
      trouve.push({ url, label: e.nom, famille: e.famille, id: e.id, via });
    };
    for (const variante of variantesPleines(t)) {
      const nv = normaliser(variante);
      const tv = new Set(jetons(variante));
      if (!nv) continue;
      if (PHRASES_GENERIQUES.has(nv)) continue;
      if (tv.size === 1 && MOTS_GENERIQUES.has(nv)) continue;
      for (const e of entites) {
        if (e.cles.has(nv)) {
          ajouter(e, e.cles.get(nv));
        } else if (tv.size >= 2 && memeEnsemble(tv, e.jetonsEntite)) {
          ajouter(e, 'jetons (ordre libre)');
        }
      }
    }
    if (trouve.length > 0) liens[t.id] = trouve;
  }
  return liens;
}

// Analyse une URL de lien dur : /techniques/<slug>/, /attaques/<slug>/,
// /situations/<slug>/ — jamais /progressions/ ni /mouvements/.
// Renvoie { famille, id } ou null si l'URL est interdite/malformée.
export function analyserUrlLien(url) {
  const m = String(url).match(/^\/(techniques|attaques|situations)\/([^/]+)\/$/);
  if (!m) return null;
  return { famille: m[1], id: m[2] };
}

// Fusion des liens au build : automatiques (correspondances exactes, « dur »)
// + manuels (data/glossaire-liens-manuels.json, « voir aussi », validés
// humainement). Dédoublonnage par URL : le lien dur prime sur le « voir
// aussi » qui viserait la même page.
//
// Règle dure : le build ÉCHOUE sur un lien cassé — toute URL qui ne résout
// pas une entité existante des familles liées, toute cible interdite
// (/progressions/, mouvements, URL malformée), tout terme_id inconnu ou
// label manquant lève une erreur listant l'ensemble des problèmes.
// Renvoie { liens: { [terme_id]: [{ url, label, famille, id, via, type }] } }.
export function fusionnerLiens({ termes, referentiel, liensManuels = [] }) {
  const automatiques = calculerLiensAutomatiques(termes, referentiel);
  const idsTermes = new Set(termes.map((t) => t.id));
  const existants = new Set(); // « famille/id » présent dans le référentiel
  for (const famille of FAMILLES_LIEES) {
    for (const e of referentiel[famille] ?? []) existants.add(`${famille}/${e.id}`);
  }

  const erreurs = [];
  const liens = {};
  const vus = {}; // terme_id -> Set(url)

  const ajouter = (termeId, lien) => {
    (vus[termeId] ??= new Set());
    if (vus[termeId].has(lien.url)) return;
    vus[termeId].add(lien.url);
    (liens[termeId] ??= []).push(lien);
  };

  for (const [termeId, liste] of Object.entries(automatiques)) {
    for (const l of liste) {
      if (!existants.has(`${l.famille}/${l.id}`)) {
        erreurs.push(`lien cassé (automatique) : « ${l.url} » (terme « ${termeId} ») — cible absente du référentiel`);
        continue;
      }
      ajouter(termeId, { ...l, type: 'dur' });
    }
  }

  for (const manuel of liensManuels) {
    const termeId = manuel.terme_id;
    const url = String(manuel.url ?? '');
    if (!idsTermes.has(termeId)) {
      erreurs.push(`terme inconnu : « ${termeId} » (data/glossaire-liens-manuels.json) — id absent de data/glossaire.json`);
      continue;
    }
    if (!String(manuel.label ?? '').trim()) {
      erreurs.push(`label manquant pour le lien « ${url} » du terme « ${termeId} »`);
      continue;
    }
    const analyse = analyserUrlLien(url);
    if (!analyse) {
      erreurs.push(`lien interdit ou malformé : « ${url} » (terme « ${termeId} ») — seules les cibles /techniques/<slug>/, /attaques/<slug>/, /situations/<slug>/ sont permises ; jamais /progressions/ ni mouvement`);
      continue;
    }
    if (!existants.has(`${analyse.famille}/${analyse.id}`)) {
      erreurs.push(`lien cassé : « ${url} » (terme « ${termeId} ») — cible absente du référentiel`);
      continue;
    }
    ajouter(termeId, {
      url,
      label: manuel.label,
      famille: analyse.famille,
      id: analyse.id,
      via: 'lien manuel (validé humainement)',
      type: 'voir-aussi',
    });
  }

  if (erreurs.length > 0) {
    throw new Error(
      `Liens du glossaire invalides (${erreurs.length}) :\n- ${erreurs.join('\n- ')}`,
    );
  }
  return { liens };
}

// Index A–Z de la page : groupes de lettres (chiffres d'abord, puis lettres)
// triés, chaque groupe trié sur la forme normalisée du terme (insensible aux
// accents et à la casse). Les entrées sont les objets termes d'origine.
// Renvoie [{ lettre, entrees }].
export function indexAtoZ(termes) {
  const groupes = new Map();
  for (const t of termes) {
    const n = normaliser(t.terme);
    const lettre = n ? n[0] : '#';
    if (!groupes.has(lettre)) groupes.set(lettre, []);
    groupes.get(lettre).push(t);
  }
  const parFormeNormalisee = (a, b) => {
    const na = normaliser(a.terme);
    const nb = normaliser(b.terme);
    return na < nb ? -1 : na > nb ? 1 : a.terme.localeCompare(b.terme, 'fr');
  };
  return [...groupes.entries()]
    .sort(([la], [lb]) => (la < lb ? -1 : la > lb ? 1 : 0))
    .map(([lettre, entrees]) => ({ lettre, entrees: [...entrees].sort(parFormeNormalisee) }));
}
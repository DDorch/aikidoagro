// Sélection de la révision ciblée : fonctions PURES, sans dépendance au
// référentiel — les appelants passent `data` en premier argument, ce qui
// permet au banc de tests (tests/ref.test.mjs) de les exécuter hors Astro.
// Branchées dans ref.js (réexport + usage interne).
//
// Spec de référence : docs/reviser/specification-revision-ciblee.md
// (conteneur #35, ticket de préfactorisation #36). Vocabulaire : GLOSSARY.md —
// « Progression » (jamais « grade »), « mouvement » ≠ « technique ».

// Préfixes de noms de progressions, du PLUS SPÉCIFIQUE au plus général :
// l'appariement se fait dans cet ordre (« FFAAA CSDGE » avant « FFAAA »).
const PREFIXES_PROGRESSION = [
  'FFAAA CSDGE',
  'Strasbourg Université Club',
  'Hombu Dojo',
  'FFAAA',
  'ASU',
];

// Ordre d'affichage des blocs du panneau « Progressions » (spécification,
// section « Barre de filtres »), bloc de repli « Autres progressions » en
// dernier.
const FAMILLES_AFFICHAGE = [
  'FFAAA',
  'FFAAA CSDGE',
  'Strasbourg Université Club',
  'Hombu Dojo',
  'ASU',
  'Autres progressions',
];

export const FAMILLE_AUTRES = 'Autres progressions';

// Dérive la famille d'une progression par préfixe du nom (le référentiel ne
// porte pas de champ `famille` ; la dérivation est fixée par un test — #36).
export function familleProgression(nom) {
  for (const prefixe of PREFIXES_PROGRESSION) {
    if (nom.startsWith(prefixe)) return prefixe;
  }
  return FAMILLE_AUTRES;
}

// Progressions groupées par famille pour le panneau « Progressions » :
// blocs non vides, dans l'ordre d'affichage ci-dessus, valeurs triées par
// libellé. Le bloc « Autres progressions » n'apparaît que s'il porte des
// progressions (vide dans l'état actuel des données).
export function blocsProgressions(data) {
  return FAMILLES_AFFICHAGE.map((famille) => ({
    famille,
    progressions: data.progressions
      .filter((p) => familleProgression(p.nom) === famille)
      .sort((a, b) => a.nom.localeCompare(b.nom, 'fr')),
  })).filter((bloc) => bloc.progressions.length > 0);
}

// Ordre de l'annuaire des mots-clés (page /techniques/) pour les
// progressions : par bloc de famille, dans l'ordre FAMILLES_AFFICHAGE —
// FFAAA d'abord, puis FFAAA CSDGE juste après, puis Strasbourg Université
// Club, Hombu Dojo, ASU, Autres. À l'intérieur d'un bloc, du moins gradé au
// plus gradé : kyu décroissants (6ème → 1er), puis les examens CSDGE, les
// plus avancés (fondamentaux, Shodan, Nidan). À égalité, libellé.
// Fonction pure : les appelants passent la liste en argument (banc de tests
// comme ailleurs).
const ORDRE_CSDGE = ['fondamentaux', 'shodan', 'nidan'];

export function rangProgression(nom) {
  const kyu = nom.match(/(\d+)\s*(?:er|ème)\s*kyu/i);
  if (kyu) return { kyu: true, num: parseInt(kyu[1], 10), sous: 0 };
  const bas = nom.toLowerCase();
  const idx = ORDRE_CSDGE.findIndex((mot) => bas.includes(mot));
  return { kyu: false, num: 0, sous: idx === -1 ? ORDRE_CSDGE.length : idx };
}

export function triAnnuaireProgressions(progressions) {
  return [...progressions].sort((a, b) => {
    const ia = FAMILLES_AFFICHAGE.indexOf(familleProgression(a.nom));
    const ib = FAMILLES_AFFICHAGE.indexOf(familleProgression(b.nom));
    if (ia !== ib) return ia - ib; // bloc de famille : FFAAA, puis FFAAA CSDGE, etc.
    const ra = rangProgression(a.nom);
    const rb = rangProgression(b.nom);
    if (ra.kyu !== rb.kyu) return ra.kyu ? -1 : 1; // les kyu d'abord, les examens après
    if (ra.kyu && ra.num !== rb.num) return rb.num - ra.num; // 6ème avant 1er : du moins gradé au plus gradé
    if (!ra.kyu && ra.sous !== rb.sous) return ra.sous - rb.sous;
    return a.nom.localeCompare(b.nom, 'fr');
  });
}

// Sémantique VIDÉO STRICTE (spécification, arbitrage 6, amendé le 2026-12-29) :
// un mouvement est retenu par une source s'il porte au moins une vidéo dont
// le `sourceId` correspond. Le champ `sources` du mouvement (les références
// qui le citent) ne joue AUCUN rôle dans la révision.
export function mouvementsAvecVideoDeSource(data, idSource) {
  return data.mouvements.filter((m) =>
    m.videos.some((v) => v.sourceId === idSource),
  );
}

// Visibilité du bouton « Réviser cette liste » sur une page d'entité :
// la liste contient au moins un mouvement pourvu d'au moins une vidéo.
export function listeRevisionnable(mouvements) {
  return mouvements.some((m) => m.videos.length > 0);
}

// Visibilité du bouton « Réviser cette liste » sur une PAGE DE SOURCE :
// la liste citée est non vide ET au moins un mouvement cité porte une vidéo
// de cette source — car `?src=<id>` sélectionne par vidéo (vidéo stricte) ;
// un bouton menant à une sélection vide serait cassé (spécification, section
// « Bouton Réviser cette liste », règle spécifique aux pages de sources).
// Distinct de `listeRevisionnable` : un mouvement cité peut porter des vidéos
// d'AUTRES sources sans en porter de cette source (cas « Christian Tissier »).
export function sourceRevisionnable(data, idSource) {
  return data.mouvements.some(
    (m) =>
      m.sources.includes(idSource) &&
      m.videos.some((v) => v.sourceId === idSource),
  );
}

// Constructeur des liens ciblés `/reviser/?…` depuis une sélection.
// Centralise le nommage des paramètres (spécification, « Paramètres d'URL ») :
// `tout=1`, puis les dimensions répétables dans l'ordre de la table
// (prog, tech, att, sit, src). `carte` n'est pas construit ici : le mode
// carte unique est une route existante inchangée.
export function lienRevision(selection = {}) {
  const params = new URLSearchParams();
  if (selection.tout) params.set('tout', '1');
  for (const cle of ['prog', 'tech', 'att', 'sit', 'src']) {
    for (const valeur of [].concat(selection[cle] ?? [])) {
      params.append(cle, valeur);
    }
  }
  const qs = params.toString();
  return '/reviser/' + (qs ? '?' + qs : '');
}

// Moteur de sélection (base des tickets #37–#39) : OU entre plusieurs valeurs
// d'une même dimension, ET entre dimensions ; `tout=1` est exclusif.
// Retourne { cibles, exclus } : les mouvements de la sélection pourvus d'au
// moins une vidéo (quelle que soit leur échéance — décision Q3), et le compte
// des mouvements de la sélection sans vidéo, exclus de la file (décision Q7).
export function selectionRevision(data, filtres = {}) {
  const { tout = false, prog = [], tech = [], att = [], sit = [], src = [] } =
    filtres;
  const retenus = data.mouvements.filter((m) => {
    if (tout) return true;
    // Dimensions « rattachement » : le mouvement porte la valeur.
    // Un mouvement sans progression n'est jamais retenu par `prog` ;
    // jyuwaza (sans technique) et exercices (sans titre) sont exclus dès
    // qu'un filtre `tech` est actif (spécification, arbitrage 5).
    if (prog.length && !m.progressions.some((p) => prog.includes(p))) return false;
    if (tech.length && !tech.includes(m.techniqueId)) return false;
    if (att.length && !att.includes(m.attaqueId)) return false;
    if (sit.length && !sit.includes(m.situationId)) return false;
    // Dimension source : vidéo stricte (arbitrage 6).
    if (src.length && !m.videos.some((v) => src.includes(v.sourceId))) return false;
    return true;
  });
  const cibles = retenus.filter((m) => m.videos.length > 0);
  return { cibles, exclus: retenus.length - cibles.length };
}

// Validity per dimension: an id is valid if an entity of the corresponding
// family carries it. Shared between URL reading (lireSelection) and restoration
// of the memorized filter (selectionValide).
function validateurDimensions(data) {
  return {
    prog: (id) => data.progressions.some((p) => p.id === id),
    tech: (id) => data.techniques.some((t) => t.id === id),
    att: (id) => data.attaques.some((a) => a.id === id),
    sit: (id) => data.situations.some((s) => s.id === id),
    src: (id) => data.sources.some((s) => s.id === id),
  };
}

// Keeps only the valid values of a selection against the current referential:
// an entity that has disappeared since the selection was built (referential
// evolved) is silently discarded, without error. Returns {} if nothing remains
// — the caller then falls back to daily review (memorized filter restoration,
// maintainer 2027-01-02). `tout` is not a dimension: never retained.
export function selectionValide(data, filtres = {}) {
  const valide = {};
  const dimValide = validateurDimensions(data);
  for (const cle of Object.keys(dimValide)) {
    const valeurs = [].concat(filtres[cle] ?? []).filter(
      (v) => typeof v === 'string' && dimValide[cle](v),
    );
    if (valeurs.length) valide[cle] = valeurs;
  }
  return valide;
}

// Lecture de la sélection venue de l'URL (spécification, « Paramètres d'URL ») :
//  - `carte=<id>` l'emporte : le mode carte unique gagne (mouvement pourvu
//    d'au moins une vidéo), les paramètres de sélection sont ignorés ;
//  - `tout=1` est exclusif : s'il est présent, les autres paramètres de
//    sélection sont ignorés ;
//  - les identifiants inconnus ou malformés sont ignorés, sans erreur ; si
//    tous les paramètres de sélection sont invalides (ou absents), la page
//    retombe sur la révision quotidienne.
// `params` : URLSearchParams (ou tout objet get/getAll).
export function lireSelection(data, params) {
  const carte = params.get('carte');
  if (
    carte &&
    data.mouvements.some((m) => m.id === carte && m.videos.length > 0)
  ) {
    return { carte };
  }
  const dimValide = validateurDimensions(data);
  const filtres = {};
  if (params.get('tout') === '1') filtres.tout = true;
  if (!filtres.tout) {
    for (const cle of Object.keys(dimValide)) {
      const valeurs = params.getAll(cle).filter((v) => dimValide[cle](v));
      if (valeurs.length) filtres[cle] = valeurs;
    }
  }
  const actif =
    filtres.tout ||
    ['prog', 'tech', 'att', 'sit', 'src'].some((cle) => filtres[cle]);
  return actif ? { filtres } : { quotidien: true };
}

// Sources sélectionnables au panneau « Sources » (spécification, cinquième
// dimension, amendée le 2026-12-29) : seules les sources portant au moins une
// vidéo (20 sur 21 dans l'état actuel des données ; « Christian Tissier » en
// est exclu faute de vidéo).
export function sourcesRevisionnables(data) {
  return data.sources.filter((s) => mouvementsAvecVideoDeSource(data, s.id).length > 0);
}

// Vidéos affichées par la carte de révision quand un filtre `src` est actif
// (spécification, « File de révision ciblée ») : seules les vidéos dont le
// `sourceId` figure dans la sélection (plusieurs sources actives : l'union).
// Si aucune vidéo de la carte ne provient des sources actives — cas
// inatteignable en vidéo stricte — repli : toutes les vidéos (jamais de carte
// vide). Le filtrage ne touche pas la mémoire FSRS : la carte reste le
// mouvement. Sans filtre `src`, la sélection habituelle s'applique (vidéos
// déjà triées dédiées d'abord puis générales par `videosDe`).
export function videosAffichees(carte, sourcesActives = []) {
  if (!sourcesActives.length) return carte.videos;
  const filtrées = carte.videos.filter((v) => sourcesActives.includes(v.sourceId));
  return filtrées.length ? filtrées : carte.videos;
}

// Effectif d'une valeur de filtre : nombre de TOUS les mouvements portant
// cette valeur (vidéos comprises), non croisé avec les autres filtres actifs
// (sémantique de la variante A du prototype, validée — ticket #38). Exception
// à venir pour la dimension source : effectif en vidéo stricte (#39).
export function nbMouvementsParValeur(data, cle, valeur) {
  const champ = {
    prog: 'progressions',
    tech: 'techniqueId',
    att: 'attaqueId',
    sit: 'situationId',
  }[cle];
  if (!champ) return 0;
  return data.mouvements.filter((m) =>
    cle === 'prog' ? m.progressions.includes(valeur) : m[champ] === valeur,
  ).length;
}

// Libellé du bandeau : « tout le référentiel » sans filtre, sinon les libellés
// canoniques des valeurs sélectionnées, séparés par « · », dans l'ordre des
// dimensions (progressions, techniques, attaques, situations, sources).
export function libelleSelection(data, filtres = {}) {
  if (filtres.tout) return 'tout le référentiel';
  const segments = [];
  const familles = {
    prog: 'progressions',
    tech: 'techniques',
    att: 'attaques',
    sit: 'situations',
    src: 'sources',
  };
  for (const cle of Object.keys(familles)) {
    for (const id of filtres[cle] ?? []) {
      const entite = data[familles[cle]].find((e) => e.id === id);
      if (entite) segments.push(entite.nom);
    }
  }
  return segments.join(' · ');
}
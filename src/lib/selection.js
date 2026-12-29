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
];

// Ordre d'affichage des blocs du panneau « Progressions » (spécification,
// section « Barre de filtres »), bloc de repli « Autres progressions » en
// dernier.
const FAMILLES_AFFICHAGE = [
  'FFAAA',
  'FFAAA CSDGE',
  'Strasbourg Université Club',
  'Hombu Dojo',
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
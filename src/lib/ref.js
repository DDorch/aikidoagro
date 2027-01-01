// Accès au référentiel et helpers de routes/titres.
// Source de vérité : data/referentiel.json (produit par scripts/migrate-spip.mjs).
import referentiel from '../../data/referentiel.json';

// Sélection de la révision ciblée (conteneur #35, préfactorisation #36) :
// logique pure dans selection.js, réexportée ici pour les composants.
export {
  FAMILLE_AUTRES,
  familleProgression,
  blocsProgressions,
  rangProgression,
  triAnnuaireProgressions,
  mouvementsAvecVideoDeSource,
  listeRevisionnable,
  sourceRevisionnable,
  lienRevision,
  selectionRevision,
  selectionValide,
  lireSelection,
  libelleSelection,
  nbMouvementsParValeur,
  sourcesRevisionnables,
  videosAffichees,
} from './selection.js';

export const data = referentiel;

export const familles = [
  { cle: 'techniques', singulier: 'technique', titre: 'Techniques', route: 'techniques' },
  { cle: 'attaques', singulier: 'attaque', titre: 'Attaques', route: 'attaques' },
  { cle: 'situations', singulier: 'situation', titre: 'Situations de travail', route: 'situations' },
  { cle: 'progressions', singulier: 'progression', titre: 'Progressions', route: 'progressions' },
  { cle: 'sources', singulier: 'source', titre: 'Sources', route: 'sources' },
];

export function entite(cle, id) {
  return referentiel[cle].find((e) => e.id === id) ?? null;
}

export function entitesDeFamille(cle) {
  return referentiel[cle];
}

export function withBase(chemin) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return base + chemin;
}

export function routeMouvement(m) {
  return '/mouvements/' + m.id + '-' + m.slug + '/';
}

export function routeEntite(cleFamille, id) {
  return '/' + cleFamille + '/' + id + '/';
}

// Titre généré : situation, attaque, technique ; « Jyuwaza » en place de la
// technique pour la pratique libre ; libellé conservé pour un exercice.
export function titreMouvement(m) {
  if (m.nature === 'exercice') return m.legacyTitle;
  const segments = [];
  if (m.situationId) segments.push(entite('situations', m.situationId).nom);
  if (m.attaqueId) segments.push(entite('attaques', m.attaqueId).nom);
  if (m.nature === 'jyuwaza') segments.push('Jyuwaza');
  else if (m.techniqueId) segments.push(entite('techniques', m.techniqueId).nom);
  return segments.join(', ');
}

// Mouvements liés à une entité (situation, attaque, technique, progression, source).
export function mouvementsDe(cleFamille, idEntite) {
  const champ = {
    situations: 'situationId',
    attaques: 'attaqueId',
    techniques: 'techniqueId',
  }[cleFamille];
  if (champ) {
    return referentiel.mouvements.filter((m) => m[champ] === idEntite);
  }
  if (cleFamille === 'progressions') {
    return referentiel.mouvements.filter((m) => m.progressions.includes(idEntite));
  }
  if (cleFamille === 'sources') {
    return referentiel.mouvements.filter((m) => m.sources.includes(idEntite));
  }
  return [];
}

export function mouvementsRevision() {
  // Cartes de révision : mouvements avec au moins une vidéo, dédoublonnés en amont.
  return referentiel.mouvements.filter((m) => m.videos.length > 0);
}

export function mouvementsSansVideo() {
  return referentiel.mouvements.filter((m) => m.videos.length === 0);
}

export function videosDe(m) {
  // Vidéos dédiées d'abord, puis générales ; l'ordre d'origine est conservé.
  const dediees = m.videos.filter((v) => !v.generique);
  const generales = m.videos.filter((v) => v.generique);
  return [...dediees, ...generales];
}

export function idVideo(url) {
  const m = url.match(/[?&]v=([\w-]{11})/);
  return m ? m[1] : null;
}

export function debutVideo(url) {
  const m = url.match(/[?&]t=(\d+)/);
  return m ? parseInt(m[1], 10) : null;
}
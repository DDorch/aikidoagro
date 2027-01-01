// Indicateurs du tableau de bord de l'état de révision — fonctions PURES,
// sans dépendance DOM (même esprit que selection.js : appelants passent les
// données, le banc de tests les exécute hors Astro).
// Spécification : docs/reviser/specification-tableau-bord-revision.md
// (carte #60, issue #67). Vocabulaire : GLOSSARY.md — « Base de révision ».
//
// Les états sont les cartes FSRS SÉRIALISÉES (cf. fsrs.js) : `due` et
// `last_review` en chaînes ISO, `state` numérique. États ts-fsrs :
// New = 0, Learning = 1, Review = 2, Relearning = 3.

const ETAT_NOUVEAU = 0;
const ETAT_APPRENTISSAGE = new Set([1, 3]); // Learning + Relearning
const ETAT_RAPPEL = 2;

// Calcule les indicateurs du tableau de bord sur la sélection courante.
//   ids        : identifiants des cartes de la sélection (`cibles` de
//                selectionRevision — mouvements pourvus d'au moins une vidéo) ;
//   etats      : Map id → carte FSRS sérialisée (absente = jamais révisée) ;
//   compteurs  : Map id → compteurs de révision ({ revues, ... }) ;
//   maintenant : date de référence (par défaut : maintenant).
// Retourne { aReviser, nouvelles, apprentissage, rappel, suivies, revisions,
// derniereRevision } — `derniereRevision` est la plus récente des chaînes ISO
// `last_review` de la sélection, ou null si aucune révision.
export function calculerIndicateurs({ ids, etats, compteurs, maintenant = new Date() }) {
  let aReviser = 0;
  let nouvelles = 0;
  let apprentissage = 0;
  let rappel = 0;
  let revisions = 0;
  let derniere = null;
  for (const id of ids) {
    const brut = etats.get(id);
    if (!brut) {
      // Jamais révisée : pas d'état, traitée « maintenant » comme dans la
      // file quotidienne — comptée « à réviser » et « nouvelle ».
      nouvelles += 1;
      aReviser += 1;
    } else {
      if (new Date(brut.due) <= maintenant) aReviser += 1;
      const etat = brut.state ?? ETAT_NOUVEAU;
      if (etat === ETAT_NOUVEAU) nouvelles += 1;
      else if (ETAT_APPRENTISSAGE.has(etat)) apprentissage += 1;
      else if (etat === ETAT_RAPPEL) rappel += 1;
      const lr = brut.last_review;
      if (lr && (derniere === null || lr > derniere)) derniere = lr;
    }
    const compteur = compteurs.get(id);
    if (compteur) revisions += compteur.revues ?? 0;
  }
  return {
    aReviser,
    nouvelles,
    apprentissage,
    rappel,
    suivies: ids.length,
    revisions,
    derniereRevision: derniere,
  };
}

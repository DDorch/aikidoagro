// Mémorisation du filtre de révision (demande du mainteneur, 2027-01-02) :
// la dernière sélection construite sur /reviser/ est mémorisée dans le
// navigateur (localStorage) et restaurée à la visite suivante sans paramètres
// d'URL. « Tout le référentiel » (tout=1) n'est pas mémorisable : il signifie
// « aucun filtre » — arriver avec efface la mémoire. Strictement local, comme
// la base de révision : pas de compte, pas de synchronisation, et ni le reset
// ni l'export/import de la base ne touchent le filtre mémorisé (préférence
// d'interface, pas mémoire de révision).
//
// La valeur mémorisée est une sélection nue (prog/tech/att/sit/src, tableaux
// d'identifiants) ; sa validation contre le référentiel actuel se fait à la
// restauration (selectionValide, src/lib/selection.js).

const CLE = 'aikidoagro-filtre-revision';
const DIMENSIONS = ['prog', 'tech', 'att', 'sit', 'src'];

// Retourne la sélection mémorisée (objet nu) ou null : rien mémorisé, forme
// invalide, ou stockage bloqué — la révision quotidienne prend alors le relais.
export function lireFiltreMemorise() {
  try {
    const brut = localStorage.getItem(CLE);
    if (!brut) return null;
    const objet = JSON.parse(brut);
    if (!objet || typeof objet !== 'object' || Array.isArray(objet)) return null;
    const selection = {};
    for (const cle of DIMENSIONS) {
      const valeurs = objet[cle];
      if (Array.isArray(valeurs)) {
        const validees = valeurs.filter((v) => typeof v === 'string');
        if (validees.length) selection[cle] = validees;
      }
    }
    return Object.keys(selection).length ? selection : null;
  } catch (e) {
    return null;
  }
}

// Mémorise la sélection courante (les dimensions seules : `tout` n'a pas de
// lieu d'être ici — appelant l'a déjà écarté). Sans dimension valide, la
// mémoire est effacée : « dernière sélection » ne peut pas être le vide.
export function saverFiltre(filtres = {}) {
  try {
    const selection = {};
    for (const cle of DIMENSIONS) {
      if (Array.isArray(filtres[cle]) && filtres[cle].length) {
        selection[cle] = filtres[cle];
      }
    }
    if (Object.keys(selection).length) {
      localStorage.setItem(CLE, JSON.stringify(selection));
    } else {
      localStorage.removeItem(CLE);
    }
  } catch (e) {
    /* stockage bloqué : la mémorisation simplement ne se fait pas */
  }
}

// Efface la mémoire du filtre : retour explicite à la révision quotidienne
// (« Effacer tout », écran de fin) ou arrivée avec « tout le référentiel ».
export function oublierFiltre() {
  try {
    localStorage.removeItem(CLE);
  } catch (e) {
    /* stockage bloqué : rien à effacer */
  }
}
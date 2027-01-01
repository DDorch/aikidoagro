// Persistance locale : IndexedDB, une base, trois magasins.
//   etats         : id du mouvement → état FSRS de la carte
//   signalements  : signalements de vidéos (canal séparé, n'affecte pas les notes)
//   compteurs     : id du mouvement → compteurs de révision (revues, par note)
// Aucun compte, aucune synchronisation : les données restent dans le navigateur.

const NOM_BD = 'aikidoagro-revision';
const VERSION_BD = 1;
const MAGASINS = ['etats', 'signalements', 'compteurs'];

// Une seule connexion IndexedDB pour toute la page : chaque transaction
// ouvrait la sienne sans jamais la fermer (fuite — diagnostic du 2027-01-01).
// La promesse est mise en cache ; si la connexion tombe (fermeture par le
// navigateur), on repart d'une ouverture neuve.
let connexion = null;

function ouvrir() {
  if (!connexion) {
    connexion = new Promise((resoudre, rejeter) => {
      const requete = indexedDB.open(NOM_BD, VERSION_BD);
      requete.onupgradeneeded = () => {
        const bd = requete.result;
        if (!bd.objectStoreNames.contains('etats')) bd.createObjectStore('etats', { keyPath: 'id' });
        if (!bd.objectStoreNames.contains('signalements')) {
          bd.createObjectStore('signalements', { keyPath: 'cle', autoIncrement: true });
        }
        if (!bd.objectStoreNames.contains('compteurs')) bd.createObjectStore('compteurs', { keyPath: 'id' });
      };
      requete.onsuccess = () => {
        const bd = requete.result;
        bd.onclose = () => {
          connexion = null;
        };
        resoudre(bd);
      };
      requete.onerror = () => rejeter(requete.error);
    }).catch((e) => {
      connexion = null; // ne jamais garder une ouverture ratée en cache
      throw e;
    });
  }
  return connexion;
}

async function transaction(nomMagasin, mode, fn) {
  const bd = await ouvrir();
  return new Promise((resoudre, rejeter) => {
    let tx;
    try {
      tx = bd.transaction(nomMagasin, mode);
    } catch (e) {
      // Connexion morte ou magasin absent : on oublie la connexion pour
      // réessayer une ouverture propre au prochain appel.
      connexion = null;
      rejeter(e);
      return;
    }
    const demande = fn(tx.objectStore(nomMagasin));
    tx.oncomplete = () => resoudre(demande?.result ?? null);
    tx.onerror = () => rejeter(tx.error);
    tx.onabort = () => rejeter(tx.error);
  });
}

export async function chargerTout() {
  const etatsBruts = (await transaction('etats', 'readonly', (mag) => mag.getAll())) ?? [];
  const signalements = (await transaction('signalements', 'readonly', (mag) => mag.getAll())) ?? [];
  const compteursBruts = (await transaction('compteurs', 'readonly', (mag) => mag.getAll())) ?? [];
  return { etats: etatsBruts, signalements, compteurs: compteursBruts };
}

export function saverEtat(id, carteSerialisee) {
  return transaction('etats', 'readwrite', (mag) => mag.put({ id, carte: carteSerialisee }));
}

export function ajouterSignalement(signalement) {
  return transaction('signalements', 'readwrite', (mag) => mag.add({ ...signalement, date: new Date().toISOString() }));
}

export function saverCompteur(id, compteurs) {
  return transaction('compteurs', 'readwrite', (mag) => mag.put({ id, ...compteurs }));
}

export async function exporter() {
  const { etats, signalements, compteurs } = await chargerTout();
  return JSON.stringify(
    { version: VERSION_BD, exporte_le: new Date().toISOString(), etats, signalements, compteurs },
    null,
    2,
  );
}

// Remplace intégralement les données locales par un export ; retourne un message
// d'erreur ou null si l'import a réussi.
export async function importer(texte) {
  let donnees;
  try {
    donnees = JSON.parse(texte);
  } catch {
    return "Le fichier n'est pas un JSON valide.";
  }
  if (!donnees || typeof donnees !== 'object' || !Array.isArray(donnees.etats)) {
    return "Ce fichier n'a pas la forme d'un export de révision Aïkido Agro.";
  }
  const bd = await ouvrir();
  await new Promise((resoudre, rejeter) => {
    const tx = bd.transaction(MAGASINS, 'readwrite');
    for (const nom of MAGASINS) tx.objectStore(nom).clear();
    tx.oncomplete = () => resoudre();
    tx.onerror = () => rejeter(tx.error);
  });
  await transaction('etats', 'readwrite', (mag) => {
    for (const entree of donnees.etats) mag.put(entree);
  });
  await transaction('compteurs', 'readwrite', (mag) => {
    for (const entree of donnees.compteurs ?? []) mag.put(entree);
  });
  await transaction('signalements', 'readwrite', (mag) => {
    for (const entree of donnees.signalements ?? []) {
      const { cle, ...reste } = entree;
      mag.add(reste);
    }
  });
  return null;
}
// Reset de la base de révision : efface les deux magasins de mémoire de
// révision (etats, compteurs) en UNE transaction, et conserve `signalements`
// (canal distinct). Spécification : tableau-bord-revision (issue #67).
export async function effacerMemoireRevision() {
  const bd = await ouvrir();
  await new Promise((resoudre, rejeter) => {
    const tx = bd.transaction(['etats', 'compteurs'], 'readwrite');
    tx.objectStore('etats').clear();
    tx.objectStore('compteurs').clear();
    tx.oncomplete = () => resoudre();
    tx.onerror = () => rejeter(tx.error);
    tx.onabort = () => rejeter(tx.error);
  });
}

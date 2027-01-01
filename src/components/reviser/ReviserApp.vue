<script setup>
// Page Réviser — révision espacée des mouvements « mouvement → vidéo ».
// Décisions actées (carte #1, ticket #3) :
//  - face : le mouvement complet (situation, attaque, technique) ;
//  - vidéo : dédiées d'abord puis générales, la première dédiée sert de référence ;
//  - quatre boutons de notation mappés en FSRS 1-4 ; signalement = canal séparé ;
//  - mouvements sans vidéo : hors file, listés dans « Données manquantes » ;
//  - « Revoir dans cette session » : nouvelle tentative en fin de file ;
//  - mémoire et compteurs par carte dans IndexedDB ; file/révélation = session ;
//  - export/import JSON ; aucun compte, aucune synchronisation.
import { ref, computed, onMounted } from 'vue';
import {
  data,
  titreMouvement,
  videosDe,
  lireSelection,
  libelleSelection,
  selectionRevision,
  blocsProgressions,
  nbMouvementsParValeur,
  lienRevision,
  sourcesRevisionnables,
  mouvementsAvecVideoDeSource,
  videosAffichees,
  selectionValide,
} from '../../lib/ref';
import { NOTES, carteVierge, noter, estDue, serialiser, deserialiser } from './fsrs.js';
import { chargerTout, saverEtat, ajouterSignalement, saverCompteur, exporter, importer, effacerMemoireRevision } from './stockage.js';
import { lireFiltreMemorise, saverFiltre, oublierFiltre } from './memorisation.js';
import { calculerIndicateurs } from '../../lib/etat-revision.js';
import VideoFacade from './VideoFacade.vue';
import PanneauxFiltres from './PanneauxFiltres.vue';

const base = import.meta.env.BASE_URL;

function routeDe(m) {
  return base + 'mouvements/' + m.id + '-' + m.slug + '/';
}

const toutesCartes = data.mouvements
  .filter((m) => m.videos.length > 0)
  .map((m) => ({
    id: m.id,
    titre: titreMouvement(m),
    videos: videosDe(m),
    videoGeneriqueSeule: m.videos.every((v) => v.generique),
    route: routeDe(m),
  }));
const carteParId = new Map(toutesCartes.map((c) => [c.id, c]));
const mouvementsSansVideo = data.mouvements
  .filter((m) => m.videos.length === 0)
  .map((m) => ({ id: m.id, titre: titreMouvement(m), route: routeDe(m) }));

const pret = ref(false);
const erreur = ref('');
const etats = ref(new Map());
const compteurs = ref(new Map());
const signalements = ref([]);

const onglet = ref('reviser');
const file = ref([]);
const index = ref(0);
const revelee = ref(false);
const sessionFinie = ref(false);
const carteUnique = ref(null);
const signalement = ref({ ouvert: false, message: '' });
// Retour d'envoi du signalement (succès ou échec) : l'écriture IndexedDB est
// asynchrone et peut échouer (stockage bloqué, quota) ; sans message, l'échec
// était silencieux — le compteur restait à 0 sans explication (diagnostic du
// 2027-01-01).
const messageSignalement = ref('');
// Retour d'échec d'une notation (issue #72) : `noter()` (ts-fsrs) peut lever sur
// un état de révision pathologique et l'écriture IndexedDB peut échouer ; sans
// message, le rejet non géré tuait le clic en silence — la carte ne passait pas
// à la suivante sans explication. Le message reste sous les boutons : le
// pratiquant réessaie, passe sans noter, ou réinitialise la base.
const messageNotation = ref('');
// Décision du mainteneur (2027-01-01, issue #59) : le canal signalement est
// mis en sourdine — tout reste en local et n'atteint pas le mainteneur du
// site, la fonctionnalité « n'atteint pas sa cible potentielle » ; en
// attendant une meilleure implémentation, on retire ses points d'entrée de
// l'interface. Le magasin IndexedDB `signalements` et l'export/import restent
// en place ; réactiver = remettre ce drapeau à false.
const SIGNALEMENTS_MUTES = true;
const signalementEchoue = ref(false);
const messageImport = ref('');
// Reset de la base de révision (spécification issue #67) : global, confirmation
// lourde — panneau en ligne avec saisie de REINITIALISER ; l'export est proposé
// en amorce mais n'est pas exigé.
const reset = ref({ ouvert: false, mot: '', enCours: false });
const messageReset = ref('');
const messageResetEchoue = ref(false);
const motCorrespond = computed(
  () => reset.value.mot.trim().toLowerCase() === 'reinitialiser',
);

// Révision ciblée (conteneur #35, tranche traçante #37) : sélection venue de
// l'URL (`tout=1` d'abord ; prog/tech/att/sit/src lisibles dès maintenant,
// leur barre de filtres arrive avec #38). La session ne démarre qu'au clic
// sur le bouton de lancement.
// Mémorisation du filtre (demande du mainteneur, 2027-01-02) : la dernière
// sélection est mémorisée dans le navigateur (memorisation.js) et restaurée à
// la visite suivante de /reviser/ sans paramètres d'URL ; « tout le
// référentiel » et tout retour explicite au quotidien effacent la mémoire.
const filtres = ref(null);
const sessionLancee = ref(false);
const reprises = ref(0);

const carteActive = computed(() =>
  carteParId.get(file.value[index.value]) ?? null,
);
const restantes = computed(() => Math.max(file.value.length - index.value, 0));

const modeCible = computed(() => !!filtres.value);
// File ciblée : tous les mouvements de la sélection pourvus d'au moins une
// vidéo, quelle que soit leur échéance (décision Q3), triés comme la file
// quotidienne (échéance croissante, jamais révisés « maintenant ») — moins le
// filtre d'échéance.
const fileCible = computed(() => {
  if (!filtres.value) return [];
  const { cibles } = selectionRevision(data, filtres.value);
  return trierParEcheance(cibles).map((m) => m.id);
});
const exclusionsCible = computed(() =>
  filtres.value ? selectionRevision(data, filtres.value).exclusions : 0,
);
const libelleCible = computed(() =>
  filtres.value ? libelleSelection(data, filtres.value) : '',
);

// ---------- Tableau de bord de l'état de révision (spécification issue #67) ----------
// Même sélection que la file : la sélection ciblée s'il y en a une, sinon
// toute la base. Recalcul réactif — les changements de filtre et les notes
// se répercutent en direct sur les indicateurs.
const idsSelection = computed(() =>
  modeCible.value ? fileCible.value : toutesCartes.map((c) => c.id),
);
const indicateurs = computed(() =>
  calculerIndicateurs({
    ids: idsSelection.value,
    etats: etats.value,
    compteurs: compteurs.value,
  }),
);
const derniereRevisionLibelle = computed(() =>
  indicateurs.value.derniereRevision
    ? new Date(indicateurs.value.derniereRevision).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '—',
);
function largeurSegment(n) {
  const total = Math.max(indicateurs.value.suivies, 1);
  return (100 * n) / total + '%';
}

function trierParEcheance(cartes) {
  const maintenant = new Date();
  return [...cartes].sort((a, b) => {
    const brutA = etats.value.get(a.id);
    const brutB = etats.value.get(b.id);
    const da = brutA ? new Date(brutA.due) : maintenant;
    const db = brutB ? new Date(brutB.due) : maintenant;
    return da - db;
  });
}

// ---------- Barre de filtres (spécification, « Barre de filtres », #38) ----------

const DIMENSIONS = [
  { cle: 'prog', titre: 'Progressions', famille: 'progressions' },
  { cle: 'tech', titre: 'Techniques', famille: 'techniques' },
  { cle: 'att', titre: 'Attaques', famille: 'attaques' },
  { cle: 'sit', titre: 'Situations de travail', famille: 'situations' },
  { cle: 'src', titre: 'Sources', famille: 'sources' },
];

// Panneaux dépliables (variante A) : Progressions groupé par famille (FFAAA,
// FFAAA CSDGE, Strasbourg Université Club, Hombu Dojo), titre sans « (grade) » ;
// Techniques, Attaques, Situations en liste plate ; Sources en cinquième
// dimension (amendée le 2026-12-29) : seules les sources portant au moins une
// vidéo (20 sur 21), effectif en vidéo stricte — mouvements portant au moins
// une vidéo de la source, non les mouvements qui la citent. Effectifs non
// croisés (tous les mouvements portant la valeur pour les quatre premières
// dimensions, sémantique variante A validée).
const panneaux = computed(() => {
  const liste = (cle, famille, valeurs) =>
    valeurs.map((v) => ({ id: v.id, nom: v.nom, nb: nbMouvementsParValeur(data, cle, v.id) }));
  return [
    {
      cle: 'prog',
      titre: 'Progressions',
      groupes: blocsProgressions(data).map((bloc) => ({
        famille: bloc.famille,
        valeurs: liste('prog', 'progressions', bloc.progressions),
      })),
    },
    ...DIMENSIONS.filter((dim) => dim.cle !== 'src' && dim.cle !== 'prog').map((dim) => ({
      cle: dim.cle,
      titre: dim.titre,
      valeurs: liste(dim.cle, dim.famille, data[dim.famille]),
    })),
    {
      cle: 'src',
      titre: 'Sources',
      valeurs: sourcesRevisionnables(data).map((s) => ({
        id: s.id,
        nom: s.nom,
        nb: mouvementsAvecVideoDeSource(data, s.id).length,
      })),
    },
  ];
});

// État ouvert/fermé des panneaux : tous minimisés à l'arrivée (retour du
// mainteneur en vérification, 2026-12-29) — la sélection venue de l'URL est
// déjà rendue lisible par le bandeau et les puces ; on déplie un panneau pour
// l'ajuster.
const panneauxOuverts = ref({});

// Bloc filtre replié/déplié (revue du mainteneur, 2026-12-30) : un bouton
// classique (chevron + aria-expanded) replie et déplie le bloc entier — sans
// lui, la seule façon de replier le bloc était de lancer la session. Partagé
// entre la barre ciblée et le bloc quotidien « Filtrer la révision » ; replié
// à l'arrivée dans les deux modes.
const filtresOuverts = ref(false);

function basculerBarre() {
  filtresOuverts.value = !filtresOuverts.value;
  // Ouvrir le bloc pendant une session ramène à la barre en gardant la
  // sélection courante (ancienne fonction du lien « Modifier les filtres »).
  if (filtresOuverts.value && sessionLancee.value) {
    sessionLancee.value = false;
  }
}

const puces = computed(() => {
  if (!filtres.value) return [];
  const puces = [];
  for (const dim of DIMENSIONS) {
    for (const valeur of filtres.value[dim.cle] ?? []) {
      const entite = data[dim.famille].find((e) => e.id === valeur);
      puces.push({ cle: dim.cle, valeur, label: entite ? entite.nom : valeur });
    }
  }
  return puces;
});

function synchroniserUrl() {
  try {
    const url = filtres.value
      ? base + lienRevision(filtres.value).replace(/^\//, '')
      : base + 'reviser/';
    history.replaceState(null, '', url);
  } catch (e) {
    /* protocole file : l'URL reste celle de l'arrivée */
  }
}

function modifierFiltres(cle, valeur, actif) {
  // Démarrage de sélection depuis le mode quotidien : `filtres` vaut encore
  // null ; cocher une valeur fonde la sélection (bloc « Filtrer la révision »,
  // revue du mainteneur, 2026-12-30).
  const courant = { ...(filtres.value ?? {}) };
  if (actif && courant.tout) {
    // `tout=1` est exclusif : cocher une dimension remplace « tout le
    // référentiel » par la sélection.
    delete courant.tout;
    courant[cle] = [valeur];
  } else {
    const valeurs = new Set(courant[cle] ?? []);
    if (actif) valeurs.add(valeur);
    else valeurs.delete(valeur);
    if (valeurs.size) courant[cle] = [...valeurs];
    else delete courant[cle];
  }
  const reste =
    courant.tout || DIMENSIONS.some((dim) => courant[dim.cle]?.length);
  if (reste) {
    filtres.value = courant;
    sessionLancee.value = false;
    // Dernière sélection mémorisée : restaurée à la prochaine visite sans
    // paramètres (demande du mainteneur, 2027-01-02).
    saverFiltre(courant);
    synchroniserUrl();
    construireFile();
  } else {
    // Plus aucune dimension : retour à la révision quotidienne.
    effacerTout();
  }
}

function surChangement(cle, valeur, event) {
  modifierFiltres(cle, valeur, event.target.checked);
}

function retirerPuce(puce) {
  modifierFiltres(puce.cle, puce.valeur, false);
}

function effacerTout() {
  filtres.value = null;
  sessionLancee.value = false;
  // Retour explicite à la révision quotidienne : la mémoire du filtre est
  // effacée, la prochaine visite retombera sur le quotidien.
  oublierFiltre();
  synchroniserUrl();
  construireFile();
}

function estCoche(cle, valeur) {
  return !!filtres.value?.[cle]?.includes(valeur);
}

// Vidéos de la carte (spécification, « File de révision ciblée », amendée le
// 2026-12-29) : quand un filtre `src` est actif, seules les vidéos dont le
// `sourceId` figure dans la sélection (plusieurs sources actives : l'union) ;
// repli toutes les vidéos si aucune ne correspond (jamais de carte vide). Le
// filtrage ne touche pas la mémoire FSRS : la carte reste le mouvement, notée
// comme d'habitude.
const videosCarte = computed(() => {
  if (!carteActive.value) return [];
  return videosAffichees(carteActive.value, filtres.value?.src ?? []);
});
const generiqueSeuleCarte = computed(
  () => videosCarte.value.length > 0 && videosCarte.value.every((v) => v.generique),
);

async function rechargerStockage() {
  const { etats: e, signalements: s, compteurs: c } = await chargerTout();
  etats.value = new Map(e.map((x) => [x.id, x.carte]));
  signalements.value = s;
  compteurs.value = new Map(c.map((x) => [x.id, x]));
}

function construireFile() {
  const maintenant = new Date();
  if (modeCible.value) {
    // Mode ciblé : la file est toujours celle de la sélection — à l'arrivée
    // (session démarrée dès l'arrivée, décision Q3 amendée le 2026-12-30)
    // comme pendant l'édition des filtres : le mouvement proposé doit
    // correspondre au filtre.
    file.value = fileCible.value;
  } else {
    const sources = carteUnique.value ? [carteParId.get(carteUnique.value)] : toutesCartes;
    const dues = sources
      .filter((c) => {
        const brut = etats.value.get(c.id);
        return !brut || estDue(deserialiser(brut), maintenant);
      })
      .sort((a, b) => {
        const da = etats.value.get(a.id) ? new Date(etats.value.get(a.id).due) : maintenant;
        const db = etats.value.get(b.id) ? new Date(etats.value.get(b.id).due) : maintenant;
        return da - db;
      });
    file.value = dues.map((c) => c.id);
  }
  index.value = 0;
  revelee.value = false;
  sessionFinie.value = false;
}

function lancerSession() {
  file.value = fileCible.value;
  index.value = 0;
  revelee.value = false;
  sessionFinie.value = false;
  sessionLancee.value = true;
  // Le bloc filtre se replie au lancement : la session a commencé, la barre
  // redevient un repli classique (revue du mainteneur, 2026-12-30).
  filtresOuverts.value = false;
  reprises.value = 0;
}

// Sorties de l'écran de fin ciblée (spécification, « Écran de fin de session
// ciblée ») : le quotidien efface les filtres ; « une autre liste » revient à
// la barre en gardant la sélection courante.
function retourQuotidien() {
  filtres.value = null;
  sessionLancee.value = false;
  reprises.value = 0;
  // Choix explicite du quotidien en fin de session : la mémoire du filtre
  // est effacée (demande du mainteneur, 2027-01-02).
  oublierFiltre();
  try {
    history.replaceState(null, '', base + 'reviser/');
  } catch (e) {
    /* protocole file : rien à remplacer */
  }
  construireFile();
}

function reviserUneAutreListe() {
  sessionLancee.value = false;
  sessionFinie.value = false;
}

onMounted(async () => {
  try {
    await rechargerStockage();
  } catch (e) {
    erreur.value = 'Stockage local indisponible : ' + e.message;
  }
  const lue = lireSelection(data, new URLSearchParams(window.location.search));
  if (lue.carte) carteUnique.value = lue.carte;
  else if (lue.filtres) {
    if (lue.filtres.tout) {
      filtres.value = lue.filtres;
      sessionLancee.value = true;
      // « Tout le référentiel » n'est pas mémorisable (mainteneur,
      // 2027-01-02) : il signifie « aucun filtre » — il efface la mémoire.
      oublierFiltre();
    } else {
      filtres.value = lue.filtres;
      // La sélection venue de l'URL devient la sélection mémorisée : le
      // dernier filtre utilisé est restauré à la prochaine visite nu.
      saverFiltre(lue.filtres);
      // Décision Q3 amendée (revue du mainteneur, 2026-12-30) : la session
      // ciblée démarre dès l'arrivée — la première carte de la sélection est
      // affichée immédiatement, le mouvement proposé correspond au filtre.
      sessionLancee.value = true;
    }
  } else {
    // Aucun paramètre d'URL : restauration du filtre mémorisé (demande du
    // mainteneur, 2027-01-02). Les valeurs disparues du référentiel sont
    // écartées ; plus rien ne reste, la mémoire est effacée et le quotidien
    // prend le relais.
    const memorise = lireFiltreMemorise();
    if (memorise) {
      const valide = selectionValide(data, memorise);
      if (Object.keys(valide).length) {
        filtres.value = valide;
        sessionLancee.value = true;
      } else {
        oublierFiltre();
      }
    }
  }
  construireFile();
  pret.value = true;
  if (window.location.hash === '#donnees-manquantes') onglet.value = 'donnees-manquantes';
});

async function noterEtAvancer(note) {
  const carte = carteActive.value;
  try {
    const serialisee = etats.value.get(carte.id);
    const carteFsrs = deserialiser(serialisee) ?? carteVierge();
    const { card } = noter(carteFsrs, note);
    const nouvelle = serialiser(card);
    await saverEtat(carte.id, nouvelle);
    etats.value.set(carte.id, nouvelle);
    const compteur = compteurs.value.get(carte.id) ?? { revues: 0, notes: { 1: 0, 2: 0, 3: 0, 4: 0 }, reveues: 0 };
    compteur.revues += 1;
    compteur.notes[note] += 1;
    compteurs.value.set(carte.id, compteur);
    await saverCompteur(carte.id, compteur);
    messageNotation.value = '';
    avancer();
  } catch (e) {
    // Échec visible (issue #72) : la carte reste affichée — la mémoire n'a pas
    // été mise à jour — et le pratiquant sait pourquoi rien n'a bougé.
    messageNotation.value =
      'La note n\'a pas pu être enregistrée (' +
      (e && e.message ? e.message : String(e)) +
      ') — la carte reste affichée : réessayez, utilisez « Passer sans noter », ou réinitialisez la base de révision.';
  }
}

function avancer() {
  revelee.value = false;
  signalement.value = { ouvert: false, message: '' };
  messageSignalement.value = '';
  messageNotation.value = '';
  signalementEchoue.value = false;
  index.value += 1;
  if (index.value >= file.value.length) sessionFinie.value = true;
}

// « Passer sans noter » : la carte passe à la suite sans écrire la mémoire FSRS
// ni les compteurs (seuls les boutons de notation écrivent, spéc. carte #1).
// Le bouton appelait `passer`, fonction jamais définie — clic inerte et
// silencieux (diagnostic du 2027-01-01).
function passer() {
  avancer();
}

function revoir() {
  const id = file.value[index.value];
  file.value.push(id);
  if (modeCible.value) reprises.value += 1;
  revelee.value = false;
  index.value += 1;
}

async function envoyerSignalement() {
  if (!carteActive.value) return;
  try {
    await ajouterSignalement({
      mouvementId: carteActive.value.id,
      titre: carteActive.value.titre,
      message: signalement.value.message,
    });
    signalements.value = (await chargerTout()).signalements;
    signalement.value = { ouvert: false, message: '' };
    messageSignalement.value =
      'Signalement enregistré — ' + signalements.value.length + ' au total.';
    signalementEchoue.value = false;
  } catch (e) {
    // Échec visible : le formulaire reste ouvert pour réessayer, le compteur
    // n'est pas touché, et le mainteneur sait pourquoi rien n'a bougé.
    messageSignalement.value =
      "Le signalement n'a pas pu être enregistré (" +
      (e && e.message ? e.message : String(e)) +
      ") — réessayez ; vos révisions restent dans ce navigateur.";
    signalementEchoue.value = true;
  }
}

async function telechargerExport() {
  const texte = await exporter();
  const blob = new Blob([texte], { type: 'application/json' });
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(blob);
  lien.download = 'revisions-aikido-agro.json';
  lien.click();
  URL.revokeObjectURL(lien.href);
}

async function surImport(event) {
  const fichier = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!fichier) return;
  const texte = await fichier.text();
  const erreurImport = await importer(texte);
  if (erreurImport) {
    messageImport.value = erreurImport;
    return;
  }
  await rechargerStockage();
  construireFile();
  messageImport.value = 'Import réussi : les données locales ont été remplacées.';
}

// Reset de la base de révision (spécification issue #67) : efface etats +
// compteurs (signalements conservés) et met à jour sur place — pas de
// rechargement : mémoire vidée, file reconstruite, session en cours terminée.
// Le tableau de bord neuf est la confirmation visuelle ; le message le dit.
// Le filtre mémorisé survit au reset (mainteneur, 2027-01-02) : c'est un
// choix d'interface, pas de la mémoire de révision.
async function effacerBase() {
  if (!motCorrespond.value || reset.value.enCours) return;
  reset.value.enCours = true;
  messageReset.value = '';
  messageResetEchoue.value = false;
  try {
    await effacerMemoireRevision();
    etats.value = new Map();
    compteurs.value = new Map();
    sessionLancee.value = false;
    sessionFinie.value = false;
    reset.value = { ouvert: false, mot: '', enCours: false };
    construireFile();
    messageReset.value = 'Base de révision réinitialisée.';
  } catch (e) {
    reset.value.enCours = false;
    messageResetEchoue.value = true;
    messageReset.value =
      'La base na pas pu etre effacee (' +
      (e && e.message ? e.message : String(e)) +
      ') — reessayez.';
  }
}
</script>

<template>
  <div>
    <h1 class="text-3xl font-bold mb-2">Réviser</h1>
    <div class="mb-6 text-encre-doux">
      <p class="mb-2">
        Cette page vous aide à retenir les mouvements travaillés en club : elle vous les propose à revoir
        au bon moment, avant l'oubli, puis de plus en plus tard au fil des réussites — c'est le principe
        de la <a href="https://fr.wikipedia.org/wiki/R%C3%A9p%C3%A9tition_espac%C3%A9e" class="underline hover:text-roi" rel="noopener noreferrer">répétition espacée</a>.
      </p>
      <p>
        Pour chaque carte : représentez d'abord le mouvement en imagination, cliquez sur « Révéler »,
        regardez la vidéo de référence, puis notez avec l'un des quatre boutons. Le site calcule seul la
        date du prochain rappel. Vos notes restent dans ce navigateur.
      </p>
    </div>

    <p v-if="erreur" class="mb-4 p-3 border border-roi/40 bg-roi/5 rounded-md text-roi" role="alert">
      {{ erreur }}
    </p>

    <p v-if="carteUnique" class="mb-4 p-3 border border-or/40 bg-or/5 rounded-md text-sm">
      Mode carte unique ({{ carteUnique }}) : seul ce mouvement est proposé ; la file de révision n'est pas
      modifiée. <a :href="base + 'reviser/'" class="underline">Revenir à la file complète</a>.
    </p>

    <div v-if="!pret">
      <p aria-live="polite">Chargement…</p>
    </div>

    <template v-else-if="onglet === 'donnees-manquantes'">
      <section id="donnees-manquantes" aria-labelledby="titre-manquantes">
        <h2 id="titre-manquantes" class="text-2xl font-bold mb-3">Données manquantes</h2>
        <p class="mb-4 text-encre-doux">
          Ces mouvements n'ont aucune vidéo : ils ne sont pas proposés à la révision.
        </p>
        <ul class="space-y-2">
          <li v-for="m in mouvementsSansVideo" :key="m.id">
            <a :href="m.route" class="underline hover:text-roi">{{ m.titre }}</a>
          </li>
        </ul>
      </section>
    </template>

    <template v-else>
      <section
        v-if="modeCible"
        class="mb-4 p-4 border border-roi/40 bg-roi/5 rounded-md"
        aria-labelledby="titre-bandeau-cible"
      >
        <h2 id="titre-bandeau-cible" class="sr-only">Révision ciblée</h2>
        <p class="font-medium" role="status" aria-live="polite">
          Révision ciblée — {{ libelleCible }} : {{ fileCible.length }}
          mouvement{{ fileCible.length > 1 ? 's' : '' }}<template v-if="exclusionsCible > 0"
            >, {{ exclusionsCible }} sans vidéo exclu{{ exclusionsCible > 1 ? 's' : '' }}</template
          >.
        </p>

        <!-- Replier/déplier le bloc filtre (revue du mainteneur, 2026-12-30) :
             bouton classique — chevron + aria-expanded. Le bloc arrive replié
             en mode ciblé ; l'ouvrir pendant une session ramène à la barre en
             gardant la sélection courante. -->
        <div v-if="!sessionFinie" class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <button
            type="button"
            class="inline-flex items-center gap-1 text-sm font-medium underline hover:text-roi"
            :aria-expanded="filtresOuverts"
            @click="basculerBarre"
          >
            <span aria-hidden="true">{{ filtresOuverts ? '▾' : '▸' }}</span>
            {{ filtresOuverts ? 'Replier les filtres' : 'Modifier les filtres' }}
          </button>
          <!-- Sortie toujours visible d'un filtre mémorisé oublié (demande du
               mainteneur, 2027-01-02) : retour au quotidien, mémoire effacée. -->
          <button
            type="button"
            class="text-sm underline text-encre-doux hover:text-roi"
            @click="effacerTout"
          >
            Réinitialiser les filtres
          </button>
        </div>

        <div v-show="filtresOuverts">
        <template v-if="!sessionLancee && !sessionFinie">
          <!-- Filtres actifs : une puce par valeur + « Effacer tout » ; sans
               filtre (tout=1), le message « Aucun filtre… ». -->
          <div class="mt-3 flex flex-wrap items-center gap-2">
            <p v-if="filtres.tout" class="text-sm text-encre-doux m-0">
              Aucun filtre — la sélection couvre tout le référentiel.
            </p>
            <template v-else>
              <span
                v-for="puce in puces"
                :key="puce.cle + ':' + puce.valeur"
                class="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-surface border border-bordure text-sm"
              >
                {{ puce.label }}
                <button
                  class="text-encre-doux hover:text-roi px-1"
                  :aria-label="'Retirer ' + puce.label"
                  @click="retirerPuce(puce)"
                >
                  ✕
                </button>
              </span>
              <button
                v-if="puces.length"
                class="px-2 py-1 rounded-full border border-bordure bg-surface text-sm hover:border-roi"
                @click="effacerTout"
              >
                Effacer tout
              </button>
            </template>
          </div>

          <!-- Panneaux dépliables, un par dimension (variante A) ; le même
               composant PanneauxFiltres sert au bloc quotidien « Filtrer la
               révision » (revue du mainteneur, 2026-12-30). -->
          <PanneauxFiltres
            :panneaux="panneaux"
            :filtres="filtres"
            :ouverts="panneauxOuverts"
            @toggle="(cle, open) => (panneauxOuverts[cle] = open)"
            @change="surChangement"
          />

          <!-- Bouton de lancement : la session ne démarre qu'ici. -->
          <button
            v-if="fileCible.length > 0"
            class="mt-3 px-4 py-2 bg-roi text-papier rounded-md hover:bg-roi-fonce font-medium"
            @click="lancerSession"
          >
            Réviser les {{ fileCible.length }} mouvement{{ fileCible.length > 1 ? 's' : '' }}
          </button>
          <p v-else class="mt-3 text-sm text-roi">
            {{
              exclusionsCible > 0
                ? `Aucun mouvement avec vidéo dans cette sélection (${exclusionsCible} sans vidéo).`
                : 'Aucun mouvement dans cette sélection.'
            }}
          </p>
        </template>
        </div>
      </section>

      <!-- Mode quotidien : bloc « Filtrer la révision » (revue du mainteneur,
           2026-12-30) — replié/déplié par un bouton classique, comme la barre
           ciblée ; permet de construire une sélection depuis cette page sans
           passer par une page de liste. Cocher une valeur fait passer la page
           en mode ciblé (bandeau + bouton de lancement) ; tout décocher y
           ramène. -->
      <div v-if="!modeCible" class="mb-4">
        <button
          type="button"
          class="inline-flex items-center gap-1 px-3 py-2 bg-surface border border-bordure rounded-md font-medium hover:border-roi"
          :aria-expanded="filtresOuverts"
          @click="basculerBarre"
        >
          <span aria-hidden="true">{{ filtresOuverts ? '▾' : '▸' }}</span>
          {{ filtresOuverts ? 'Replier les filtres' : 'Filtrer la révision' }}
        </button>
        <div
          v-show="filtresOuverts"
          class="mt-2 p-3 bg-surface border border-bordure rounded-md"
        >
          <p class="text-sm text-encre-doux mb-1">
            Cochez des valeurs pour former une sélection ; le lancement de la session
            ciblée apparaîtra dans le bandeau.
          </p>
          <PanneauxFiltres
            :panneaux="panneaux"
            :filtres="filtres"
            :ouverts="panneauxOuverts"
            @toggle="(cle, open) => (panneauxOuverts[cle] = open)"
            @change="surChangement"
          />
        </div>
      </div>

      <!-- Tableau de bord de l'état de révision (spécification issue #67,
           variante B « carte de synthèse ») : panneau unique en tête de page —
           sous le bandeau de sélection s'il existe, au-dessus de la file.
           Indicateurs sur la sélection courante, recalcul en direct. -->
      <section
        aria-labelledby="titre-tableau-bord"
        class="mb-4 bg-surface border border-bordure rounded-lg p-4"
      >
        <h2 id="titre-tableau-bord" class="sr-only">État de la base de révision</h2>
        <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span class="text-3xl font-bold tabular-nums">{{ indicateurs.aReviser }}</span>
          <span class="text-sm text-encre-doux">
            à réviser aujourd'hui sur {{ indicateurs.suivies }}
            carte{{ indicateurs.suivies > 1 ? 's' : '' }} suivie{{ indicateurs.suivies > 1 ? 's' : '' }}
          </span>
        </div>
        <div
          class="flex h-3 rounded-full overflow-hidden mt-3 mb-2 bg-bordure"
          role="img"
          :aria-label="
            indicateurs.nouvelles + ' nouvelles, ' +
            indicateurs.apprentissage + ' en apprentissage, ' +
            indicateurs.rappel + ' en rappel'
          "
        >
          <!-- Revue du mainteneur (2027-01-02) : couleurs des casiers réaffectées —
               nouvelles en roi (à acquérir), en apprentissage en or, en rappel (cartes
               connues) en olive ; le rouge signalait à tort les cartes maîtrisées. -->
          <div class="bg-roi" :style="{ width: largeurSegment(indicateurs.nouvelles) }"></div>
          <div class="bg-or" :style="{ width: largeurSegment(indicateurs.apprentissage) }"></div>
          <div class="bg-olive" :style="{ width: largeurSegment(indicateurs.rappel) }"></div>
        </div>
        <p class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-encre-doux m-0">
          <span
            ><span class="inline-block w-2.5 h-2.5 rounded-full bg-roi mr-1" aria-hidden="true"></span
            >{{ indicateurs.nouvelles }} nouvelles</span
          >
          <span
            ><span class="inline-block w-2.5 h-2.5 rounded-full bg-or mr-1" aria-hidden="true"></span
            >{{ indicateurs.apprentissage }} en apprentissage</span
          >
          <span
            ><span class="inline-block w-2.5 h-2.5 rounded-full bg-olive mr-1" aria-hidden="true"></span
            >{{ indicateurs.rappel }} en rappel</span
          >
        </p>
        <p class="text-sm text-encre-doux mt-2 mb-0">
          {{ indicateurs.revisions }} révision{{ indicateurs.revisions > 1 ? 's' : '' }} au total ·
          dernière révision : {{ derniereRevisionLibelle }}
        </p>
      </section>

      <!-- Ligne consciente du mode (revue du mainteneur, 2026-12-30) : elle
           affichait le reste de la file quotidienne y compris en mode ciblé
           avant lancement (« 156 cartes à réviser dans la file » sous le
           bandeau de la sélection) — confusion entre les deux files. Masquée
           en mode ciblé avant lancement (le bandeau dit déjà tout), « restantes
           dans la session ciblée » pendant une session ciblée, « file
           quotidienne » en mode quotidien. -->
      <p
        v-if="sessionFinie || !modeCible || sessionLancee"
        class="mb-4 text-sm text-encre-doux"
        aria-live="polite"
      >
        <template v-if="sessionFinie">Session terminée.</template>
        <template v-else-if="modeCible">{{ restantes }} carte{{ restantes > 1 ? 's' : '' }} restante{{ restantes > 1 ? 's' : '' }} dans la session ciblée.</template>
        <template v-else>{{ restantes }} carte{{ restantes > 1 ? 's' : '' }} à réviser dans la file quotidienne.</template>
      </p>

      <section v-if="sessionFinie && modeCible" aria-labelledby="titre-session-cible" class="mb-6">
        <h2 id="titre-session-cible" class="text-2xl font-bold mb-2">
          Session terminée — {{ fileCible.length }} carte{{ fileCible.length > 1 ? 's' : '' }}
          révisée{{ fileCible.length > 1 ? 's' : '' }}<template v-if="reprises > 0"
            > · {{ reprises }} remise{{ reprises > 1 ? 's' : '' }} en fin de file</template
          >
        </h2>
        <p class="mb-4 text-sm text-encre-doux">
          La mémoire de révision habituelle a été mise à jour ; elle n'a pas été réinitialisée.
        </p>
        <div class="flex flex-wrap gap-2">
          <button
            class="px-4 py-2 bg-roi text-papier rounded-md hover:bg-roi-fonce"
            @click="retourQuotidien"
          >
            Retour à la révision quotidienne
          </button>
          <button
            class="px-4 py-2 rounded-md border border-bordure bg-surface hover:border-roi"
            @click="reviserUneAutreListe"
          >
            Réviser une autre liste
          </button>
        </div>
      </section>

      <section v-else-if="sessionFinie" aria-labelledby="titre-session" class="mb-6">
        <h2 id="titre-session" class="text-2xl font-bold mb-2">Session terminée</h2>
        <p class="mb-4">
          Toutes les cartes de la file ont été traitées. Les prochaines dates de rappel sont calculées
          automatiquement ; revenez plus tard, ou reconstruisez la file ci-dessous.
        </p>
        <button class="px-4 py-2 bg-roi text-papier rounded-md hover:bg-roi-fonce" @click="construireFile">
          Reconstruire la file
        </button>
      </section>

      <section v-else-if="carteActive" aria-labelledby="titre-carte">
        <h2 id="titre-carte" class="sr-only">Carte de révision</h2>

        <div class="bg-surface border border-bordure rounded-lg p-6 mb-4">
          <p class="text-sm text-encre-doux mb-2">Mouvement à se représenter</p>
          <p class="text-2xl font-bold mb-4">{{ carteActive.titre }}</p>
          <p v-if="generiqueSeuleCarte" class="text-sm mb-4">
            <span class="px-2 py-0.5 rounded-full bg-or/10 text-or border border-or/30">Vidéo générale</span>
          </p>

          <button
            v-if="!revelee"
            class="px-4 py-2 bg-roi text-papier rounded-md hover:bg-roi-fonce font-medium"
            @click="revelee = true"
          >
            Révéler
          </button>

          <template v-else>
            <h3 class="font-bold text-lg mb-2">Vidéos</h3>
            <p class="text-sm text-encre-doux mb-2">
              Regardez les vidéos, puis jugez si vous aviez bien en tête le mouvement : notez ensuite avec un des quatre boutons.
            </p>
            <VideoFacade
              v-for="(v, i) in videosCarte"
              :key="v.url"
              :url="v.url"
              :generique="v.generique"
              :variante="v.variantes && v.variantes[0]"
              :titre="carteActive.titre + ' — vidéo ' + (i + 1)"
              :reference="!v.generique && videosCarte.filter((x) => !x.generique)[0] === v"
              :est-variante="Boolean(v.variante)"
            />

            <div class="mt-6">
              <p class="font-medium mb-2">La vidéo correspondait-elle à ce que vous aviez en tête ?</p>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="n in NOTES"
                  :key="n.note"
                  class="px-3 py-2 rounded-md border border-bordure bg-surface hover:border-roi hover:text-roi text-left"
                  :title="n.aide"
                  @click="noterEtAvancer(n.note)"
                >
                  <span class="font-medium">{{ n.label }}</span>
                  <span class="block text-xs text-encre-doux">{{ n.aide }}</span>
                </button>
              </div>
              <p
                v-if="messageNotation"
                class="mt-3 text-sm text-roi"
                role="alert"
              >
                {{ messageNotation }}
              </p>
              <div class="flex flex-wrap gap-2 mt-4">
                <button class="px-3 py-2 rounded-md border border-bordure bg-surface hover:border-roi" @click="passer">
                  Passer sans noter
                </button>
                <button class="px-3 py-2 rounded-md border border-bordure bg-surface hover:border-roi" @click="revoir">
                  Revoir dans cette session
                </button>
                <button
                  v-if="!SIGNALEMENTS_MUTES && !signalement.ouvert"
                  class="px-3 py-2 rounded-md border border-bordure bg-surface hover:border-roi"
                  @click="signalement = { ouvert: true, message: '' }"
                >
                  Signaler un problème
                </button>
              </div>

              <div v-if="!SIGNALEMENTS_MUTES && signalement.ouvert" class="mt-4 p-4 border border-bordure rounded-md bg-papier">
                <label for="message-signalement" class="block text-sm font-medium mb-1">
                  Problème de vidéo (mauvaise vidéo, vidéo manquante, donnée erronée…) — ce signalement ne modifie
                  pas la note.
                </label>
                <textarea id="message-signalement" v-model="signalement.message" rows="3" class="w-full px-3 py-2 border border-bordure rounded-md bg-surface"></textarea>
                <div class="flex gap-2 mt-2">
                  <button class="px-3 py-2 bg-roi text-papier rounded-md hover:bg-roi-fonce" @click="envoyerSignalement">
                    Envoyer le signalement
                  </button>
                  <button class="px-3 py-2 rounded-md border border-bordure bg-surface" @click="signalement = { ouvert: false, message: '' }">
                    Annuler
                  </button>
                </div>
              </div>

              <p
                v-if="!SIGNALEMENTS_MUTES && messageSignalement"
                class="mt-3 text-sm"
                :class="signalementEchoue ? 'text-roi' : 'text-encre-doux'"
                role="status"
              >
                {{ messageSignalement }}
              </p>
            </div>
          </template>
        </div>

        <p class="text-sm text-encre-doux">
          <a :href="carteActive.route" class="underline hover:text-roi">Fiche du mouvement</a>
        </p>
      </section>

      <section aria-labelledby="titre-donnees" class="mt-10">
        <h2 id="titre-donnees" class="text-2xl font-bold mb-3">Mes données</h2>
        <p class="mb-3 text-sm text-encre-doux">
          Exportez ou importez l'ensemble de vos révisions (états de révision, compteurs<template v-if="!SIGNALEMENTS_MUTES">, signalements</template>).<!-- sourdine : compteur masqué avec le canal -->
          <template v-if="!SIGNALEMENTS_MUTES">
            {{ signalements.length }} signalement{{ signalements.length > 1 ? 's' : '' }} enregistré{{ signalements.length > 1 ? 's' : '' }}.
          </template>
        </p>
        <p v-if="messageImport" class="mb-3 text-sm" role="status">{{ messageImport }}</p>
        <p class="mb-3 text-sm">
          Attention : le reset efface <strong>toutes</strong> vos révisions, toutes sélections
          confondues. Cette action est irréversible.
        </p>
        <div class="flex flex-wrap gap-2">
          <button class="px-3 py-2 rounded-md border border-bordure bg-surface hover:border-roi" @click="telechargerExport">
            Exporter (JSON)
          </button>
          <label class="px-3 py-2 rounded-md border border-bordure bg-surface hover:border-roi cursor-pointer">
            Importer (JSON)
            <input type="file" accept="application/json,.json" class="sr-only" @change="surImport" />
          </label>
          <button
            class="px-3 py-2 rounded-md border border-roi/40 text-roi hover:bg-roi/5"
            :aria-expanded="reset.ouvert"
            @click="reset.ouvert = !reset.ouvert; reset.mot = ''"
          >
            Réinitialiser la base de révision
          </button>
        </div>
        <p
          v-if="messageReset"
          class="mb-3 text-sm"
          :class="messageResetEchoue ? 'text-roi' : 'text-encre-doux'"
          role="status"
        >
          {{ messageReset }}
        </p>
        <div v-if="reset.ouvert" class="mt-3 p-4 border border-roi/40 rounded-md bg-papier">
          <p class="text-sm mb-3">
            Cette action efface <strong>toutes</strong> vos révisions (toutes sélections
            confondues) : états FSRS et compteurs. Elle est irréversible.
          </p>
          <div class="flex flex-wrap gap-2 mb-3">
            <button class="px-3 py-2 rounded-md border border-bordure bg-surface hover:border-roi" @click="telechargerExport">
              Exporter d'abord (JSON)
            </button>
          </div>
          <label for="mot-reset" class="block text-sm font-medium mb-1">
            Tapez <code>REINITIALISER</code> pour confirmer :
          </label>
          <input
            id="mot-reset"
            type="text"
            v-model="reset.mot"
            autocomplete="off"
            class="w-full max-w-xs px-3 py-2 border border-bordure rounded-md bg-surface"
          />
          <div class="flex gap-2 mt-2">
            <button
              class="px-3 py-2 bg-roi text-papier rounded-md hover:bg-roi-fonce disabled:opacity-50 disabled:cursor-not-allowed"
              :disabled="!motCorrespond || reset.enCours"
              @click="effacerBase"
            >
              Effacer définitivement
            </button>
            <button class="px-3 py-2 rounded-md border border-bordure bg-surface" @click="reset.ouvert = false; reset.mot = ''">
              Annuler
            </button>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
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
} from '../../lib/ref';
import { NOTES, carteVierge, noter, estDue, serialiser, deserialiser } from './fsrs.js';
import { chargerTout, saverEtat, ajouterSignalement, saverCompteur, exporter, importer } from './stockage.js';
import VideoFacade from './VideoFacade.vue';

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
const messageImport = ref('');

// Révision ciblée (conteneur #35, tranche traçante #37) : sélection venue de
// l'URL (`tout=1` d'abord ; prog/tech/att/sit/src lisibles dès maintenant,
// leur barre de filtres arrive avec #38). La session ne démarre qu'au clic
// sur le bouton de lancement.
const filtres = ref(null);
const sessionLancee = ref(false);
const reprises = ref(0);

const carteActive = computed(() =>
  carteParId.get(file.value[index.value]) ?? null,
);
const totalFile = computed(() =>
  modeCible.value && !sessionLancee.value
    ? fileCible.value.length
    : file.value.length,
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

async function rechargerStockage() {
  const { etats: e, signalements: s, compteurs: c } = await chargerTout();
  etats.value = new Map(e.map((x) => [x.id, x.carte]));
  signalements.value = s;
  compteurs.value = new Map(c.map((x) => [x.id, x]));
}

function construireFile() {
  const maintenant = new Date();
  if (modeCible.value && sessionLancee.value) {
    // File ciblée en cours (ou import en mode ciblé) : la sélection, quelle
    // que soit l'échéance.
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
  reprises.value = 0;
}

// Sorties de l'écran de fin ciblée (spécification, « Écran de fin de session
// ciblée ») : le quotidien efface les filtres ; « une autre liste » revient à
// la barre en gardant la sélection courante.
function retourQuotidien() {
  filtres.value = null;
  sessionLancee.value = false;
  reprises.value = 0;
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
  else if (lue.filtres) filtres.value = lue.filtres;
  construireFile();
  pret.value = true;
  if (window.location.hash === '#donnees-manquantes') onglet.value = 'donnees-manquantes';
});

async function noterEtAvancer(note) {
  const carte = carteActive.value;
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
  avancer();
}

function avancer() {
  revelee.value = false;
  signalement.value = { ouvert: false, message: '' };
  index.value += 1;
  if (index.value >= file.value.length) sessionFinie.value = true;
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
  await ajouterSignalement({
    mouvementId: carteActive.value.id,
    titre: carteActive.value.titre,
    message: signalement.value.message,
  });
  signalements.value = await chargerTout().then((r) => r.signalements);
  signalement.value = { ouvert: false, message: '' };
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
</script>

<template>
  <div>
    <h1 class="text-3xl font-bold mb-2">Réviser</h1>
    <p class="mb-6 text-encre-doux">
      Révision espacée des mouvements « mouvement → vidéo » (algorithme FSRS). Vos notes restent dans ce
      navigateur : aucun compte, aucune synchronisation.
    </p>

    <p v-if="erreur" class="mb-4 p-3 border border-roi/40 bg-roi/5 rounded-md text-roi" role="alert">
      {{ erreur }}
    </p>

    <p v-if="carteUnique" class="mb-4 p-3 border border-or/40 bg-or/5 rounded-md text-sm">
      Mode carte unique ({{ carteUnique }}) : seul ce mouvement est proposé ; la file de révision n'est pas
      modifiée. <a :href="base + 'reviser/'" class="underline">Revenir à la file complète</a>.
    </p>

    <div class="flex gap-2 mb-6" role="tablist" aria-label="Vues de la révision">
      <button
        role="tab"
        :aria-selected="onglet === 'reviser'"
        class="px-4 py-2 rounded-md border"
        :class="onglet === 'reviser' ? 'bg-roi text-white border-roi' : 'bg-white border-bordure'"
        @click="onglet = 'reviser'"
      >
        À réviser ({{ totalFile }})
      </button>
      <button
        role="tab"
        :aria-selected="onglet === 'donnees-manquantes'"
        class="px-4 py-2 rounded-md border"
        :class="onglet === 'donnees-manquantes' ? 'bg-roi text-white border-roi' : 'bg-white border-bordure'"
        @click="onglet = 'donnees-manquantes'"
      >
        Données manquantes ({{ mouvementsSansVideo.length }})
      </button>
    </div>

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
        <button
          v-if="!sessionLancee && !sessionFinie && fileCible.length > 0"
          class="mt-3 px-4 py-2 bg-roi text-white rounded-md hover:bg-roi-fonce font-medium"
          @click="lancerSession"
        >
          Réviser les {{ fileCible.length }} mouvement{{ fileCible.length > 1 ? 's' : '' }}
        </button>
        <p v-else-if="!sessionLancee && !sessionFinie" class="mt-3 text-sm text-roi">
          {{
            exclusionsCible > 0
              ? `Aucun mouvement avec vidéo dans cette sélection (${exclusionsCible} sans vidéo).`
              : 'Aucun mouvement dans cette sélection.'
          }}
        </p>
      </section>

      <p class="mb-4 text-sm text-encre-doux" aria-live="polite">
        <template v-if="sessionFinie">Session terminée.</template>
        <template v-else>{{ restantes }} carte{{ restantes > 1 ? 's' : '' }} à réviser dans la file.</template>
      </p>

      <section v-if="sessionFinie && modeCible" aria-labelledby="titre-session-cible" class="mb-6">
        <h2 id="titre-session-cible" class="text-2xl font-bold mb-2">
          Session terminée — {{ fileCible.length }} carte{{ fileCible.length > 1 ? 's' : '' }}
          révisée{{ fileCible.length > 1 ? 's' : '' }}<template v-if="reprises > 0"
            > · {{ reprises }} remise{{ reprises > 1 ? 's' : '' }} en fin de file</template
          >
        </h2>
        <p class="mb-4 text-sm text-encre-doux">
          La mémoire FSRS habituelle a été mise à jour ; elle n'a pas été réinitialisée.
        </p>
        <div class="flex flex-wrap gap-2">
          <button
            class="px-4 py-2 bg-roi text-white rounded-md hover:bg-roi-fonce"
            @click="retourQuotidien"
          >
            Retour à la révision quotidienne
          </button>
          <button
            class="px-4 py-2 rounded-md border border-bordure bg-white hover:border-roi"
            @click="reviserUneAutreListe"
          >
            Réviser une autre liste
          </button>
        </div>
      </section>

      <section v-else-if="sessionFinie" aria-labelledby="titre-session" class="mb-6">
        <h2 id="titre-session" class="text-2xl font-bold mb-2">Session terminée</h2>
        <p class="mb-4">
          Toutes les cartes de la file ont été traitées. Les prochaines révision sont calculées par FSRS ;
          revenez plus tard, ou réinitialisez la file ci-dessous.
        </p>
        <button class="px-4 py-2 bg-roi text-white rounded-md hover:bg-roi-fonce" @click="construireFile">
          Reconstruire la file
        </button>
      </section>

      <section v-else-if="carteActive" aria-labelledby="titre-carte">
        <h2 id="titre-carte" class="sr-only">Carte de révision</h2>

        <div class="bg-white border border-bordure rounded-lg p-6 mb-4">
          <p class="text-sm text-encre-doux mb-2">Mouvement à se représenter</p>
          <p class="text-2xl font-bold mb-4">{{ carteActive.titre }}</p>
          <p v-if="carteActive.videoGeneriqueSeule" class="text-sm mb-4">
            <span class="px-2 py-0.5 rounded-full bg-or/10 text-or border border-or/30">Vidéo générale</span>
          </p>

          <button
            v-if="!revelee"
            class="px-4 py-2 bg-roi text-white rounded-md hover:bg-roi-fonce font-medium"
            @click="revelee = true"
          >
            Révéler
          </button>

          <template v-else>
            <h3 class="font-bold text-lg mb-2">Vidéos</h3>
            <p class="text-sm text-encre-doux mb-2">
              La vidéo la mieux assortie au mouvement en tête ? Notez ensuite avec un des quatre boutons.
            </p>
            <VideoFacade
              v-for="(v, i) in carteActive.videos"
              :key="v.url"
              :url="v.url"
              :generique="v.generique"
              :variante="v.variantes && v.variantes[0]"
              :titre="carteActive.titre + ' — vidéo ' + (i + 1)"
              :reference="!v.generique && carteActive.videos.filter((x) => !x.generique)[0] === v"
            />

            <div class="mt-6">
              <p class="font-medium mb-2">La vidéo correspondait-elle à ce que vous aviez en tête ?</p>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="n in NOTES"
                  :key="n.note"
                  class="px-3 py-2 rounded-md border border-bordure bg-white hover:border-roi hover:text-roi text-left"
                  :title="n.aide"
                  @click="noterEtAvancer(n.note)"
                >
                  <span class="font-medium">{{ n.label }}</span>
                  <span class="block text-xs text-encre-doux">{{ n.aide }}</span>
                </button>
              </div>
              <div class="flex flex-wrap gap-2 mt-4">
                <button class="px-3 py-2 rounded-md border border-bordure bg-white hover:border-roi" @click="passer">
                  Passer sans noter
                </button>
                <button class="px-3 py-2 rounded-md border border-bordure bg-white hover:border-roi" @click="revoir">
                  Revoir dans cette session
                </button>
                <button
                  v-if="!signalement.ouvert"
                  class="px-3 py-2 rounded-md border border-bordure bg-white hover:border-roi"
                  @click="signalement = { ouvert: true, message: '' }"
                >
                  Signaler un problème
                </button>
              </div>

              <div v-if="signalement.ouvert" class="mt-4 p-4 border border-bordure rounded-md bg-papier">
                <label for="message-signalement" class="block text-sm font-medium mb-1">
                  Problème de vidéo (mauvaise vidéo, vidéo manquante, donnée erronée…) — ce signalement ne modifie
                  pas la note.
                </label>
                <textarea id="message-signalement" v-model="signalement.message" rows="3" class="w-full px-3 py-2 border border-bordure rounded-md bg-white"></textarea>
                <div class="flex gap-2 mt-2">
                  <button class="px-3 py-2 bg-roi text-white rounded-md hover:bg-roi-fonce" @click="envoyerSignalement">
                    Envoyer le signalement
                  </button>
                  <button class="px-3 py-2 rounded-md border border-bordure bg-white" @click="signalement = { ouvert: false, message: '' }">
                    Annuler
                  </button>
                </div>
              </div>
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
          Exportez ou importez l'ensemble de vos révisions (états FSRS, compteurs, signalements).
          {{ signalements.length }} signalement{{ signalements.length > 1 ? 's' : '' }} enregistré{{ signalements.length > 1 ? 's' : '' }}.
        </p>
        <p v-if="messageImport" class="mb-3 text-sm" role="status">{{ messageImport }}</p>
        <div class="flex flex-wrap gap-2">
          <button class="px-3 py-2 rounded-md border border-bordure bg-white hover:border-roi" @click="telechargerExport">
            Exporter (JSON)
          </button>
          <label class="px-3 py-2 rounded-md border border-bordure bg-white hover:border-roi cursor-pointer">
            Importer (JSON)
            <input type="file" accept="application/json,.json" class="sr-only" @change="surImport" />
          </label>
        </div>
      </section>
    </template>
  </div>
</template>
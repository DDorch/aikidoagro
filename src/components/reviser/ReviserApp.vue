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
import { data, titreMouvement, videosDe } from '../../lib/ref';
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

const carteActive = computed(() =>
  carteParId.get(file.value[index.value]) ?? null,
);
const totalFile = computed(() => file.value.length);
const restantes = computed(() => Math.max(file.value.length - index.value, 0));

async function rechargerStockage() {
  const { etats: e, signalements: s, compteurs: c } = await chargerTout();
  etats.value = new Map(e.map((x) => [x.id, x.carte]));
  signalements.value = s;
  compteurs.value = new Map(c.map((x) => [x.id, x]));
}

function construireFile() {
  const maintenant = new Date();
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
  index.value = 0;
  revelee.value = false;
  sessionFinie.value = false;
}

onMounted(async () => {
  try {
    await rechargerStockage();
  } catch (e) {
    erreur.value = 'Stockage local indisponible : ' + e.message;
  }
  const demande = new URLSearchParams(window.location.search).get('carte');
  if (demande && carteParId.has(demande)) carteUnique.value = demande;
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
      <p class="mb-4 text-sm text-encre-doux" aria-live="polite">
        <template v-if="sessionFinie">Session terminée.</template>
        <template v-else>{{ restantes }} carte{{ restantes > 1 ? 's' : '' }} à réviser dans la file.</template>
      </p>

      <section v-if="sessionFinie" aria-labelledby="titre-session" class="mb-6">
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
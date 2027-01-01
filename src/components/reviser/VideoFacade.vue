<script setup>
// Façade vidéo côté révision : le lecteur YouTube est rendu directement,
// sans clic préalable pour y accéder (l'ancienne façade à clic est retirée).
import { computed } from 'vue';
import { idVideo, debutVideo } from '../../lib/ref';

const props = defineProps({
  url: { type: String, required: true },
  generique: { type: Boolean, default: false },
  variante: { type: String, default: null },
  titre: { type: String, default: '' },
  reference: { type: Boolean, default: false },
  estVariante: { type: Boolean, default: false },
});

const id = computed(() => idVideo(props.url));
const debut = computed(() => debutVideo(props.url));
const lienYoutube = computed(
  () => 'https://www.youtube.com/watch?v=' + id.value + (debut.value ? '&t=' + debut.value : ''),
);
const embed = computed(
  () => 'https://www.youtube.com/embed/' + id.value + (debut.value ? '?start=' + debut.value : ''),
);
</script>

<template>
  <figure class="my-3">
    <!-- L'iframe est ENFANT de .video-facade : le CSS global.css
         (.video-facade iframe { width: 100%; aspect-ratio: 16/9 }) la
         dimensionne en pleine largeur. Frère du conteneur, elle rendait
         300×150 par défaut (« toute petite », #41). Le lecteur est rendu
         directement (plus de façade à clic) : la vidéo apparaît sans interaction. -->
    <div class="video-facade bg-encre rounded-lg">
      <iframe
        :src="embed"
        :title="'Vidéo YouTube — ' + titre"
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen
      ></iframe>
    </div>
    <figcaption class="mt-2 flex flex-wrap gap-2 text-sm text-encre-doux items-center">
      <span v-if="reference" class="px-2 py-0.5 rounded-full bg-roi/10 text-roi border border-roi/30">
        Vidéo de référence
      </span>
      <span v-if="generique" class="px-2 py-0.5 rounded-full bg-or/10 text-or border border-or/30">
        Vidéo générale
      </span>
      <span v-if="variante" class="px-2 py-0.5 rounded-full bg-roi/10 text-roi border border-roi/30">
        {{ variante === 'omote' ? 'Omote' : 'Ura' }}
      </span>
      <span v-if="estVariante" class="px-2 py-0.5 rounded-full bg-surface text-encre-doux border border-bordure">
        Variante
      </span>
      <a :href="lienYoutube" target="_blank" rel="noopener noreferrer" class="underline">Lien YouTube</a>
    </figcaption>
  </figure>
</template>
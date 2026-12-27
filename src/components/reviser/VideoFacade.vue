<script setup>
// Façade vidéo côté révision : le lecteur YouTube n'est injecté qu'au clic.
// (Le script global de Base.astro ignore les éléments dans <astro-island>.)
import { ref, computed } from 'vue';
import { idVideo, debutVideo } from '../../lib/ref';

const props = defineProps({
  url: { type: String, required: true },
  generique: { type: Boolean, default: false },
  variante: { type: String, default: null },
  titre: { type: String, default: '' },
  reference: { type: Boolean, default: false },
});

const charge = ref(false);
const id = computed(() => idVideo(props.url));
const debut = computed(() => debutVideo(props.url));
const lienYoutube = computed(
  () => 'https://www.youtube.com/watch?v=' + id.value + (debut.value ? '&t=' + debut.value : ''),
);
const embed = computed(
  () =>
    'https://www.youtube.com/embed/' + id.value + '?autoplay=1' + (debut.value ? '&start=' + debut.value : ''),
);
const labelAria = computed(
  () =>
    'Voir la vidéo « ' +
    props.titre +
    ' » (le lecteur se charge au clic ; sans JavaScript, le lien YouTube s\u2019ouvre)',
);
</script>

<template>
  <figure class="my-3">
    <div v-if="!charge" class="video-facade bg-encre rounded-lg">
      <a
        :href="lienYoutube"
        target="_blank"
        rel="noopener noreferrer"
        class="video-appel"
        :aria-label="labelAria"
        @click.prevent="charge = true"
      >
        <span aria-hidden="true" class="text-3xl">▶</span>
        <span>Voir la vidéo</span>
      </a>
    </div>
    <iframe
      v-else
      :src="embed"
      :title="'Vidéo YouTube — ' + titre"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowfullscreen
    ></iframe>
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
      <a :href="lienYoutube" target="_blank" rel="noopener noreferrer" class="underline">Lien YouTube</a>
    </figcaption>
  </figure>
</template>
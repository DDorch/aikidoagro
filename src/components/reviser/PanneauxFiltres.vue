<script setup>
// Panneaux dépliables de filtres (variante A — un <details> par dimension),
// réutilisés à deux endroits (revue du mainteneur, 2026-12-30) :
//   - la barre de la révision ciblée (mode paramétré dans l'URL) ;
//   - le bloc quotidien « Filtrer la révision » de /reviser/ nu.
// L'état ouvert/fermé vit dans le parent (panneauxOuverts) ; les cases sont
// pilotées par le parent via l'évènement `change`.
const props = defineProps({
  panneaux: { type: Array, required: true },
  filtres: { type: Object, default: null },
  ouverts: { type: Object, default: () => ({}) },
});
const emit = defineEmits(['toggle', 'change']);

function estCoche(cle, valeur) {
  return !!props.filtres?.[cle]?.includes(valeur);
}
</script>

<template>
  <details
    v-for="panneau in panneaux"
    :key="panneau.cle"
    class="mt-3 bg-surface border border-bordure rounded-md"
    :open="ouverts[panneau.cle]"
    @toggle="emit('toggle', panneau.cle, $event.target.open)"
  >
    <summary class="px-3 py-2 cursor-pointer font-medium">{{ panneau.titre }}</summary>
    <div class="px-3 pb-3">
      <template v-if="panneau.groupes">
        <div v-for="groupe in panneau.groupes" :key="groupe.famille" class="mb-2">
          <p class="text-sm font-bold text-encre-doux mb-1">{{ groupe.famille }}</p>
          <label
            v-for="valeur in groupe.valeurs"
            :key="valeur.id"
            class="flex items-center gap-2 py-0.5 cursor-pointer"
          >
            <input
              type="checkbox"
              :checked="estCoche(panneau.cle, valeur.id)"
              @change="emit('change', panneau.cle, valeur.id, $event)"
            />
            <span>{{ valeur.nom }}</span>
            <span class="text-encre-doux text-sm">({{ valeur.nb }})</span>
          </label>
        </div>
      </template>
      <template v-else>
        <label
          v-for="valeur in panneau.valeurs"
          :key="valeur.id"
          class="flex items-center gap-2 py-0.5 cursor-pointer"
        >
          <input
            type="checkbox"
            :checked="estCoche(panneau.cle, valeur.id)"
            @change="emit('change', panneau.cle, valeur.id, $event)"
          />
          <span>{{ valeur.nom }}</span>
          <span class="text-encre-doux text-sm">({{ valeur.nb }})</span>
        </label>
      </template>
    </div>
  </details>
</template>
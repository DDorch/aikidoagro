// Boucle de retour DOM pour les symptômes rapportés par le mainteneur sur la
// page /reviser/ (revue du conteneur #35, 2026-12-30) :
//   (a) /reviser/ nu ne contient aucun bloc de filtres — le mainteneur veut un
//       bloc replié pour pouvoir filtrer depuis cette page ;
//   (b) l'arrivée depuis une page de liste affiche les filtres dépliés (et
//       aucun bouton replier) — corrigé dans 03fe7ae, vérifié ici ;
//   (c) le bouton « Réviser les N mouvements » est supposé « ne rien faire »
//       — vérifié ici qu'il démarre bien la session.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ReviserApp from '../src/components/reviser/ReviserApp.vue';

let wrapper = null;

async function monter(url) {
  window.history.replaceState({}, '', url);
  wrapper = mount(ReviserApp, {
    attachTo: document.body,
    global: { stubs: { VideoFacade: true } },
  });
  // L'île charge son état (IndexedDB) avant de rendre la barre : on attend la
  // fin du chargement plutôt que de deviner un nombre de ticks.
  await vi.waitFor(
    () => {
      if (wrapper.text().includes('Chargement…')) throw new Error('encore en chargement');
    },
    { timeout: 5000 },
  );
  return wrapper;
}

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

describe('page /reviser/ — symptômes du mainteneur (2026-12-30)', () => {
  it('(a) /reviser/ nu : un bloc de filtres replié doit être présent', async () => {
    const w = await monter('/aikidoagro/reviser/');
    // L'onglet « À réviser » est bien là…
    expect(w.text()).toContain('À réviser');
    // …le bloc « Filtrer la révision » existe (correction demandée le
    // 2026-12-30) et arrive replié.
    const bloc = w.find('details');
    expect(bloc.exists(), 'bloc « Filtrer la révision » présent').toBe(true);
    expect(bloc.text()).toContain('Filtrer la révision');
    expect(bloc.attributes('open')).toBeUndefined();
    // Cocher une valeur fait passer la page en mode ciblé : bandeau et
    // bouton de lancement apparaissent.
    await bloc.find('summary').trigger('click');
    const cases = w.findAll('input[type="checkbox"]');
    expect(cases.length).toBeGreaterThan(0);
    await cases[0].setValue(true);
    await flushPromises();
    expect(w.text()).toContain('Révision ciblée —');
    expect(
      w.findAll('button').some((b) => b.text().startsWith('Réviser les')),
    ).toBe(true);
  });

  it('(b) arrivée depuis une page de liste : panneaux minimisés', async () => {
    const w = await monter('/aikidoagro/reviser/?prog=ffaaa-4eme-kyu');
    expect(w.text()).toContain('Révision ciblée —');
    const panneaux = w.findAll('details');
    expect(panneaux.length).toBe(5);
    // Aucun panneau déplié à l'arrivée (correctif 03fe7ae).
    for (const p of panneaux) {
      expect(p.attributes('open')).toBeUndefined();
    }
    // Le repli se fait par le titre du panneau (élément <summary> natif).
    expect(w.find('summary').text()).toContain('Progressions');
  });

  it('(c) le bouton « Réviser les N mouvements » démarre bien la session', async () => {
    // Exemple de la spec : Kote gaeshi en FFAAA 3ème Kyu → 4 mouvements.
    const w = await monter('/aikidoagro/reviser/?tech=kote-gaeshi&prog=ffaaa-3eme-kyu');
    const lancement = w
      .findAll('button')
      .find((b) => b.text().startsWith('Réviser les'));
    expect(lancement, 'bouton de lancement présent').toBeDefined();
    await lancement.trigger('click');
    await flushPromises();
    // Session démarrée : la carte du mouvement est affichée…
    expect(w.text()).toContain('Kote gaeshi');
    // …et le lien « Modifier les filtres » remplace le bouton.
    expect(w.text()).toContain('Modifier les filtres');
  });

  it('régression : la file quotidienne reste affichée sur /reviser/ nu', async () => {
    const w = await monter('/aikidoagro/reviser/');
    expect(w.text()).toMatch(/À réviser \(\d+\)/);
    // Pas de bandeau de révision ciblée sans paramètre de sélection.
    expect(w.text()).not.toContain('Révision ciblée —');
  });
});
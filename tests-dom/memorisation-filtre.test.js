// Mémorisation du filtre de révision (demande du mainteneur, 2027-01-02) :
// la dernière sélection est mémorisée dans le navigateur (localStorage) et
// restaurée à la visite suivante de /reviser/ sans paramètres d'URL ;
// « tout le référentiel », « Effacer tout », « Réinitialiser les filtres » et
// « Retour à la révision quotidienne » effacent la mémoire ; le reset de la
// base de révision la laisse intacte.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ReviserApp from '../src/components/reviser/ReviserApp.vue';

// Source de vérité : src/components/reviser/memorisation.js.
const CLE = 'aikidoagro-filtre-revision';
const SELECTION_VALIDE = { prog: ['ffaaa-3eme-kyu'], tech: ['kote-gaeshi'] };

let wrapper = null;

async function monter(url) {
  window.history.replaceState({}, '', url);
  wrapper = mount(ReviserApp, { attachTo: document.body });
  await vi.waitFor(
    () => {
      if (wrapper.text().includes('Chargement…')) throw new Error('encore en chargement');
    },
    { timeout: 5000 },
  );
  return wrapper;
}

// Bouton dont le texte (mis à plat, chevron des boutons fold/unfold écarté)
// correspond exactement — « Réinitialiser les filtres » (bandeau ciblé) et
// « Réinitialiser la base de révision » cohabitent sur la page ; le texte
// exact les départage.
function bouton(w, texte) {
  return w
    .findAll('button')
    .find((b) => b.text().replace(/^[▸▾]\s*/, '').trim() === texte);
}

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
  localStorage.clear();
});

describe('mémorisation du filtre de révision', () => {
  it('(a) /reviser/ nu sans mémoire : révision quotidienne, pas de bandeau ciblé', async () => {
    const w = await monter('/aikidoagro/reviser/');
    expect(w.text()).toContain('Filtrer la révision');
    expect(w.text()).not.toContain('Révision ciblée —');
    expect(localStorage.getItem(CLE)).toBeNull();
  });

  it('(b) visite nu avec sélection mémorisée : restauration en mode ciblé', async () => {
    localStorage.setItem(CLE, JSON.stringify(SELECTION_VALIDE));
    const w = await monter('/aikidoagro/reviser/');
    expect(w.text()).toContain('Révision ciblée —');
    // La session ciblée démarre dès l'arrivée (décision Q3 amendée) : le
    // bouton de lancement a disparu, la file ciblée est proposée.
    expect(w.text()).toContain('session ciblée');
  });

  it('(c) valeurs mémorisées disparues du référentiel : repli quotidien, mémoire effacée', async () => {
    localStorage.setItem(CLE, JSON.stringify({ prog: ['inconnue'], src: ['Fantome'] }));
    const w = await monter('/aikidoagro/reviser/');
    expect(w.text()).not.toContain('Révision ciblée —');
    expect(w.text()).toContain('Filtrer la révision');
    expect(localStorage.getItem(CLE)).toBeNull();
  });

  it('(d) paramètres d\'URL : ils priment sur la mémoire et la réécrivent', async () => {
    localStorage.setItem(CLE, JSON.stringify(SELECTION_VALIDE));
    const w = await monter('/aikidoagro/reviser/?tech=kote-gaeshi');
    expect(w.text()).toContain('Révision ciblée —');
    expect(w.text()).toContain('Kote gaeshi');
    const memorise = JSON.parse(localStorage.getItem(CLE));
    expect(memorise.tech).toEqual(['kote-gaeshi']);
    expect(memorise.prog).toBeUndefined();
  });

  it('(e) « tout=1 » efface la mémoire (« tout le référentiel » non mémorisable)', async () => {
    localStorage.setItem(CLE, JSON.stringify(SELECTION_VALIDE));
    const w = await monter('/aikidoagro/reviser/?tout=1');
    expect(w.text()).toContain('tout le référentiel');
    expect(localStorage.getItem(CLE)).toBeNull();
  });

  it('(f) cocher une valeur depuis le quotidien mémorise la sélection', async () => {
    const w = await monter('/aikidoagro/reviser/');
    await bouton(w, 'Filtrer la révision').trigger('click');
    const cases = w.findAll('input[type="checkbox"]');
    expect(cases.length).toBeGreaterThan(0);
    await cases[0].setValue(true);
    await flushPromises();
    expect(w.text()).toContain('Révision ciblée —');
    const memorise = JSON.parse(localStorage.getItem(CLE));
    expect(Object.keys(memorise).length).toBe(1);
  });

  it('(g) « Effacer tout » : retour au quotidien et mémoire effacée', async () => {
    const w = await monter('/aikidoagro/reviser/');
    await bouton(w, 'Filtrer la révision').trigger('click');
    await w.findAll('input[type="checkbox"]')[0].setValue(true);
    await flushPromises();
    expect(localStorage.getItem(CLE)).not.toBeNull();
    // Le bloc est déjà déplié (ouvert au clic précédent) : les puces et
    // « Effacer tout » sont là directement.
    await bouton(w, 'Effacer tout').trigger('click');
    await flushPromises();
    expect(w.text()).not.toContain('Révision ciblée —');
    expect(localStorage.getItem(CLE)).toBeNull();
  });

  it('(h) « Réinitialiser les filtres » (bandeau) : sortie toujours visible, mémoire effacée', async () => {
    localStorage.setItem(CLE, JSON.stringify(SELECTION_VALIDE));
    const w = await monter('/aikidoagro/reviser/');
    expect(w.text()).toContain('Réinitialiser les filtres');
    await bouton(w, 'Réinitialiser les filtres').trigger('click');
    await flushPromises();
    expect(w.text()).not.toContain('Révision ciblée —');
    expect(w.text()).toContain('Filtrer la révision');
    expect(localStorage.getItem(CLE)).toBeNull();
  });

  it('(i) le reset de la base de révision laisse le filtre mémorisé intact', async () => {
    localStorage.setItem(CLE, JSON.stringify(SELECTION_VALIDE));
    const w = await monter('/aikidoagro/reviser/');
    await bouton(w, 'Réinitialiser la base de révision').trigger('click');
    await w.get('#mot-reset').setValue('REINITIALISER');
    await bouton(w, 'Effacer définitivement').trigger('click');
    await vi.waitFor(
      () => {
        if (!w.text().includes('Base de révision réinitialisée')) {
          throw new Error('reset pas encore terminé');
        }
      },
      { timeout: 5000 },
    );
    expect(localStorage.getItem(CLE)).toBe(JSON.stringify(SELECTION_VALIDE));
  });
});
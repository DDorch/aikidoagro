// Boucle de retour pour le symptôme du mainteneur (2027-01-01) : sur /reviser/,
// les boutons de notation « À refaire » et « Difficile » ne font plus rien —
// on devrait passer à la carte suivante. Ce test clique chaque bouton de
// notation et attend que la carte affichée change (ou que la session se termine).
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ReviserApp from '../src/components/reviser/ReviserApp.vue';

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

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

async function ouvrirPremiereCarte(w) {
  const reveler = w.findAll('button').find((b) => b.text() === 'Révéler');
  expect(reveler, 'bouton Révéler présent').toBeTruthy();
  await reveler.trigger('click');
  await flushPromises();
  return w.find('p.text-2xl').text();
}

async function noterEtAttendre(w, label) {
  const titreAvant = w.find('p.text-2xl').text();
  const bouton = w.findAll('button').find((b) => b.text().startsWith(label));
  expect(bouton, `bouton « ${label} » présent`).toBeTruthy();
  await bouton.trigger('click');
  await flushPromises();
  // Attendre la sortie de la carte notée : titre suivant ou session terminée.
  await vi.waitFor(
    () => {
      const titre = w.find('p.text-2xl').text();
      const finie = w.text().includes('Session terminée');
      if (titre === titreAvant && !finie) throw new Error(`la carte n'a pas avancé après « ${label} »`);
    },
    { timeout: 3000 },
  );
}

describe('page /reviser/ — les boutons de notation font avancer la carte', () => {
  it('« À refaire » fait passer à la carte suivante', async () => {
    const w = await monter('/aikidoagro/reviser/');
    await ouvrirPremiereCarte(w);
    await noterEtAttendre(w, 'À refaire');
  });

  it('« Difficile » fait passer à la carte suivante', async () => {
    const w = await monter('/aikidoagro/reviser/');
    await ouvrirPremiereCarte(w);
    await noterEtAttendre(w, 'Difficile');
  });

  it('« Correct » fait passer à la carte suivante', async () => {
    const w = await monter('/aikidoagro/reviser/');
    await ouvrirPremiereCarte(w);
    await noterEtAttendre(w, 'Correct');
  });

  it('« Facile » fait passer à la carte suivante', async () => {
    const w = await monter('/aikidoagro/reviser/');
    await ouvrirPremiereCarte(w);
    await noterEtAttendre(w, 'Facile');
  });
});
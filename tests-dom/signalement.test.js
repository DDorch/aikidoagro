// Sourdine du canal signalement (décision du mainteneur, 2027-01-01, issue
// #59) : tout reste en local et n'atteint pas le mainteneur du site — les
// points d'entrée de l'interface sont retirés en attendant une meilleure
// implémentation. Le test garde trois garanties :
//   (1) aucun point d'entrée UI : pas de bouton « Signaler un problème »,
//       pas de mention « signalement » dans « Mes données » ;
//   (2) « Passer sans noter » avance réellement à la carte suivante (le
//       bouton appelait `passer`, fonction jamais définie — clic inerte) ;
//   (3) la couche de stockage reste opérationnelle (magasin `signalements`,
//       export/import) pour la future réactivation.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ReviserApp from '../src/components/reviser/ReviserApp.vue';
import { ajouterSignalement, chargerTout } from '../src/components/reviser/stockage.js';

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

describe('canal signalement — sourdine et couche de stockage', () => {
  it("(1) sourdine : aucun point d'entrée de signalement dans l'interface", async () => {
    const w = await monter('/aikidoagro/reviser/');
    await w.findAll('button').find((b) => b.text() === 'Révéler').trigger('click');
    await flushPromises();
    expect(
      w.findAll('button').some((b) => b.text() === 'Signaler un problème'),
      'bouton de signalement absent',
    ).toBe(false);
    expect(w.find('#message-signalement').exists()).toBe(false);
    // « Mes données » ne mentionne plus les signalements (compteur masqué).
    const donnees = w.find('#titre-donnees').element.parentElement;
    expect(donnees.textContent).not.toMatch(/signalement/i);
  });

  it('(2) « Passer sans noter » avance à la carte suivante sans révéler', async () => {
    const w = await monter('/aikidoagro/reviser/');
    const titreAvant = w.find('p.text-2xl').text();
    await w.findAll('button').find((b) => b.text() === 'Révéler').trigger('click');
    await flushPromises();
    await w.findAll('button').find((b) => b.text() === 'Passer sans noter').trigger('click');
    await flushPromises();
    expect(w.find('p.text-2xl').text()).not.toBe(titreAvant);
    expect(
      w.findAll('button').some((b) => b.text() === 'Révéler'),
      'carte suivante non révélée',
    ).toBe(true);
  });

  it('(3) la couche de stockage reste opérationnelle pour la réactivation', async () => {
    const avant = (await chargerTout()).signalements.length;
    await ajouterSignalement({ mouvementId: 'test-x', titre: 'Test X', message: 'couche de stockage' });
    const apres = (await chargerTout()).signalements;
    expect(apres.length).toBe(avant + 1);
    expect(apres[apres.length - 1].mouvementId).toBe('test-x');
  });
});
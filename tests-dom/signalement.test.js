// Non-régression du canal signalement (diagnostic du 2027-01-01 : « la page
// Réviser affiche toujours 0 signalement enregistré »). Trois garanties :
//   (1) l'envoi met le compteur « Mes données » à jour dans la session et le
//       survit à un rechargement (nouvelle instance de l'île) ;
//   (2) « Passer sans noter » avance réellement à la carte suivante (le bouton
//       appelait `passer`, fonction jamais définie — clic inerte) ;
//   (3) un échec d'écriture IndexedDB affiche un message visible au lieu d'un
//       silence, et un nouvel envoi réussit ensuite.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';

// Injection d'échec contrôlée pour le cas (3) : le reste du magasin reste réel.
let rejeterAjout = false;
vi.mock('../src/components/reviser/stockage.js', async (importOriginal) => {
  const reel = await importOriginal();
  return {
    ...reel,
    ajouterSignalement: (...args) =>
      rejeterAjout
        ? Promise.reject(new DOMException('QuotaExceededError', 'QuotaExceededError'))
        : reel.ajouterSignalement(...args),
  };
});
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
  rejeterAjout = false;
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

// Nombre de signalements affichés par le compteur « Mes données ».
function compteur(w) {
  const m = w.text().match(/(\d+) signalement/);
  return m ? Number(m[1]) : -1;
}

async function ouvrirFormulaire(w) {
  await w.findAll('button').find((b) => b.text() === 'Révéler').trigger('click');
  await flushPromises();
  await w
    .findAll('button')
    .find((b) => b.text() === 'Signaler un problème')
    .trigger('click');
  await flushPromises();
}

describe('canal signalement — compteur, persistance, échec visible', () => {
  it('(1) envoi : compteur mis à jour dans la session puis persisté', async () => {
    const w = await monter('/aikidoagro/reviser/');
    const avant = compteur(w);
    expect(avant).toBeGreaterThanOrEqual(0);

    await ouvrirFormulaire(w);
    await w.find('textarea').setValue('vidéo de test (non-régression)');
    await w
      .findAll('button')
      .find((b) => b.text() === 'Envoyer le signalement')
      .trigger('click');

    // Le compteur bouge dès que l'écriture IndexedDB se conclut.
    await vi.waitFor(() => {
      expect(compteur(w)).toBe(avant + 1);
    });
    // Retour visible de l'envoi, formulaire refermé.
    expect(w.text()).toContain('Signalement enregistré');
    expect(w.find('textarea').exists()).toBe(false);

    // Rechargement complet : le signalement est relu depuis IndexedDB.
    const w2 = await monter('/aikidoagro/reviser/');
    expect(compteur(w2)).toBe(avant + 1);
  });

  it('(2) « Passer sans noter » avance à la carte suivante sans révéler', async () => {
    const w = await monter('/aikidoagro/reviser/');
    const titreAvant = w.find('p.text-2xl').text();
    await w.findAll('button').find((b) => b.text() === 'Révéler').trigger('click');
    await flushPromises();
    await w.findAll('button').find((b) => b.text() === 'Passer sans noter').trigger('click');
    await flushPromises();
    // On est à une autre carte, non révélée (le bouton « Révéler » est de retour).
    expect(w.find('p.text-2xl').text()).not.toBe(titreAvant);
    expect(
      w.findAll('button').some((b) => b.text() === 'Révéler'),
      'carte suivante non révélée',
    ).toBe(true);
  });

  it('(3) échec d’écriture : message visible, compteur intact, nouvel envoi réussi', async () => {
    rejeterAjout = true;
    const w = await monter('/aikidoagro/reviser/');
    const avant = compteur(w);

    await ouvrirFormulaire(w);
    await w.find('textarea').setValue('essai d’échec');
    await w
      .findAll('button')
      .find((b) => b.text() === 'Envoyer le signalement')
      .trigger('click');
    await flushPromises();

    // Échec visible (et non un silence) : message d'erreur, formulaire ouvert,
    // compteur inchangé.
    expect(w.text()).toContain("n'a pas pu être enregistré");
    expect(w.text()).toContain('QuotaExceededError');
    expect(compteur(w)).toBe(avant);
    expect(w.find('textarea').exists()).toBe(true);

    // Nouvelle tentative après remise en service du magasin : succès.
    rejeterAjout = false;
    await w.find('textarea').setValue('essai réussi');
    await w
      .findAll('button')
      .find((b) => b.text() === 'Envoyer le signalement')
      .trigger('click');
    await vi.waitFor(() => {
      expect(compteur(w)).toBe(avant + 1);
    });
    expect(w.text()).toContain('Signalement enregistré');
  });
});
// Boucle de retour — symptôme « les boutons de notation ne fonctionnent plus »
// (rapport du mainteneur, 2027-01-01). Hypothèse : un état FSRS déjà enregistré
// dans IndexedDB fait échouer `noter()` (ts-fsrs lève avant de rendre la carte),
// l'exception non catchée de `noterEtAvancer` tue le clic en silence.
// On graine la base avec des états plausibles, on clique les vrais boutons.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ReviserApp from '../src/components/reviser/ReviserApp.vue';
import { data } from '../src/lib/ref.js';

let wrapper = null;

// Mouvements pourvus d'une vidéo, trois pour avoir des cartes distinctes par
// scénario (la base fake-indexeddb persiste entre les tests du fichier).
const mouvementsAvecVideo = data.mouvements.filter((m) => m.videos.length > 0);

async function viderEtats() {
  const bd = await new Promise((resoudre, rejeter) => {
    const req = indexedDB.open('aikidoagro-revision', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('etats')) db.createObjectStore('etats', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('signalements')) db.createObjectStore('signalements', { keyPath: 'cle', autoIncrement: true });
      if (!db.objectStoreNames.contains('compteurs')) db.createObjectStore('compteurs', { keyPath: 'id' });
    };
    req.onsuccess = () => resoudre(req.result);
    req.onerror = () => rejeter(req.error);
  });
  await new Promise((resoudre, rejeter) => {
    const tx = bd.transaction('etats', 'readwrite');
    tx.objectStore('etats').clear();
    tx.oncomplete = () => resoudre();
    tx.onerror = () => rejeter(tx.error);
  });
  bd.close();
}

async function graineEtat(id, carte) {
  const bd = await new Promise((resoudre, rejeter) => {
    const req = indexedDB.open('aikidoagro-revision', 1);
    req.onsuccess = () => resoudre(req.result);
    req.onerror = () => rejeter(req.error);
  });
  await new Promise((resoudre, rejeter) => {
    const tx = bd.transaction('etats', 'readwrite');
    tx.objectStore('etats').put({ id, carte });
    tx.oncomplete = () => resoudre();
    tx.onerror = () => rejeter(tx.error);
  });
  bd.close();
}

function etatSerialise({ due, lastReview, state, stability = 5.2, difficulty = 5.0 }) {
  return {
    due: due.toISOString(),
    stability,
    difficulty,
    scheduled_days: 7,
    learning_steps: 0,
    reps: 2,
    lapses: 0,
    state,
    last_review: lastReview.toISOString(),
  };
}

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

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

describe('notation avec un état déjà en base', () => {
  it('carte en Review due aujourd\'hui : « Difficile » fait avancer', async () => {
    await viderEtats();
    const m = mouvementsAvecVideo[0];
    // Notée hier, échéance passée : état Review tout à fait normal.
    await graineEtat(m.id, etatSerialise({
      due: new Date(Date.now() - 3600 * 1000),
      lastReview: new Date(Date.now() - 86400 * 1000),
      state: 2,
    }));
    const w = await monter('/aikidoagro/reviser/');
    // La carte grainée (échéance la plus ancienne) doit être proposée en premier.
    expect(w.text()).toContain('Mouvement à se représenter');
    const reveler = w.findAll('button').find((b) => b.text() === 'Révéler');
    expect(reveler, 'bouton Révéler présent').toBeTruthy();
    await reveler.trigger('click');
    await flushPromises();
    const titreAvant = w.find('p.text-2xl').text();
    const bouton = w.findAll('button').find((b) => b.text().startsWith('Difficile'));
    expect(bouton, 'bouton Difficile présent').toBeTruthy();
    await bouton.trigger('click');
    await flushPromises();
    await vi.waitFor(
      () => {
        const titre = w.find('p.text-2xl').text();
        const finie = w.text().includes('Session terminée');
        if (titre === titreAvant && !finie) throw new Error('pas avancé après « Difficile »');
      },
      { timeout: 3000 },
    );
  });

  // Repris le 2027-01-01 (issue #72) : le rognage de `last_review` dans `noter()`
  // (fsrs.js) rend la notation possible — la carte avance, la mémoire est
  // préservée. Ce test verrouille le symptôme du mainteneur « clic inerte ».
  it('carte avec last_review dans le futur (horloge passée en avant) : pas de clic inerte', async () => {
    await viderEtats();
    const m = mouvementsAvecVideo[1];
    // Scénario horloge : la carte a été notée « demain » selon une horloge
    // avancée ; l'horloge est revenue à la normale depuis.
    await graineEtat(m.id, etatSerialise({
      due: new Date(Date.now() - 3600 * 1000),
      lastReview: new Date(Date.now() + 86400 * 1000),
      state: 2,
    }));
    const w = await monter('/aikidoagro/reviser/');
    const reveler = w.findAll('button').find((b) => b.text() === 'Révéler');
    expect(reveler, 'carte proposée présente').toBeTruthy();
    await reveler.trigger('click');
    await flushPromises();
    const titreAvant = w.find('p.text-2xl').text();
    const bouton = w.findAll('button').find((b) => b.text().startsWith('Difficile'));
    expect(bouton, 'bouton Difficile présent').toBeTruthy();
    await bouton.trigger('click');
    await flushPromises();
    // Attendu : la note est acceptée et la carte avance — le rognage de
    // `last_review` (fsrs.js) rend le clic vivant ; avant correctif, le clic
    // était inerte et silencieux (bug du mainteneur, #72). Le chemin réussi
    // traverse IndexedDB (plusieurs tours de boucle) : on attend.
    let avance = false;
    await vi.waitFor(
      () => {
        const titre = w.find('p.text-2xl')?.text();
        avance = titre !== titreAvant || w.text().includes('Session terminée');
        if (!avance) throw new Error('la carte n\'a pas avancé après le clic');
      },
      { timeout: 3000 },
    );
    expect(avance, 'la carte avance : le clic n\'est plus inerte (#72)').toBe(true);
  });

  it('état corrompu (mémoire invalide) : l\'échec de notation est visible, pas de clic inerte', async () => {
    await viderEtats();
    const m = mouvementsAvecVideo[2];
    // État à moitié corrompu : difficulty < 1 avec un état ≠ Nouveau — ts-fsrs
    // lève « Invalid memory state », même après le rognage de last_review.
    await graineEtat(m.id, etatSerialise({
      due: new Date(Date.now() - 3600 * 1000),
      lastReview: new Date(Date.now() - 86400 * 1000),
      state: 2,
      difficulty: 0.5,
    }));
    const w = await monter('/aikidoagro/reviser/');
    const reveler = w.findAll('button').find((b) => b.text() === 'Révéler');
    expect(reveler, 'carte proposée présente').toBeTruthy();
    await reveler.trigger('click');
    await flushPromises();
    const bouton = w.findAll('button').find((b) => b.text().startsWith('Difficile'));
    expect(bouton, 'bouton Difficile présent').toBeTruthy();
    await bouton.trigger('click');
    await flushPromises();
    // Attendu : un message d'échec est AFFICHÉ (le pratiquant sait pourquoi la
    // carte n'avance pas) ; avant correctif, l'exception non catchée de
    // `noterEtAvancer` rendait le clic inerte et silencieux (issue #72).
    let alerte = null;
    await vi.waitFor(
      () => {
        alerte = w.find('[role="alert"]');
        if (!alerte.exists()) throw new Error('pas encore de message d\'échec');
      },
      { timeout: 3000 },
    );
    expect(alerte.text()).toContain('n\'a pas pu être enregistrée');
  });
});
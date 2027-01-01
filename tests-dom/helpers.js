// Harnais partagé des tests DOM de l'île de révision (issue #74).
//
// Trois pièges que ce harnais écarte d'un coup :
//  - le chargement IndexedDB de l'île est asynchrone : `monter` attend la fin
//    du « Chargement… » plutôt que de deviner un nombre de ticks ;
//  - le chemin réussi d'une notation traverse IndexedDB (plusieurs tours de
//    boucle) : vérifier au premier `flushPromises()` donne un FAUX ROUGE —
//    `attendreAvancee` / `attendreMessageEchec` attendent via `vi.waitFor` ;
//  - la forme sérialisée des états (dates → ISO) vit dans `serialiser`
//    (fsrs.js) : la graine d'état y passe, cette conversion n'est pas
//    recopiée dans les tests.
//
// Noms des magasins et keyPath : source de vérité src/components/reviser/
// stockage.js — s'ils changent là, changer `NOM_BD` et les `createObjectStore`
// ici. Les tests de référence : tests-dom/reviser-notage.test.js et
// tests-dom/reviser-notage-etats-seedes.test.js.
import { vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ReviserApp from '../src/components/reviser/ReviserApp.vue';
import { serialiser } from '../src/components/reviser/fsrs.js';

const NOM_BD = 'aikidoagro-revision';

async function ouvrirBD() {
  return new Promise((resoudre, rejeter) => {
    const req = indexedDB.open(NOM_BD, 1);
    req.onupgradeneeded = () => {
      const bd = req.result;
      if (!bd.objectStoreNames.contains('etats')) bd.createObjectStore('etats', { keyPath: 'id' });
      if (!bd.objectStoreNames.contains('signalements')) {
        bd.createObjectStore('signalements', { keyPath: 'cle', autoIncrement: true });
      }
      if (!bd.objectStoreNames.contains('compteurs')) bd.createObjectStore('compteurs', { keyPath: 'id' });
    };
    req.onsuccess = () => resoudre(req.result);
    req.onerror = () => rejeter(req.error);
  });
}

function transaction(bd, magasin, fn) {
  return new Promise((resoudre, rejeter) => {
    const tx = bd.transaction(magasin, 'readwrite');
    fn(tx.objectStore(magasin));
    tx.oncomplete = () => resoudre();
    tx.onerror = () => rejeter(tx.error);
  });
}

// Efface le magasin `etats` (les tests partent d'une mémoire vierge).
export async function viderEtats() {
  const bd = await ouvrirBD();
  try {
    await transaction(bd, 'etats', (mag) => mag.clear());
  } finally {
    bd.close();
  }
}

// Graine un état de révision pour `id`. `carte` est un objet brut avec dates
// (`due`, `last_review` en Date, `state` numérique…) : le vrai `serialiser`
// de fsrs.js le convertit en forme IndexedDB.
export async function graineEtat(id, carte) {
  const bd = await ouvrirBD();
  try {
    await transaction(bd, 'etats', (mag) => mag.put({ id, carte: serialiser(carte) }));
  } finally {
    bd.close();
  }
}

// Monte l'île et attend la fin du chargement de l'état (IndexedDB).
export async function monter(url) {
  window.history.replaceState({}, '', url);
  const wrapper = mount(ReviserApp, { attachTo: document.body });
  await vi.waitFor(
    () => {
      if (wrapper.text().includes('Chargement…')) throw new Error('encore en chargement');
    },
    { timeout: 5000 },
  );
  return wrapper;
}

// Clique « Révéler » (la face mouvement) et attend le rendu.
export async function reveler(wrapper) {
  const bouton = wrapper.findAll('button').find((b) => b.text() === 'Révéler');
  if (!bouton) throw new Error('bouton « Révéler » absent — la carte est-elle déjà révélée ?');
  await bouton.trigger('click');
  await flushPromises();
}

// Clique le bouton de notation dont le texte commence par `label`
// (« À refaire », « Difficile », « Correct », « Facile »).
export async function noter(wrapper, label) {
  const bouton = wrapper.findAll('button').find((b) => b.text().startsWith(label));
  if (!bouton) throw new Error(`bouton « ${label} » absent`);
  await bouton.trigger('click');
  await flushPromises();
}

// Attend que la carte affichée change (ou que la session se termine) — le
// chemin réussi traverse IndexedDB, d'où `vi.waitFor` et non un tick unique.
export async function attendreAvancee(wrapper, titreAvant, timeout = 3000) {
  await vi.waitFor(
    () => {
      const titre = wrapper.find('p.text-2xl').text();
      const finie = wrapper.text().includes('Session terminée');
      if (titre === titreAvant && !finie) {
        throw new Error('la carte n\'a pas avancé après la notation');
      }
    },
    { timeout },
  );
}

// Attend le message d'échec de notation (role="alert" contenant `fragment`) —
// le symptôme « clic inerte silencieux » de l'issue #72 est exactement son
// absence : ce helper ne se résout que si l'échec est devenu visible.
export async function attendreMessageEchec(wrapper, fragment, timeout = 3000) {
  await vi.waitFor(
    () => {
      const alertes = wrapper.findAll('[role="alert"]');
      if (!alertes.some((a) => a.text().includes(fragment))) {
        throw new Error(`pas de message d'échec contenant « ${fragment} »`);
      }
    },
    { timeout },
  );
}
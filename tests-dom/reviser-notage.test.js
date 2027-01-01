// Boucle de retour pour le symptôme du mainteneur sur la page /reviser/
// (issue #72) : les quatre boutons de notation font passer à la carte
// suivante. File neuve, vraie base IndexedDB (fake-indexeddb), vrais clics.
// Harnais partagé : tests-dom/helpers.js (issue #74).
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach } from 'vitest';
import { monter, reveler, noter, attendreAvancee } from './helpers.js';

let wrapper = null;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

describe('page /reviser/ — les boutons de notation font avancer la carte', () => {
  for (const label of ['À refaire', 'Difficile', 'Correct', 'Facile']) {
    it(`« ${label} » fait passer à la carte suivante`, async () => {
      const w = await monter('/aikidoagro/reviser/');
      wrapper = w;
      await reveler(w);
      const titreAvant = w.find('p.text-2xl').text();
      await noter(w, label);
      await attendreAvancee(w, titreAvant);
    });
  }
});
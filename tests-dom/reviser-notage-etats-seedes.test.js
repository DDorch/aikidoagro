// Boucle de retour — symptômes rapportés par le mainteneur sur /reviser/ avec
// un état de révision DÉJÀ en base (issue #72) :
//   1. carte en Review normale : « Difficile » fait avancer ;
//   2. carte avec `last_review` dans le futur (horloge passée en avant entre
//      deux sessions) : le rognage de fsrs.js rend le clic vivant — la carte
//      avance (avant correctif : clic inerte silencieux, rejet non géré) ;
//   3. état corrompu (difficulty < 1, état ≠ Nouveau) : ts-fsrs lève toujours —
//      le message d'échec doit être AFFICHÉ, jamais le silence.
// Harnais partagé : tests-dom/helpers.js (issue #74).
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach } from 'vitest';
import { data } from '../src/lib/ref.js';
import {
  monter,
  viderEtats,
  graineEtat,
  reveler,
  noter,
  attendreAvancee,
  attendreMessageEchec,
} from './helpers.js';

let wrapper = null;

// Mouvements pourvus d'une vidéo, trois pour avoir des cartes distinctes par
// scénario (la base fake-indexeddb persiste entre les tests du fichier).
const mouvementsAvecVideo = data.mouvements.filter((m) => m.videos.length > 0);

// Objet brut → le vrai `serialiser` (fsrs.js) produit la forme IndexedDB.
function etat({ heuresEcheance, heuresRevision, state, stability = 5.2, difficulty = 5.0 }) {
  return {
    due: new Date(Date.now() + heuresEcheance * 3600e3),
    stability,
    difficulty,
    scheduled_days: 7,
    learning_steps: 0,
    reps: 2,
    lapses: 0,
    state,
    last_review: new Date(Date.now() + heuresRevision * 3600e3),
  };
}

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

describe('notation avec un état déjà en base', () => {
  it('carte en Review due aujourd\'hui : « Difficile » fait avancer', async () => {
    await viderEtats();
    const m = mouvementsAvecVideo[0];
    // Notée il y a un jour, échéance passée d'une heure : état Review normal.
    await graineEtat(m.id, etat({ heuresEcheance: -1, heuresRevision: -24, state: 2 }));
    const w = await monter('/aikidoagro/reviser/');
      wrapper = w;
    // La carte grainée (échéance la plus ancienne) est proposée en premier.
    expect(w.text()).toContain('Mouvement à se représenter');
    await reveler(w);
    const titreAvant = w.find('p.text-2xl').text();
    await noter(w, 'Difficile');
    await attendreAvancee(w, titreAvant);
  });

  it('carte avec last_review dans le futur (horloge passée en avant) : le clic fait avancer', async () => {
    await viderEtats();
    const m = mouvementsAvecVideo[1];
    // Scénario horloge : la carte a été notée « demain » selon une horloge
    // avancée ; l'horloge est revenue à la normale depuis. Avant correctif,
    // ts-fsrs levait « Invalid delta_t » et le clic mourait en silence.
    await graineEtat(m.id, etat({ heuresEcheance: -1, heuresRevision: 24, state: 2 }));
    const w = await monter('/aikidoagro/reviser/');
      wrapper = w;
    await reveler(w);
    const titreAvant = w.find('p.text-2xl').text();
    await noter(w, 'Difficile');
    await attendreAvancee(w, titreAvant);
  });

  it('état corrompu (mémoire invalide) : l\'échec de notation est visible, pas de clic inerte', async () => {
    await viderEtats();
    const m = mouvementsAvecVideo[2];
    // État à moitié corrompu : difficulty < 1 avec un état ≠ Nouveau — ts-fsrs
    // lève « Invalid memory state », même après le rognage de last_review.
    await graineEtat(m.id, etat({ heuresEcheance: -1, heuresRevision: -24, state: 2, difficulty: 0.5 }));
    const w = await monter('/aikidoagro/reviser/');
      wrapper = w;
    await reveler(w);
    await noter(w, 'Difficile');
    await attendreMessageEchec(w, "n'a pas pu être enregistrée");
  });
});
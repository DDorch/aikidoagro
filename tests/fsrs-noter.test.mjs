// Seam unitaire de `noter()` (src/components/reviser/fsrs.js) — issue #72.
// Un état de révision enregistré avec une `last_review` postérieure à l'horloge
// courante (horloge système qui avait avancé entre deux sessions) ne doit pas
// tuer la notation : ts-fsrs v6 lève `Invalid delta_t` sur un delta négatif.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { noter } from '../src/components/reviser/fsrs.js';
import { Rating } from 'ts-fsrs';

test('noter accepte une carte dont la last_review est dans le futur sans lever', () => {
  const demain = new Date(Date.now() + 86400000);
  // État Review plausible (mémoire valide) mais horodatée « demain ».
  const carte = {
    due: new Date(Date.now() - 3600000),
    stability: 5.2,
    difficulty: 5,
    scheduled_days: 7,
    learning_steps: 0,
    reps: 2,
    lapses: 0,
    state: 2,
    last_review: demain,
  };
  // Avant correctif : FSRSValidationError « Invalid delta_t "-1" » — le clic
  // de notation mourait en silence (diagnostic 2027-01-01, issue #72).
  const { card } = noter(carte, Rating.Hard, new Date());
  assert.ok(card, 'une carte est rendue');
  assert.ok(card.due instanceof Date, 'la carte rendue a une échéance exploitable');
  assert.equal(card.reps, 3, 'la mémoire est traitée, pas réinitialisée (Q3)');
});

test('noter laisse intact le chemin normal (last_review dans le passé)', () => {
  const hier = new Date(Date.now() - 86400000);
  const carte = {
    due: new Date(Date.now() - 3600000),
    stability: 5.2,
    difficulty: 5,
    scheduled_days: 7,
    learning_steps: 0,
    reps: 2,
    lapses: 0,
    state: 2,
    last_review: hier,
  };
  const { card } = noter(carte, Rating.Good, new Date());
  assert.ok(card, 'une carte est rendue');
  assert.equal(card.reps, 3);
});
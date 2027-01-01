// Banc de tests des indicateurs du tableau de bord (spécification issue #67,
// carte #60) — module pur, aucune dépendance DOM. Miroir du banc de la
// sélection (ref.test.mjs) : les derniers cas recalent les chiffres sur le
// référentiel réel (data/referentiel.json).
//
// Exécution : `npm test` (node --test, aucune dépendance ajoutée).

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { calculerIndicateurs } from '../src/lib/etat-revision.js';
import { selectionRevision } from '../src/lib/selection.js';

const data = JSON.parse(
  readFileSync(new URL('../data/referentiel.json', import.meta.url), 'utf8'),
);

const maintenant = new Date('2027-01-01T12:00:00Z');
// Carte FSRS sérialisée (cf. fsrs.js) : due/last_review en chaînes ISO.
const carte = (due, state, lastReview) => ({
  due,
  state,
  last_review: lastReview ?? null,
});

test('sélection vide : tout à zéro', () => {
  const r = calculerIndicateurs({
    ids: [],
    etats: new Map(),
    compteurs: new Map(),
    maintenant,
  });
  assert.deepEqual(r, {
    aReviser: 0,
    nouvelles: 0,
    apprentissage: 0,
    rappel: 0,
    suivies: 0,
    revisions: 0,
    derniereRevision: null,
  });
});

test('base neuve : aucune carte avec état — tout est nouvelle et à réviser', () => {
  const r = calculerIndicateurs({
    ids: ['a', 'b', 'c'],
    etats: new Map(),
    compteurs: new Map(),
    maintenant,
  });
  assert.equal(r.suivies, 3);
  assert.equal(r.aReviser, 3, 'jamais révisée = traitée maintenant');
  assert.equal(r.nouvelles, 3);
  assert.equal(r.revisions, 0);
  assert.equal(r.derniereRevision, null);
});

test('répartition : les quatre états FSRS tombent dans les trois casiers', () => {
  const ids = ['n', 'l', 'r', 're'];
  const etats = new Map([
    ['n', carte('2027-06-01T00:00:00Z', 0, '2027-01-01T10:00:00Z')], // New
    ['l', carte('2027-01-01T00:00:00Z', 1, '2027-01-01T10:00:00Z')], // Learning
    ['r', carte('2027-06-01T00:00:00Z', 2, '2027-01-02T10:00:00Z')], // Review
    ['re', carte('2027-01-01T00:00:00Z', 3, '2026-12-01T10:00:00Z')], // Relearning
  ]);
  const r = calculerIndicateurs({ ids, etats, compteurs: new Map(), maintenant });
  assert.equal(r.nouvelles, 1);
  assert.equal(r.apprentissage, 2, 'Learning + Relearning');
  assert.equal(r.rappel, 1);
  assert.equal(r.derniereRevision, '2027-01-02T10:00:00Z', 'la plus récente');
});

test('à réviser : échéance arrivée (ou jamais révisée) ; future exclue', () => {
  const ids = ['passe', 'future', 'jamais'];
  const etats = new Map([
    ['passe', carte('2026-12-31T23:59:59Z', 2, null)],
    ['future', carte('2027-01-02T00:00:00Z', 2, null)],
  ]);
  const r = calculerIndicateurs({ ids, etats, compteurs: new Map(), maintenant });
  assert.equal(r.aReviser, 2, 'ééchue + jamais révisée, la future non');
  assert.equal(r.nouvelles, 1, 'jamais révisée = casier nouvelles');
});

test('révisions : somme des compteurs sur la sélection, compteur absent = 0', () => {
  const compteurs = new Map([
    ['a', { revues: 5 }],
    ['b', { revues: 2 }],
  ]);
  const r = calculerIndicateurs({
    ids: ['a', 'b', 'c'],
    etats: new Map(),
    compteurs,
    maintenant,
  });
  assert.equal(r.revisions, 7);
});

test('dernière révision : hors sélection, un état ne fuite pas', () => {
  const etats = new Map([
    ['a', carte('2027-06-01T00:00:00Z', 2, '2026-05-05T08:00:00Z')],
    ['b', carte('2027-06-01T00:00:00Z', 2, '2027-07-07T08:00:00Z')],
  ]);
  const r = calculerIndicateurs({ ids: ['a'], etats, compteurs: new Map(), maintenant });
  assert.equal(r.derniereRevision, '2026-05-05T08:00:00Z', "b n'est pas dans la sélection");
});

test('référentiel réel : base neuve sur une sélection = nombre de cibles', () => {
  const { cibles } = selectionRevision(data, { prog: ['ffaaa-5eme-kyu'] });
  const ids = cibles.map((m) => m.id);
  assert.ok(ids.length > 0, 'la sélection FFAAA 5ème kyu porte des mouvements');
  const r = calculerIndicateurs({
    ids,
    etats: new Map(),
    compteurs: new Map(),
    maintenant,
  });
  assert.equal(r.suivies, ids.length);
  assert.equal(r.aReviser, ids.length);
  assert.equal(r.nouvelles, ids.length);
  assert.equal(r.rappel, 0);
});

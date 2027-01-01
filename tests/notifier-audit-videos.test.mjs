// Banc de tests du notification d'audit vidéo (scripts/notifier-audit-videos.mjs).
// Les fonctions testées sont pures : aucune requête GitHub ici — le pilotage
// `gh` lui-même se teste via l'action planifiée (workflow_dispatch).
//
// Exécution : `npm test` (node --test, aucune dépendance ajoutée).

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  TITRE_ISSUE,
  MARQUEUR_DEBUT,
  MARQUEUR_FIN,
  construireSnapshot,
  extraireSnapshot,
  mettreAJourSnapshot,
  comparerSnapshots,
  conseil,
  redigerConstat,
  construireCorps,
  redigerCommentaireComparatif,
} from '../scripts/notifier-audit-videos.mjs';

const E1 = { id: 'aaaa', http: 403, classe: 'indisponible', mouvements: ['21'], sources: ['x'] };
const E2 = { id: 'bbbb', http: 401, classe: 'non-integrable', mouvements: ['66', '104'], sources: ['y', 'z'] };

test('construireSnapshot : normalise et trie par identifiant', () => {
  const s = construireSnapshot([E2, E1]);
  assert.deepEqual(s.echecs.map((e) => e.id), ['aaaa', 'bbbb']);
  assert.deepEqual(s.echecs[1].mouvements, ['104', '66']);
  assert.deepEqual(s.echecs[1].sources, ['y', 'z']);
  assert.ok(typeof s.date === 'string');
});

test('extraireSnapshot : retrouve l\'instantané entre marqueurs', () => {
  const corps = construireCorps(construireSnapshot([E1, E2]));
  const s = extraireSnapshot(corps);
  assert.deepEqual(s.echecs.map((e) => e.id), ['aaaa', 'bbbb']);
  assert.equal(s.echecs[0].http, 403);
});

test('extraireSnapshot : null si marqueurs absents, JSON cassé ou forme invalide', () => {
  assert.equal(extraireSnapshot('aucun marqueur'), null);
  assert.equal(extraireSnapshot(undefined), null);
  const casse = MARQUEUR_DEBUT + '\n```json\n{pas du json\n```\n' + MARQUEUR_FIN;
  assert.equal(extraireSnapshot(casse), null);
  const mauvaiseForme = MARQUEUR_DEBUT + '\n```json\n{"date": "x"}\n```\n' + MARQUEUR_FIN;
  assert.equal(extraireSnapshot(mauvaiseForme), null); // pas de champ echecs
});

test('mettreAJourSnapshot : remplace entre marqueurs, préserve le reste', () => {
  const avant = 'texte du mainteneur\n\n' + construireCorps(construireSnapshot([E1])) + '\ntexte final';
  const apres = mettreAJourSnapshot(avant, construireSnapshot([E1, E2]));
  assert.ok(apres.startsWith('texte du mainteneur'));
  assert.ok(apres.endsWith('texte final')); // le texte hors marqueurs est préservé
  const s = extraireSnapshot(apres);
  assert.deepEqual(s.echecs.map((e) => e.id), ['aaaa', 'bbbb']);
});

test('mettreAJourSnapshot : sans marqueurs, ajoute le bloc en fin de corps', () => {
  const corps = mettreAJourSnapshot('corps existant', construireSnapshot([E1]));
  assert.ok(corps.startsWith('corps existant'));
  assert.deepEqual(extraireSnapshot(corps).echecs.map((e) => e.id), ['aaaa']);
});

test('comparerSnapshots : nouvelles, disparues et changements d\'état', () => {
  const precedent = { echecs: [E1, E2] };
  const courant = { echecs: [E1, { ...E2, http: 403, classe: 'indisponible' }, { id: 'cccc', http: 404, classe: 'absente', mouvements: [], sources: [] }] };
  const diff = comparerSnapshots(precedent, courant);
  assert.deepEqual(diff.nouvelles.map((e) => e.id), ['cccc']);
  assert.deepEqual(diff.disparues, []);
  assert.deepEqual(diff.changements.map((e) => e.id), ['bbbb']); // 401 → 403

  const diff2 = comparerSnapshots(precedent, { echecs: [] });
  assert.equal(diff2.nouvelles.length, 0);
  assert.deepEqual(diff2.disparues.map((e) => e.id), ['aaaa', 'bbbb']);

  const diff3 = comparerSnapshots(null, courant);
  assert.deepEqual(diff3.nouvelles.map((e) => e.id), ['aaaa', 'bbbb', 'cccc']);
  assert.deepEqual(diff3.disparues, []);
});

test('conseil : rétrogradation si plusieurs vidéos, remplacement si seule', () => {
  assert.match(conseil('21', 4), /rétrograder en fin de liste ou remplacer/);
  assert.match(conseil('104', 1), /seule vidéo du mouvement : à remplacer/);
  assert.match(conseil('999', 0), /aucune vidéo au référentiel/);
});

test('redigerConstat : une ligne par échec avec conseils et sources', () => {
  const md = redigerConstat({ echecs: [E1, E2], aVerifiers: ['dddd'], anomalies: [] },
    new Map([['21', 3], ['66', 3], ['104', 0]]));
  assert.match(md, /`aaaa` — HTTP 403 indisponible — mv 21 \(3 vidéos : rétrograder/);
  assert.match(md, /mv 104 \(aucune vidéo au référentiel/);
  assert.match(md, /source : y, z/);
  assert.match(md, /1 vidéo\(s\) non conclue\(s\).*dddd/);
});

test('redigerConstat : URL non YouTube remontée en anomaly', () => {
  const md = redigerConstat({ echecs: [], anomalies: ['https://example.com/v'] }, new Map());
  assert.match(md, /URL non YouTube.*example\.com/);
});

test('construireCorps : présentation + instantané relisible', () => {
  const corps = construireCorps(construireSnapshot([E1]));
  assert.ok(corps.includes(TITRE_ISSUE) || corps.includes('Audit vidéo YouTube'));
  assert.ok(corps.includes('ticket #11'));
  assert.ok(corps.includes(MARQUEUR_DEBUT) && corps.includes(MARQUEUR_FIN));
  assert.deepEqual(extraireSnapshot(corps).echecs.map((e) => e.id), ['aaaa']);
});

test('redigerCommentaireComparatif : sections vides tues', () => {
  const vide = redigerCommentaireComparatif({ nouvelles: [], disparues: [], changements: [] }, '2027-01-01T06:00:00.000Z');
  assert.equal(vide, '');

  const plein = redigerCommentaireComparatif(
    { nouvelles: [E1], disparues: [E2], changements: [] },
    '2027-01-08T06:00:00.000Z',
  );
  assert.match(plein, /Audit vidéo du 2027-01-08/);
  assert.match(plein, /Nouvelles vidéos en échec \(1\)/);
  assert.match(plein, /Devenues saines, retirées ou remplacées \(1\)/);
  assert.doesNotMatch(plein, /Changements d'état/);
  assert.match(plein, /L'instantané de l'issue a été mis à jour/);
});
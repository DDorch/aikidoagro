// Banc de tests des données du glossaire public (spec
// docs/glossaire/specification-page-glossaire.md, § Termes de grades —
// issue #51, canonique FFAAA).
//
// Couture testée : data/glossaire.json lui-même — la définition canonique
// d'une entrée ne doit pas reprendre les formulations de divergence ; les
// nuances des autres sources du corpus vivent dans divergences[].
//
// Exécution : `npm test` (node --test), comme tests/ref.test.mjs.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const glossaire = JSON.parse(readFileSync(resolve(RACINE, 'data/glossaire.json'), 'utf8'));

const terme = (id) => glossaire.termes.find((t) => t.id === id);
const sansAccents = (s) => String(s ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase();

test('nidan : la définition canonique est le délai FFAAA « 2 ans », sans la nuance FFH', () => {
  const nidan = terme('nidan');
  assert.ok(nidan, 'entrée nidan absente');
  const def = sansAccents(nidan.definition);
  assert.match(def, /2 ans/, 'nidan : le délai canonique FFAAA « 2 ans » doit figurer dans la définition');
  // « 2 ans après 1er dan » est la nuance FFH (issue #51 §4) : elle ne doit
  // PAS être absorbée par la définition canonique, qui s'arrête à « 2 ans »
  // (rien d'inventé au-delà du canonique FFAAA).
  assert.ok(!def.includes('1er dan'),
    'nidan : la définition canonique ne doit pas reprendre la formulation FFH « 2 ans après 1er dan »');
  assert.ok(!def.includes('session a session'),
    'nidan : la définition canonique ne doit pas reprendre la formulation du guide actuel « 2 ans session à session »');
});

test('nidan : les formulations FFH et guide actuel restent en divergences', () => {
  const nidan = terme('nidan');
  const textes = nidan.divergences.map((d) => sansAccents(d.texte));
  assert.ok(textes.some((t) => t.includes('2 ans apres 1er dan')),
    'nidan : la nuance FFH « 2 ans après 1er dan » doit rester signalée en divergence');
  assert.ok(textes.some((t) => t.includes('session a session')),
    'nidan : la nuance guide actuel « 2 ans session à session » doit rester signalée en divergence');
  assert.ok(nidan.divergences.some((d) => sansAccents(d.source).includes('asu')),
    'nidan : la divergence ASU (30 mois + ~400 h) doit rester signalée');
});

test('shodan : délai canonique FFAAA « 12 mois après le 1er kyu », divergences ASU/AFA', () => {
  const shodan = terme('shodan');
  assert.ok(shodan, 'entrée shodan absente');
  const def = sansAccents(shodan.definition);
  assert.match(def, /12 mois apres le 1er kyu/,
    'shodan : le délai canonique FFAAA « 12 mois après le 1er kyu » doit figurer dans la définition');
  const sources = shodan.divergences.map((d) => sansAccents(d.source)).join(' ');
  assert.match(sansAccents(sources), /asu/, 'shodan : divergence ASU à signaler');
  assert.match(sansAccents(sources), /afa/, 'shodan : divergence AFA à signaler');
});
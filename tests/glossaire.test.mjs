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
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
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

// --- Citations : registre meta.sources et références de divergences ------------
//
// Couture testée : le script scripts/validate-glossaire.mjs, lancé sur une
// copie de data/glossaire.json mutée par un fixture (le script accepte un
// chemin en argument). Chaque divergences[].source doit être une référence
// descriptive autorisée ou une liste de références « CODE » / « CODE p. N »
// dont les codes appartiennent au registre meta.sources — qui doit couvrir
// exactement les 16 fichiers du corpus.

const VALIDEUR = resolve(RACINE, 'scripts/validate-glossaire.mjs');

// Lance le valideur sur une copie de data/glossaire.json mutée par `muter`.
// Retourne { code, sortie } — code 0 si la validation réussit.
const valideSurFixture = (muter) => {
  const copie = JSON.parse(readFileSync(resolve(RACINE, 'data/glossaire.json'), 'utf8'));
  muter(copie, copie.termes.find((t) => (t.divergences ?? []).length > 0));
  const repertoire = mkdtempSync(resolve(tmpdir(), 'glossaire-valideur-'));
  const chemin = resolve(repertoire, 'glossaire.json');
  writeFileSync(chemin, JSON.stringify(copie, null, 2), 'utf8');
  try {
    const sortie = execFileSync(process.execPath, [VALIDEUR, chemin], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { code: 0, sortie };
  } catch (e) {
    return { code: e.status ?? 1, sortie: String(e.stdout ?? '') + String(e.stderr ?? '') };
  } finally {
    rmSync(repertoire, { recursive: true, force: true });
  }
};

test('valideur : les données du glossaire passent la validation (références conformes)', () => {
  const { code, sortie } = valideSurFixture(() => {});
  assert.equal(code, 0, 'la validation doit réussir sur data/glossaire.json :\n' + sortie);
});

test('valideur : une référence de divergence hors registre fait échouer la validation', () => {
  // « AIS » est un code historique remplacé par « AAA » : le valideur doit
  // le rejeter, en citant la chaîne fautive.
  const { code, sortie } = valideSurFixture((copie, entite) => {
    entite.divergences[0].source = 'AIS';
  });
  assert.notEqual(code, 0, 'une source non conforme doit faire échouer la validation');
  assert.match(sortie, /AIS/, 'le bilan doit citer la chaîne fautive « AIS »');
});

test('valideur : un code inconnu du registre fait échouer la validation', () => {
  const { code, sortie } = valideSurFixture((copie, entite) => {
    entite.divergences[0].source = 'ZZZ p. 4';
  });
  assert.notEqual(code, 0, 'un code hors registre doit faire échouer la validation');
  assert.match(sortie, /ZZZ/, 'le bilan doit citer la chaîne fautive « ZZZ p. 4 »');
});

test('valideur : le registre doit couvrir exactement les 16 fichiers du corpus', () => {
  // Clé du registre retirée : la validation doit échouer et signaler le
  // fichier manquant (et les codes devenus inconnus).
  const { code, sortie } = valideSurFixture((copie) => {
    const fichier = Object.keys(copie.meta.sources).find((f) => f.endsWith('asuhandbook.pdf'));
    delete copie.meta.sources[fichier];
  });
  assert.notEqual(code, 0, 'un registre incomplet doit faire échouer la validation');
  assert.match(sortie, /asuhandbook\.pdf/, 'le bilan doit signaler le fichier du registre manquant');
});

test('valideur : les références conformes et descriptives sont acceptées', () => {
  // Chaque forme autorisée, posée sur une divergence existante : code seul,
  // code avec page, liste à virgule, liste à point-virgule, référence
  // descriptive du corpus.
  const formes = ['AAA', 'AAA p. 23', 'AFA, FFAB', 'AFA p. 6 ; PIN p. 3', 'corpus',
    'autres sources du corpus', 'sources françaises du corpus'];
  for (const forme of formes) {
    const { code, sortie } = valideSurFixture((copie, entite) => {
      entite.divergences[0].source = forme;
    });
    assert.equal(code, 0, `la forme « ${forme} » doit être acceptée :\n${sortie}`);
  }
});
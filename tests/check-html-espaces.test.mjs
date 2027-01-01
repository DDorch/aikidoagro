// Tests du garde-fou espaces HTML (scripts/check-html-espaces.mjs).
// Seam : la fonction pure detecterEspaces(texte) — le CLI (parcours de
// dossier, codes de sortie) n'est pas testé, comme pour verifier-videos.mjs.
// Les attendus viennent des cas réels de la purge « textes IA » (carte #68) :
// l'ancre YouTube multi-lignes rendait l'espace avant la parenthèse cliquable.
//
// Exécution : `npm test` (node --test, aucune dépendance ajoutée).

import test from 'node:test';
import assert from 'node:assert/strict';

import { detecterEspaces } from '../scripts/check-html-espaces.mjs';

// Le cas réel de la purge « textes IA » : ancre multi-lignes autour du lien
// YouTube de l'accueil — les deux blancs internes étaient devenus cliquables.
const htmlPlaylistMultiLignes =
  '<p>Playlist : <a href="https://x">\n  Aïkido Agro sur YouTube\n</a>.</p>';

test('blanc en début d\'ancre suivie de texte : espace cliquable parasite', () => {
  const motifs = detecterEspaces(htmlPlaylistMultiLignes);
  assert.ok(
    motifs.some((m) => m.nom === 'ancre+texte (blanc en début)'),
    'le blanc entre l\'ouverture de l\'ancre et le texte doit être signalé',
  );
});

test('blanc en fin d\'ancre après du texte : espace cliquable parasite', () => {
  const motifs = detecterEspaces(htmlPlaylistMultiLignes);
  assert.ok(
    motifs.some((m) => m.nom === 'ancre (blanc en fin)'),
    'le blanc entre le texte et la fermeture de l\'ancre doit être signalé',
  );
});

test('ancre propre sur une seule ligne : rien à signaler', () => {
  const html = '<p>Playlist : <a href="https://x">Aïkido Agro sur YouTube</a>.</p>';
  assert.deepEqual(detecterEspaces(html), []);
});

test('ancre d\'icône multi-lignes (SVG) : pas de faux positif', () => {
  const html =
    '<a href="https://github.com/DDorch/aikidoagro" title="Dépôt GitHub">\n' +
    '  <svg viewBox="0 0 16 16" aria-hidden="true"></svg>\n' +
    '</a>';
  assert.deepEqual(detecterEspaces(html), []);
});

test('lien de navigation dans une liste : blanc interne sans artefact, non signalé', () => {
  const html =
    '<ul><li> <a href="/aikidoagro/" class="px-2 py-2"> Accueil </a> </li>' +
    '<li> <a href="/aikidoagro/club/"> Le Club </a> </li></ul>';
  assert.deepEqual(detecterEspaces(html), []);
});

test('espace parasite collé à la ponctuation suivante : le cas de la parenthèse', () => {
  const html = '<p>Playlist : <a href="https://x">Aïkido Agro sur YouTube </a> (lien simple).</p>';
  assert.ok(
    detecterEspaces(html).some((m) => m.nom === 'ancre (blanc en fin)'),
    'l\'espace interne avant </a>, collé à la parenthèse, doit être signalé',
  );
});

test('régression : les trois motifs historiques restent détectés', () => {
  assert.ok(
    detecterEspaces('<p>Détails :<a href="x">y</a></p>')
      .some((m) => m.nom === 'deux-points+élément en ligne'),
  );
  assert.ok(
    detecterEspaces('<p><a href="x">y</a>(suite)</p>')
      .some((m) => m.nom === 'élément en ligne+mot/ponctuation'),
  );
  assert.ok(
    detecterEspaces('<p><a href="x">y</a><strong>z</strong></p>')
      .some((m) => m.nom === 'élément en ligne+élément en ligne'),
  );
});
// Banc de tests de l'audit d'intégrabilité vidéo (scripts/verifier-videos.mjs).
// Les fonctions testées sont pures : aucune requête réseau ici — l'audit
// réseau lui-même se lance via `node scripts/verifier-videos.mjs`.
//
// Exécution : `npm test` (node --test, aucune dépendance ajoutée).

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  extraireIdVideo,
  classerHttp,
  CLASSES_ECHEC,
  retrograderVideos,
  detecterSerialization,
} from '../scripts/verifier-videos.mjs';

const data = JSON.parse(
  readFileSync(new URL('../data/referentiel.json', import.meta.url), 'utf8'),
);

test('extraireIdVideo : watch, youtu.be, paramètre t, URL invalide', () => {
  assert.equal(extraireIdVideo('https://www.youtube.com/watch?v=lP_ktzor27k'), 'lP_ktzor27k');
  assert.equal(extraireIdVideo('https://www.youtube.com/watch?v=lP_ktzor27k&t=42'), 'lP_ktzor27k');
  assert.equal(extraireIdVideo('https://youtu.be/STMpGLm-m1Q'), 'STMpGLm-m1Q');
  assert.equal(extraireIdVideo('https://example.com/watch?v=pas-valide'), null);
  assert.equal(extraireIdVideo(null), null);
});

test('classerHttp : 200/401/403/404 concluent, le reste est non concluant', () => {
  assert.equal(classerHttp(200), 'ok');
  assert.equal(classerHttp(401), 'non-integrable');
  assert.equal(classerHttp(403), 'indisponible');
  assert.equal(classerHttp(404), 'absente');
  assert.equal(classerHttp(429), 'a-verifier');
  assert.equal(classerHttp(500), 'a-verifier');
  assert.equal(classerHttp(null), 'a-verifier');
  assert.deepEqual(
    [...CLASSES_ECHEC].sort(),
    ['absente', 'indisponible', 'non-integrable'],
  );
});

test('retrograderVideos : les échecs finissent après les vidéos saines, ordre stable', () => {
  const v = (id) => ({ url: 'https://www.youtube.com/watch?v=' + id, generique: false });
  const a = v('AAAAAAAAAAA');
  const b = v('BBBBBBBBBBB');
  const c = v('CCCCCCCCCCC');
  const d = v('DDDDDDDDDDD');
  const enEchec = (x) => x === c;
  const ordre = retrograderVideos([a, b, c, d], enEchec);
  assert.deepEqual(ordre, [a, b, d, c]);
});

test('retrograderVideos : sans échec, ordre d\'origine conservé (identité)', () => {
  const v = (id) => ({ url: 'https://www.youtube.com/watch?v=' + id, generique: false });
  const a = v('AAAAAAAAAAA');
  const b = v('BBBBBBBBBBB');
  const ordre = retrograderVideos([a, b], () => false);
  assert.deepEqual(ordre, [a, b]);
  assert.notEqual(ordre, undefined);
});

test('retrograderVideos : tout en échec, ordre conservé ; une seule vidéo, idempotence', () => {
  const v = (id) => ({ url: 'https://www.youtube.com/watch?v=' + id, generique: false });
  const a = v('AAAAAAAAAAA');
  const b = v('BBBBBBBBBBB');
  assert.deepEqual(retrograderVideos([a, b], () => true), [a, b]);
  const seul = v('CCCCCCCCCCC');
  assert.deepEqual(retrograderVideos([seul], () => true), [seul]);
  // Idempotence : rétrograder deux fois ne change rien davantage.
  const c = v('CCCCCCCCCCC');
  const d = v('DDDDDDDDDDD');
  const uneFois = retrograderVideos([c, d, seul], (x) => x === seul);
  assert.deepEqual(uneFois, [c, d, seul]);
  const deuxFois = retrograderVideos(uneFois, (x) => x === seul);
  assert.deepEqual(deuxFois, uneFois);
});

test('retrograderVideos : le tableau d\'origine n\'est pas muté', () => {
  const v = (id) => ({ url: 'https://www.youtube.com/watch?v=' + id, generique: false });
  const a = v('AAAAAAAAAAA');
  const b = v('BBBBBBBBBBB');
  const origine = [a, b];
  retrograderVideos(origine, (x) => x === a);
  assert.deepEqual(origine, [a, b]);
});

test('detecterSerialization : reconnaît le format du référentiel, refuse un format inconnu', () => {
  const d = { a: [1, 2] };
  const brut = JSON.stringify(d, null, 1);
  assert.deepEqual(detecterSerialization(brut, d), { indent: 1, suffixe: '' });
  assert.equal(detecterSerialization(brut + '\n', d).suffixe, '\n');
  assert.equal(detecterSerialization(JSON.stringify(d, null, 2), d).indent, 2);
  assert.equal(detecterSerialization(JSON.stringify(d), d), null);
  assert.equal(detecterSerialization(brut.replace(/"/g, "'"), d), null);
});

test('référentiel courant : mv 66 rétrogradé — la vidéo non intégrable est en dernier', () => {
  const mv66 = data.mouvements.find((m) => m.id === '66');
  assert.ok(mv66, 'mouvement 66 présent');
  const ids = mv66.videos.map((v) => extraireIdVideo(v.url));
  assert.deepEqual(ids, ['wgQGWFfxJeA', 'STMpGLm-m1Q', 'lP_ktzor27k']);
  assert.equal(CLASSES_ECHEC.has('non-integrable'), true);
});
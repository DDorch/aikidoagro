// Banc de tests des liens croisés du glossaire (étape 7 de la spec
// docs/glossaire/specification-page-glossaire.md).
//
// Couture testée : la logique PURE de src/lib/glossaire-liens.js —
// correspondances exactes terme ↔ entité du référentiel (liens durs),
// fusion avec data/glossaire-liens-manuels.json (« voir aussi » validés
// humainement), et refus des liens cassés / interdits (jamais /progressions/,
// jamais les mouvements). Le script scripts/glossaire-liens.mjs (CLI) et la
// page /glossaire/ consomment la même logique au build.
//
// Exécution : `npm test` (node --test, aucune dépendance ajoutée), comme
// tests/ref.test.mjs.

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normaliser,
  jetons,
  calculerLiensAutomatiques,
  fusionnerLiens,
} from '../src/lib/glossaire-liens.js';

// Référentiel miniature : deux familles liées + un piège « progressions »
// (une progression portant le MÊME nom qu'une technique — le lien dur ne
// doit jamais la viser).
const referentielFixture = {
  techniques: [
    { id: 'ikkyo', nom: 'Ikkyo', alias: ['Ikyo'] },
    { id: 'yoko-shihoo-nage', nom: 'Yoko shihoo nage', alias: [] },
  ],
  attaques: [{ id: 'shomen-uchi', nom: 'Shomen uchi', alias: ['Shōmen uchi'] }],
  situations: [{ id: 'ushiro-ryo-hiji-dori', nom: 'Ushiro ryohiji dori', alias: [] }],
  progressions: [{ id: 'prog-ikkyo', nom: 'Ikkyo', alias: [] }],
};

test('normaliser : minuscules, sans accents, sans ponctuation', () => {
  assert.equal(normaliser('Shōmen Uchi'), 'shomenuchi');
  assert.equal(normaliser('Shihō-nage'), 'shihonage');
  assert.equal(normaliser('  Uchi-kaiten  Nage! '), 'uchikaitennage');
});

test('jetons : mots alpha-numériques normalisés', () => {
  assert.deepEqual(jetons('Yoko shihoo nage'), ['yoko', 'shihoo', 'nage']);
  assert.deepEqual(jetons('1er kyu'), ['1er', 'kyu']);
});

test('correspondance exacte : nom, alias et jetons en ordre libre', () => {
  const termes = [
    { id: 'ikkyo', terme: 'ikkyo', variantes: [] }, // exact via nom
    { id: 'ikyo', terme: 'ikyo', variantes: [] }, // exact via alias « Ikyo »
    { id: 'shomen-uchi', terme: 'shomen uchi', variantes: [] }, // exact via nom
    { id: 'shihoo-nage-yoko', terme: 'shihoo nage yoko', variantes: [] }, // jetons égaux, ordre libre
    { id: 'atemi', terme: 'atemi', variantes: ['atemi waza'] }, // sans équivalent site
  ];
  const liens = calculerLiensAutomatiques(termes, referentielFixture);

  assert.deepEqual(liens['ikkyo'], [
    { url: '/techniques/ikkyo/', label: 'Ikkyo', famille: 'techniques', id: 'ikkyo', via: 'nom' },
  ]);
  assert.deepEqual(liens['ikyo'], [
    { url: '/techniques/ikkyo/', label: 'Ikkyo', famille: 'techniques', id: 'ikkyo', via: 'alias' },
  ]);
  assert.deepEqual(liens['shomen-uchi'], [
    { url: '/attaques/shomen-uchi/', label: 'Shomen uchi', famille: 'attaques', id: 'shomen-uchi', via: 'nom' },
  ]);
  assert.deepEqual(liens['shihoo-nage-yoko'], [
    { url: '/techniques/yoko-shihoo-nage/', label: 'Yoko shihoo nage', famille: 'techniques', id: 'yoko-shihoo-nage', via: 'jetons (ordre libre)' },
  ]);
  assert.equal(liens['atemi'], undefined);
});

test('variantes « X / Y » scindées : chaque partie peut produire un lien exact', () => {
  const termes = [
    { id: 'kote-gaeshi', terme: 'kote gaeshi', variantes: ['kote-gaeshi / kote gaeshi'] },
  ];
  const ref = {
    techniques: [{ id: 'kote-gaeshi', nom: 'Kote gaeshi', alias: [] }],
    attaques: [],
    situations: [],
    progressions: [],
  };
  const liens = calculerLiensAutomatiques(termes, ref);
  assert.deepEqual(liens['kote-gaeshi'], [
    { url: '/techniques/kote-gaeshi/', label: 'Kote gaeshi', famille: 'techniques', id: 'kote-gaeshi', via: 'nom' },
  ]);
});

test('aucun lien vers /progressions/ ni vers les mouvements', () => {
  // La progression « prog-ikkyo » porte le même nom que la technique « Ikkyo » :
  // le matcher ne doit scanner que les trois familles liées.
  const termes = [{ id: 'ikkyo', terme: 'ikkyo', variantes: [] }];
  const liens = calculerLiensAutomatiques(termes, referentielFixture);
  const urls = liens['ikkyo'].map((l) => l.url);
  assert.deepEqual(urls, ['/techniques/ikkyo/']);
  for (const liste of Object.values(liens)) {
    for (const l of liste) {
      assert.ok(!l.url.startsWith('/progressions/'), `interdit : ${l.url}`);
      assert.ok(!l.url.startsWith('/mouvements/'), `interdit : ${l.url}`);
      assert.ok(['techniques', 'attaques', 'situations'].includes(l.famille));
    }
  }
});

test('mot générique seul (waza, nage…) : aucun lien même si une entité porte ce nom', () => {
  const ref = {
    techniques: [{ id: 'waza', nom: 'Waza', alias: [] }],
    attaques: [],
    situations: [],
    progressions: [],
  };
  const termes = [
    { id: 'waza', terme: 'waza', variantes: [] },
    { id: 'atemi-waza', terme: 'atemi', variantes: ['waza'] },
  ];
  const liens = calculerLiensAutomatiques(termes, ref);
  assert.equal(liens['waza'], undefined);
  assert.equal(liens['atemi-waza'], undefined);
});
// --- fusionnerLiens : liens automatiques (durs) + manuels (« voir aussi ») ---

const refFusion = {
  techniques: [
    { id: 'ikkyo', nom: 'Ikkyo', alias: [] },
    { id: 'nikyo', nom: 'Nikyo', alias: [] },
  ],
  attaques: [],
  situations: [],
  progressions: [],
};

test('lien manuel mergé en « voir aussi » à côté du lien dur automatique', () => {
  const termes = [{ id: 'ikkyo', terme: 'ikkyo', variantes: [] }];
  const liensManuels = [{ terme_id: 'ikkyo', url: '/techniques/nikyo/', label: 'Nikyo' }];
  const { liens } = fusionnerLiens({ termes, referentiel: refFusion, liensManuels });
  assert.deepEqual(liens['ikkyo'], [
    { url: '/techniques/ikkyo/', label: 'Ikkyo', famille: 'techniques', id: 'ikkyo', via: 'nom', type: 'dur' },
    { url: '/techniques/nikyo/', label: 'Nikyo', famille: 'techniques', id: 'nikyo', via: 'lien manuel (validé humainement)', type: 'voir-aussi' },
  ]);
});

test('lien manuel sur un terme sans lien automatique', () => {
  const termes = [{ id: 'atemi', terme: 'atemi', variantes: [] }];
  const liensManuels = [{ terme_id: 'atemi', url: '/attaques/shomen-uchi/', label: 'Shomen uchi' }];
  const ref = {
    techniques: [],
    attaques: [{ id: 'shomen-uchi', nom: 'Shomen uchi', alias: [] }],
    situations: [],
    progressions: [],
  };
  const { liens } = fusionnerLiens({ termes, referentiel: ref, liensManuels });
  assert.deepEqual(liens['atemi'], [
    { url: '/attaques/shomen-uchi/', label: 'Shomen uchi', famille: 'attaques', id: 'shomen-uchi', via: 'lien manuel (validé humainement)', type: 'voir-aussi' },
  ]);
});

test('lien manuel sur une URL déjà linkée automatiquement : le lien dur prime (dédoublonnage)', () => {
  const termes = [{ id: 'ikkyo', terme: 'ikkyo', variantes: [] }];
  const liensManuels = [{ terme_id: 'ikkyo', url: '/techniques/ikkyo/', label: 'Ikkyo (voir aussi)' }];
  const { liens } = fusionnerLiens({ termes, referentiel: refFusion, liensManuels });
  assert.equal(liens['ikkyo'].length, 1);
  assert.equal(liens['ikkyo'][0].type, 'dur');
  assert.equal(liens['ikkyo'][0].label, 'Ikkyo');
});

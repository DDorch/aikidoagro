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
  indexAtoZ,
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

// --- liens cassés / interdits : le build échoue ---

test('lien manuel vers une entité inexistante : le build échoue', () => {
  const termes = [{ id: 'ikkyo', terme: 'ikkyo', variantes: [] }];
  const liensManuels = [{ terme_id: 'ikkyo', url: '/techniques/inexistante/', label: 'Inexistante' }];
  assert.throws(
    () => fusionnerLiens({ termes, referentiel: refFusion, liensManuels }),
    /lien cassé.*\/techniques\/inexistante\//s,
  );
});

test('lien manuel vers /progressions/ : interdit, le build échoue', () => {
  const termes = [{ id: 'ikkyo', terme: 'ikkyo', variantes: [] }];
  const ref = {
    techniques: [],
    attaques: [],
    situations: [],
    progressions: [{ id: 'prog-1', nom: 'Programme 1', alias: [] }],
  };
  const liensManuels = [{ terme_id: 'ikkyo', url: '/progressions/prog-1/', label: 'Programme 1' }];
  assert.throws(
    () => fusionnerLiens({ termes, referentiel: ref, liensManuels }),
    /interdit.*\/progressions\/prog-1\//s,
  );
});

test('lien manuel vers un mouvement : interdit (aucun lien terme → mouvement), le build échoue', () => {
  const termes = [{ id: 'ikkyo', terme: 'ikkyo', variantes: [] }];
  const liensManuels = [{ terme_id: 'ikkyo', url: '/mouvements/12-ikkyo/', label: 'Mouvement' }];
  assert.throws(
    () => fusionnerLiens({ termes, referentiel: refFusion, liensManuels }),
    /interdit.*\/mouvements\/12-ikkyo\//s,
  );
});

test('lien manuel sur un terme_id inconnu : le build échoue', () => {
  const termes = [{ id: 'ikkyo', terme: 'ikkyo', variantes: [] }];
  const liensManuels = [{ terme_id: 'inconnu', url: '/techniques/ikkyo/', label: 'Ikkyo' }];
  assert.throws(
    () => fusionnerLiens({ termes, referentiel: refFusion, liensManuels }),
    /terme inconnu.*inconnu/s,
  );
});

test('lien manuel sans label : le build échoue', () => {
  const termes = [{ id: 'ikkyo', terme: 'ikkyo', variantes: [] }];
  const liensManuels = [{ terme_id: 'ikkyo', url: '/techniques/nikyo/', label: '' }];
  assert.throws(
    () => fusionnerLiens({ termes, referentiel: refFusion, liensManuels }),
    /label manquant/s,
  );
});

test('URL malformée (slash final manquant, sous-chemin) : le build échoue', () => {
  const termes = [{ id: 'ikkyo', terme: 'ikkyo', variantes: [] }];
  for (const url of ['/techniques/nikyo', '/techniques/ikkyo/vidéos/', 'https://ex.fr/techniques/ikkyo/']) {
    const liensManuels = [{ terme_id: 'ikkyo', url, label: 'X' }];
    assert.throws(
      () => fusionnerLiens({ termes, referentiel: refFusion, liensManuels }),
      new RegExp('interdit|cassé', 's'),
      `URL acceptée à tort : ${url}`,
    );
  }
});

// --- index A–Z : tri normalisé insensible aux accents et à la casse ---

test('index A–Z : groupes de lettres triés, entrées triées sur la forme normalisée', () => {
  const termes = [
    { id: 'ukemi', terme: 'Ukemi', variantes: [] },
    { id: 'atemi', terme: 'atemi', variantes: [] },
    { id: 'ikkyo', terme: 'ikkyo', variantes: [] },
    { id: 'irimi-nage', terme: 'Irimi nage', variantes: [] }, // casse : « ikkyo » doit passer avant
    { id: 'shomen-uchi', terme: 'shōmen uchi', variantes: [] }, // accents : « ō » retiré
    { id: 'sokumen', terme: 'sokumen irimi nage', variantes: [] },
    { id: '1er-kyu', terme: '1er kyu', variantes: [] }, // groupe numérique
  ];
  const groupes = indexAtoZ(termes);
  assert.deepEqual(
    groupes.map((g) => g.lettre),
    ['1', 'a', 'i', 's', 'u'],
  );
  assert.deepEqual(groupes.find((g) => g.lettre === 'i').entrees.map((t) => t.id), ['ikkyo', 'irimi-nage']);
  assert.deepEqual(groupes.find((g) => g.lettre === 's').entrees.map((t) => t.id), ['shomen-uchi', 'sokumen']);
  // Les entrées sont les objets termes d'origine (l'index ne les déforme pas).
  assert.equal(groupes[0].entrees[0], termes.find((t) => t.id === '1er-kyu'));
});

// --- données réelles : garde-fou du build ---

import { readFileSync } from 'node:fs';

const lireJson = (chemin) => JSON.parse(readFileSync(new URL(chemin, import.meta.url), 'utf8'));

test('données réelles : la fusion des liens ne casse rien (garde-fou rejouable)', () => {
  const glossaire = lireJson('../data/glossaire.json');
  const referentiel = lireJson('../data/referentiel.json');
  const manuels = lireJson('../data/glossaire-liens-manuels.json');

  // Ne lève pas : tous les liens (automatiques + manuels) résolvent une
  // entité existante des trois familles liées.
  const { liens } = fusionnerLiens({
    termes: glossaire.termes,
    referentiel,
    liensManuels: manuels.liens,
  });

  const ids = new Set(glossaire.termes.map((t) => t.id));
  assert.ok(Object.keys(liens).length > 0, 'au moins un lien dur attendu');
  for (const [termeId, liste] of Object.entries(liens)) {
    assert.ok(ids.has(termeId), `terme inconnu : ${termeId}`);
    for (const l of liste) {
      assert.match(l.url, /^\/(techniques|attaques|situations)\/[^/]+\/$/);
      assert.ok(['dur', 'voir-aussi'].includes(l.type));
      const cible = referentiel[l.famille].find((e) => e.id === l.id);
      assert.ok(cible, `cible absente du référentiel : ${l.url}`);
    }
  }
  // Les 244 termes de l'inventaire sont tous présents dans le glossaire.
  assert.ok(glossaire.termes.length >= 244);
});

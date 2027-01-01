// Banc de tests de la sélection de révision ciblée (préfactorisation #36,
// conteneur #35). Héritier du banc jsdom du prototype (branche jetable
// `prototype/filtres-revision`, commit f9329ae, ticket #22) — ce banc n'a
// jamais été commité ; sa structure d'assertions (rendu des variantes, exemple
// Kote gaeshi, OU/ET, flux de session) est reprise ici au niveau des helpers
// purs, avec les chiffres recalculés sur le référentiel « source par vidéo »
// (263 cibles, 6 exclus depuis le retrait des 12 vidéos en échec du
// 2027-01-01 — les 149/8 du prototype datent d'avant).
//
// Exécution : `npm test` (node --test, aucune dépendance ajoutée).
// Les assertions d'interface (panneaux, puces, session) arrivent avec #37–#39.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  FAMILLE_AUTRES,
  familleProgression,
  blocsProgressions,
  triAnnuaireProgressions,
  mouvementsAvecVideoDeSource,
  listeRevisionnable,
  sourceRevisionnable,
  lienRevision,
  selectionRevision,
  selectionValide,
  lireSelection,
  libelleSelection,
  nbMouvementsParValeur,
  sourcesRevisionnables,
  videosAffichees,
} from '../src/lib/selection.js';
import { markdownVersTexte } from '../src/lib/markdown.js';

const data = JSON.parse(
  readFileSync(new URL('../data/referentiel.json', import.meta.url), 'utf8'),
);

// Renvois utilitaires du banc (miroir de mouvementsDe, côté ref.js).
const mouvementsDe = (cleFamille, idEntite) => {
  const champ = {
    situations: 'situationId',
    attaques: 'attaqueId',
    techniques: 'techniqueId',
  }[cleFamille];
  if (champ) return data.mouvements.filter((m) => m[champ] === idEntite);
  if (cleFamille === 'progressions')
    return data.mouvements.filter((m) => m.progressions.includes(idEntite));
  if (cleFamille === 'sources')
    return data.mouvements.filter((m) => m.sources.includes(idEntite));
  return [];
};

test('référentiel courant : 269 mouvements, 263 avec vidéo, 21 sources', () => {
  assert.equal(data.mouvements.length, 269);
  assert.equal(data.mouvements.filter((m) => m.videos.length > 0).length, 263);
  assert.equal(data.sources.length, 21);
});

test('tout=1 : 263 cibles, 6 sans vidéo exclus', () => {
  const { cibles, exclus } = selectionRevision(data, { tout: true });
  assert.equal(cibles.length, 263);
  assert.equal(exclus, 6);
  assert.ok(cibles.every((m) => m.videos.length > 0));
});

test('familles de progressions : dérivation par préfixe fixée', () => {
  assert.equal(familleProgression('FFAAA 3ème Kyu'), 'FFAAA');
  assert.equal(familleProgression('FFAAA CSDGE fondamentaux'), 'FFAAA CSDGE');
  assert.equal(
    familleProgression('Strasbourg Université Club 1er Kyu'),
    'Strasbourg Université Club',
  );
  assert.equal(familleProgression('Hombu Dojo 5ème Kyu'), 'Hombu Dojo');
  assert.equal(familleProgression('ASU 3ème Kyu'), 'ASU');
  assert.equal(familleProgression('Progression inconnue'), FAMILLE_AUTRES);
  // « FFAAA CSDGE » l'emporte sur « FFAAA » (du plus spécifique au plus général).
  assert.equal(familleProgression('FFAAA CSDGE exemple examen Shodan'), 'FFAAA CSDGE');
});

test('panneau Progressions : blocs par famille dans l’ordre d’affichage', () => {
  const blocs = blocsProgressions(data);
  assert.deepEqual(
    blocs.map((b) => b.famille),
    ['FFAAA', 'FFAAA CSDGE', 'Strasbourg Université Club', 'Hombu Dojo', 'ASU'],
  );
  const effectifs = Object.fromEntries(blocs.map((b) => [b.famille, b.progressions.length]));
  assert.deepEqual(effectifs, {
    FFAAA: 5,
    'FFAAA CSDGE': 3,
    'Strasbourg Université Club': 6,
    'Hombu Dojo': 5,
    ASU: 6,
  });
  // Bloc de repli absent tant qu'aucune progression n'est sans préfixe connu.
  assert.ok(!blocs.some((b) => b.famille === FAMILLE_AUTRES));
});

test('progressions ASU : dé-cumulées (#78), aucune annonce cumulative', () => {
  const effectifs = {
    'asu-6eme-kyu': 4,
    'asu-5eme-kyu': 5,
    'asu-4eme-kyu': 7,
    'asu-3eme-kyu': 3,
    'asu-2eme-kyu': 11,
    'asu-1er-kyu': 0,
  };
  for (const [id, nb] of Object.entries(effectifs)) {
    const p = data.progressions.find((x) => x.id === id);
    assert.ok(p, `progression ${id} absente`);
    assert.doesNotMatch(p.description, /All previous techniques plus/, `${id} : cumul annoncé`);
    const lies = data.mouvements.filter((m) => m.progressions.includes(id));
    assert.equal(lies.length, nb, `effectif ${id}`);
  }
  // Le 1er Kyu n'a aucun mouvement équivalent au référentiel : sa description
  // énonce factuellement les contenus propres (jiyû-waza, tanto dori) et le
  // fait qu'ils ne figurent pas encore dans le référentiel — sans renvoi de
  // développement (CODING_STANDARDS.md § Rédaction des textes visibles).
  const p1 = data.progressions.find((x) => x.id === 'asu-1er-kyu');
  assert.match(p1.description, /ne figurent pas encore dans le référentiel/);
  assert.match(p1.description, /jiyû-waza/);
  assert.doesNotMatch(p1.description, /ticket|mainteneur|lacunes|décision/i);
});

test('annuaire /techniques/ : progressions par bloc de famille, du moins gradé au plus gradé', () => {
  const avant = data.progressions.map((p) => p.id);
  const noms = triAnnuaireProgressions(data.progressions).map((p) => p.nom);
  assert.deepEqual(noms, [
    // Bloc FFAAA d'abord, du moins gradé au plus gradé.
    'FFAAA 5ème Kyu',
    'FFAAA 4ème Kyu',
    'FFAAA 3ème Kyu',
    'FFAAA 2ème Kyu',
    'FFAAA 1er Kyu',
    // Puis le bloc FFAAA CSDGE, les examens du moins au plus avancé.
    'FFAAA CSDGE fondamentaux',
    'FFAAA CSDGE exemple examen Shodan',
    'FFAAA CSDGE exemple examen Nidan',
    // Puis les autres familles, dans l'ordre d'affichage, kyu décroissants.
    'Strasbourg Université Club 6ème Kyu',
    'Strasbourg Université Club 5ème Kyu',
    'Strasbourg Université Club 4ème Kyu',
    'Strasbourg Université Club 3ème Kyu',
    'Strasbourg Université Club 2ème Kyu',
    'Strasbourg Université Club 1er Kyu',
    'Hombu Dojo 5ème Kyu',
    'Hombu Dojo 4ème Kyu',
    'Hombu Dojo 3ème Kyu',
    'Hombu Dojo 2ème Kyu',
    'Hombu Dojo 1er Kyu',
    'ASU 6ème Kyu',
    'ASU 5ème Kyu',
    'ASU 4ème Kyu',
    'ASU 3ème Kyu',
    'ASU 2ème Kyu',
    'ASU 1er Kyu',
  ]);
  // Pureté : la liste d'entrée n'est pas réordonnée sur place.
  assert.deepEqual(data.progressions.map((p) => p.id), avant);
});

test('progressions Hombu Dojo : cinq kyu validés (#79), source citée', () => {
  const effectifs = {
    'hombu-dojo-5eme-kyu': 5,
    'hombu-dojo-4eme-kyu': 5,
    'hombu-dojo-3eme-kyu': 18,
    'hombu-dojo-2eme-kyu': 29,
    'hombu-dojo-1er-kyu': 57,
  };
  for (const [id, nb] of Object.entries(effectifs)) {
    const p = data.progressions.find((x) => x.id === id);
    assert.ok(p, `progression ${id} absente`);
    assert.match(p.description, /aikikai\.or\.jp\/eng\/hombudojo\/grading/, `${id} : source non citée`);
    const lies = data.mouvements.filter((m) => m.progressions.includes(id));
    assert.equal(lies.length, nb, `effectif ${id}`);
  }
  // Voix du club (CODING_STANDARDS.md § Rédaction des textes visibles) : pas
  // de registre mécanisme ou catalogage interne. Le tableau kyu n'est pas
  // cumulatif grade par grade (seules les lignes Dan le sont) : la
  // description renvoie au filtre de révision et, pour les contenus nommés
  // par le tableau sans mouvement équivalent, au « ne figurent pas encore ».
  for (const id of Object.keys(effectifs)) {
    const p = data.progressions.find((x) => x.id === id);
    assert.doesNotMatch(p.description, /lacune|non cumulative|ticket|décision|mainteneur/i, `${id} : registre interne`);
    assert.match(p.description, /restent sélectionnables dans le filtre de révision/, `${id} : renvoi au filtre absent`);
  }
  const p2 = data.progressions.find((x) => x.id === 'hombu-dojo-2eme-kyu');
  assert.match(p2.description, /ne figurent pas encore dans le référentiel/);
});

test('exemple du mainteneur : tech=kote-gaeshi&prog=ffaaa-3eme-kyu → 4 cartes', () => {
  const { cibles, exclus } = selectionRevision(data, {
    tech: ['kote-gaeshi'],
    prog: ['ffaaa-3eme-kyu'],
  });
  assert.equal(cibles.length, 4);
  assert.equal(exclus, 0);
  assert.ok(
    cibles.every((m) => m.techniqueId === 'kote-gaeshi' && m.progressions.includes('ffaaa-3eme-kyu')),
  );
});

test('exemple du mainteneur (2026-12-29) : src=francois-pichereau&prog=ffaaa-5eme-kyu → 8 cartes', () => {
  // mv 84 (aï hanmi katate dori, kote gaeshi) avait été passé 5ème kyu d'après
  // le PDF des grades ; le guide du débutant FFAAA (source plus fiable) le
  // place 4ème kyu — il quitte cette sélection. L'audit chaîne Pichereau
  // (lot 1) ajoute les vidéos dédiées des mv 64, 66, 67, 68, 69, 70 et 71,
  // également FFAAA 5e kyu — avec le mv 146 historique : 8 cartes.
  const { cibles } = selectionRevision(data, {
    src: ['francois-pichereau'],
    prog: ['ffaaa-5eme-kyu'],
  });
  assert.equal(cibles.length, 8);
  assert.ok(cibles[0].videos.some((v) => v.sourceId === 'francois-pichereau'));
});

test('sémantique vidéo stricte : le champ `sources` citant ne joue aucun rôle', () => {
  // Christian Tissier : 42 mouvements le CITENT, aucune vidéo ne lui est
  // rattachée — sélection vide, page sans bouton.
  const citesTissier = mouvementsDe('sources', 'christian-tissier');
  assert.equal(citesTissier.length, 42);
  assert.equal(mouvementsAvecVideoDeSource(data, 'christian-tissier').length, 0);
  assert.equal(sourceRevisionnable(data, 'christian-tissier'), false);
  // François Pichereau : 247 cités, 248 retenus en vidéo stricte — la sélection
  // diffère d'un cheveu de la liste citée (spécification, arbitrage 6).
  // L'audit chaîne Pichereau (lots 1 à 4) ajoute 170 mouvements citants.
  assert.equal(mouvementsDe('sources', 'francois-pichereau').length, 247);
  assert.equal(mouvementsAvecVideoDeSource(data, 'francois-pichereau').length, 248);
});

test('OU intra-dimension, ET inter-dimension', () => {
  const [a, b] = data.techniques;
  // OU : deux techniques → union des mouvements avec vidéo.
  const union = new Set([
    ...mouvementsDe('techniques', a.id),
    ...mouvementsDe('techniques', b.id),
  ].filter((m) => m.videos.length > 0).map((m) => m.id));
  const ou = selectionRevision(data, { tech: [a.id, b.id] });
  assert.equal(ou.cibles.length, union.size);
  // ET : technique + progression → intersection.
  const prog = 'ffaaa-3eme-kyu';
  const et = selectionRevision(data, { tech: [a.id], prog: [prog] });
  const attendu = mouvementsDe('techniques', a.id)
    .filter((m) => m.progressions.includes(prog) && m.videos.length > 0)
    .map((m) => m.id)
    .sort();
  assert.deepEqual(et.cibles.map((m) => m.id).sort(), attendu);
});

test('mouvement multi-progressions : retenu par chacune de ses progressions', () => {
  const multi = data.mouvements.find((m) => m.progressions.length > 1 && m.videos.length > 0);
  assert.ok(multi, 'au moins un mouvement multi-progressions avec vidéo');
  for (const p of multi.progressions) {
    const { cibles } = selectionRevision(data, { prog: [p] });
    assert.ok(cibles.some((m) => m.id === multi.id), `progression ${p}`);
  }
});

test('les 73 mouvements sans progression ne sont jamais retenus par prog', () => {
  // 9 depuis la progression ASU (mv 208 et 204 rattachés asu-2eme-kyu +
  // cumulatif) ; avant : 11 après la correction des grades FFAAA d'après le
  // guide du débutant (mv 195, 201, 203 rattachés ffaaa-3eme-kyu) ; 3 de moins
  // depuis les progressions Hombu Dojo (mv rattachés aux grades Hombu Dojo,
  // ticket #81). L'audit chaîne Pichereau ajoute 67 mouvements créés sans
  // progression (lots 2 à 4).
  const sansProgression = data.mouvements.filter((m) => m.progressions.length === 0);
  assert.equal(sansProgression.length, 73);
  for (const p of data.progressions) {
    const ids = new Set(selectionRevision(data, { prog: [p.id] }).cibles.map((m) => m.id));
    for (const m of sansProgression) assert.ok(!ids.has(m.id));
  }
});

test('jyuwaza et exercices exclus dès qu’un filtre tech est actif', () => {
  const jyuwaza = data.mouvements.filter((m) => m.nature === 'jyuwaza');
  const exercices = data.mouvements.filter((m) => m.nature === 'exercice');
  assert.ok(jyuwaza.length > 0 && exercices.length > 0);
  const { cibles } = selectionRevision(data, { tech: ['kote-gaeshi'] });
  for (const m of cibles) {
    assert.equal(m.techniqueId, 'kote-gaeshi');
    assert.ok(m.nature !== 'jyuwaza' && m.nature !== 'exercice');
  }
  // couverts par tout=1 (arbitrage 5 de la spec).
  const tout = selectionRevision(data, { tout: true });
  for (const m of jyuwaza.concat(exercices)) {
    if (m.videos.length > 0) assert.ok(tout.cibles.some((c) => c.id === m.id));
  }
});

test('bouton des pages de sources : règle vidéo stricte', () => {
  const avecBouton = data.sources.filter((s) => sourceRevisionnable(data, s.id));
  assert.equal(avecBouton.length, 7);
  assert.deepEqual(
    avecBouton.map((s) => s.id).sort(),
    [
      'aikido-club-cheminots',
      'aikido-club-de-londres',
      'aikido-dojo-darmstadt',
      'edojo',
      'francois-pichereau',
      'la-vaudoise-aikido-budo',
      'paul-muller',
    ].sort(),
  );
  // Les 13 sources sans mouvement cité n'ont pas de bouton.
  for (const s of data.sources) {
    if (mouvementsDe('sources', s.id).length === 0) {
      assert.equal(sourceRevisionnable(data, s.id), false, s.id);
    }
  }
});

test('bouton des pages d’entité : 84 pages au total (77 non-sources + 7 sources)', () => {
  let nonSources = 0;
  for (const cle of ['techniques', 'attaques', 'situations', 'progressions']) {
    for (const e of data[cle]) {
      if (listeRevisionnable(mouvementsDe(cle, e.id))) nonSources += 1;
    }
  }
  // +4 progressions Hombu Dojo à bouton (ticket #81) ; asu-1er-kyu dé-cumulée
  // sans mouvement équivalent (lacunes en description, ticket #78) : sa page
  // d'entité n'a pas de bouton « Réviser cette liste ».
  assert.equal(nonSources, 77);
  const sources = data.sources.filter((s) => sourceRevisionnable(data, s.id)).length;
  assert.equal(sources, 7);
  assert.equal(nonSources + sources, 84);
  // Jo dori (situation sans mouvement lié) : pas de bouton.
  assert.equal(listeRevisionnable(mouvementsDe('situations', 'jo-dori')), false);
});

test('panneau Sources : 20 entrées (celles portant au moins une vidéo)', () => {
  const avecVideo = data.sources.filter(
    (s) => mouvementsAvecVideoDeSource(data, s.id).length > 0,
  );
  assert.equal(avecVideo.length, 20);
  assert.ok(!avecVideo.some((s) => s.id === 'christian-tissier'));
});

test('lienRevision : construit les liens ciblés avec paramètres répétables', () => {
  assert.equal(lienRevision({ tout: true }), '/reviser/?tout=1');
  assert.equal(lienRevision({}), '/reviser/');
  assert.equal(lienRevision({ tech: 'kote-gaeshi', prog: 'ffaaa-3eme-kyu' }),
    '/reviser/?prog=ffaaa-3eme-kyu&tech=kote-gaeshi');
  const multi = new URLSearchParams(lienRevision({ src: ['a', 'b'], sit: 'c' }).split('?')[1]);
  assert.deepEqual(multi.getAll('src'), ['a', 'b']);
  assert.equal(multi.get('sit'), 'c');
});

const qs = (s) => new URLSearchParams(s);

test('lireSelection : tout=1 → sélection ciblée sur tout le référentiel', () => {
  assert.deepEqual(lireSelection(data, qs('tout=1')), { filtres: { tout: true } });
  // tout=1 est exclusif : les autres paramètres de sélection sont ignorés.
  assert.deepEqual(lireSelection(data, qs('tout=1&tech=kote-gaeshi&prog=ffaaa-3eme-kyu')), {
    filtres: { tout: true },
  });
});

test('lireSelection : carte l’emporte, repli quotidien si tout est invalide', () => {
  const avecVideo = data.mouvements.find((m) => m.videos.length > 0).id;
  const sansVideo = data.mouvements.find((m) => m.videos.length === 0).id;
  assert.deepEqual(lireSelection(data, qs(`carte=${avecVideo}&tout=1`)), { carte: avecVideo });
  // carte d'un mouvement sans vidéo : ignorée, tout=1 s'applique.
  assert.deepEqual(lireSelection(data, qs(`carte=${sansVideo}&tout=1`)), {
    filtres: { tout: true },
  });
  assert.deepEqual(lireSelection(data, qs('carte=inexistant')), { quotidien: true });
  assert.deepEqual(lireSelection(data, qs('')), { quotidien: true });
});

test('lireSelection : identifiants inconnus ignorés, dimensions répétables', () => {
  assert.deepEqual(lireSelection(data, qs('prog=inconnue&src=Fantome')), { quotidien: true });
  assert.deepEqual(lireSelection(data, qs('tech=kote-gaeshi&att=inexistante')), {
    filtres: { tech: ['kote-gaeshi'] },
  });
  assert.deepEqual(
    lireSelection(data, qs('prog=ffaaa-3eme-kyu&prog=ffaaa-5eme-kyu&src=francois-pichereau')),
    { filtres: { prog: ['ffaaa-3eme-kyu', 'ffaaa-5eme-kyu'], src: ['francois-pichereau'] } },
  );
});

// Mémorisation du filtre (demande du mainteneur, 2027-01-02) : la sélection
// restaurée est revalidée contre le référentiel actuel — les valeurs disparues
// sont écartées, le vide retombe sur le quotidien.
test('selectionValide : ne garde que les valeurs portées par le référentiel actuel', () => {
  assert.deepEqual(
    selectionValide(data, {
      prog: ['ffaaa-3eme-kyu', 'inconnue'],
      src: ['francois-pichereau'],
      tech: ['kote-gaeshi'],
    }),
    { prog: ['ffaaa-3eme-kyu'], src: ['francois-pichereau'], tech: ['kote-gaeshi'] },
  );
  // Plus rien de valide : selection vide — l'appelant retombe sur le quotidien.
  assert.deepEqual(selectionValide(data, { prog: ['inconnue'], src: ['Fantome'] }), {});
  assert.deepEqual(selectionValide(data, {}), {});
  // `tout` n'est pas une dimension : jamais retenu (non mémorisable).
  assert.deepEqual(selectionValide(data, { tout: true }), {});
  // Formes malformées (mémoire corrompue) : ignorées sans erreur.
  assert.deepEqual(selectionValide(data, { prog: 'ffaaa-3eme-kyu', tech: [null, 3] }), {
    prog: ['ffaaa-3eme-kyu'],
  });
});

test('libelleSelection : libellés canoniques dans l’ordre des dimensions', () => {
  assert.equal(libelleSelection(data, { tout: true }), 'tout le référentiel');
  // progressions avant techniques (ordre des dimensions de la spec).
  assert.equal(
    libelleSelection(data, { tech: ['kote-gaeshi'], prog: ['ffaaa-3eme-kyu'] }),
    'FFAAA 3ème Kyu · Kote gaeshi',
  );
  assert.equal(libelleSelection(data, { src: ['francois-pichereau'] }), 'François Pichereau');
});

test('nbMouvementsParValeur : effectif de tous les mouvements, non croisé', () => {
  assert.equal(nbMouvementsParValeur(data, 'tech', 'kote-gaeshi'), 21);
  assert.equal(nbMouvementsParValeur(data, 'prog', 'ffaaa-3eme-kyu'), 31);
  assert.equal(nbMouvementsParValeur(data, 'sit', 'tachi-waza'), 210);
  assert.equal(nbMouvementsParValeur(data, 'att', 'shomen-uchi'), 34);
  // Effectif ≠ file : Kote gaeshi porte 21 mouvements dont 20 avec vidéo —
  // l'effectif ne croise ni la vidéo ni les autres filtres (variante A).
  assert.equal(
    nbMouvementsParValeur(data, 'tech', 'kote-gaeshi'),
    data.mouvements.filter((m) => m.techniqueId === 'kote-gaeshi').length,
  );
  assert.equal(nbMouvementsParValeur(data, 'src', 'francois-pichereau'), 0);
});

test('panneau Sources : 20 entrées (celles portant au moins une vidéo)', () => {
  const selectionnables = sourcesRevisionnables(data);
  assert.equal(selectionnables.length, 20);
  assert.ok(!selectionnables.some((s) => s.id === 'christian-tissier'));
  // Effectif en vidéo stricte : mouvements portant au moins une vidéo de la
  // source — Pichereau 248 (contre 247 cités, audit lots 1 à 4 inclus).
  assert.equal(mouvementsAvecVideoDeSource(data, 'francois-pichereau').length, 248);
});

test('videosAffichees : filtrage par source actif, union et repli', () => {
  const carte = data.mouvements.find((m) => m.id === '18'); // 3 sources : paul-muller, pichereau, cheminots
  assert.equal(carte.videos.length, 3);
  // Sans filtre src : toutes les vidéos (sélection habituelle).
  assert.equal(videosAffichees(carte, []).length, 3);
  // Une source active : seule sa vidéo.
  const pich = videosAffichees(carte, ['francois-pichereau']);
  assert.equal(pich.length, 1);
  assert.equal(pich[0].sourceId, 'francois-pichereau');
  // Plusieurs sources actives : l'union.
  assert.equal(videosAffichees(carte, ['paul-muller', 'aikido-club-cheminots']).length, 2);
  // Aucune vidéo ne provient des sources actives : repli, toutes les vidéos
  // (jamais de carte vide).
  assert.equal(videosAffichees(carte, ['howcast']).length, 3);
});

test('markdownVersTexte : liens réduits à leur texte, sauts de ligne aplatis', () => {
  assert.equal(
    markdownVersTexte(
      'Liste issue du [programme du 3e Kyu](https://aikido-paul-muller.com/mouvements-pour-le-3eme-kyu/), ' +
        "publiée sur [le site](https://ex/).\n\nLe club doit sa section à [Paul Muller](https://ex2/).",
    ),
    'Liste issue du programme du 3e Kyu, publiée sur le site. Le club doit sa section à Paul Muller.',
  );
  assert.equal(markdownVersTexte(''), '');
  assert.equal(markdownVersTexte(undefined), '');
});
#!/usr/bin/env node
/**
 * Audit d'intégrabilité des vidéos YouTube du référentiel + rétrogradation.
 *
 * Contexte (2027-01-01) : la vidéo lP_ktzor27k (mv 66) ne peut pas s'afficher
 * en intégré sur le site — le propriétaire a désactivé l'intégration. Le
 * endpoint public oEmbed de YouTube distingue ce cas des autres encodeurs :
 *
 *   HTTP 200            → la vidéo est publique et intégrable ;
 *   HTTP 401            → « Unauthorized » : la vidéo existe et reste visible
 *                         sur YouTube, mais son intégration tierce est
 *                         désactivée par le propriétaire ;
 *   HTTP 403            → « Forbidden » (LOGIN_REQUIRED) : vidéo privée ou
 *                         supprimée (liste du ticket #11) ;
 *   HTTP 404            → identifiant inexistant ;
 *   toute autre réponse → non concluant, la vidéo est « à vérifier » et n'est
 *                         jamais rétrogradée sur ce signal.
 *
 * Correction d'un diagnostic D1 : la note « oEmbed 401 à tort » de
 * migrate-d1-sources.mjs (et du ticket #11) était fausse — le 401 est
 * reproductible et spécifique à la vidéo (une vidéo témoin du même canal
 * renvoie 200 depuis la même machine) ; il signalait bien l'intégration
 * désactivée, pas un mur anti-bot.
 *
 * Modes :
 *   node scripts/verifier-videos.mjs              audit en lecture seule ;
 *   node scripts/verifier-videos.mjs --json       audit, sortie machine ;
 *   node scripts/verifier-videos.mjs --retrograder
 *       audit puis rétrogradation dans data/referentiel.json : pour chaque
 *       mouvement proposant plusieurs vidéos, les vidéos en échec confirmé
 *       (401/403/404) passent en fin de liste, en conservant l'ordre relatif
 *       (stable). Les mouvements à une seule vidéo, et les signalements non
 *       concluants, laissent l'ordre intact. Le référentiel n'est réécrit
 *       qu'avec son sérialiseur d'origine (garde de fidélité) ; sans échec,
 *       le fichier n'est pas touché.
 *
 * Codes de sortie : 0 tout est intégrable ; 1 au moins un échec confirmé ;
 * 2 aucun échec confirmé mais au moins un résultat non concluant.
 *
 * Détection périodique : site statique, pas de temps réel — l'action
 * `.github/workflows/audit-videos.yml` (cron hebdomadaire ou manuel) lance ce
 * script puis `scripts/notifier-audit-videos.mjs`, qui tient à jour l'issue de
 * suivi des vidéos en échec. Lien avec le ticket #11 (vidéos devenues
 * indisponibles).
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FICHIER = resolve(RACINE, 'data/referentiel.json');

const OEMBED = 'https://www.youtube.com/oembed?url=';
const DELAI_MS = 10_000;
const CONCURRENCE = 4;

// --- Fonctions pures (exportées pour les tests) ------------------------------

/** Identifiant vidéo (11 caractères) depuis une URL YouTube watch ou youtu.be. */
export function extraireIdVideo(url) {
  const m = String(url).match(/[?&]v=([\w-]{11})/) ?? String(url).match(/youtu\.be\/([\w-]{11})/);
  return m ? m[1] : null;
}

/** Classe un code HTTP oEmbed. Les codes inconnus sont non concluants. */
export function classerHttp(statut) {
  if (statut === 200) return 'ok';
  if (statut === 401) return 'non-integrable';
  if (statut === 403) return 'indisponible';
  if (statut === 404) return 'absente';
  return 'a-verifier';
}

export const CLASSES_ECHEC = new Set(['non-integrable', 'indisponible', 'absente']);

/**
 * Rétrogradation stable : les vidéos en échec confirmé passent après les
 * autres, en conservant l'ordre relatif de chaque groupe. Sans échec, ou avec
 * une seule vidéo, l'ordre d'origine est conservé (aucune rotation inutile).
 */
export function retrograderVideos(videos, estEnEchec) {
  if (videos.length < 2) return videos.slice();
  const saines = [];
  const enEchec = [];
  for (const v of videos) (estEnEchec(v) ? enEchec : saines).push(v);
  return [...saines, ...enEchec];
}

/** Sérialiseur du référentiel : détecte l'indentation d'origine du fichier. */
export function detecterSerialization(brut, d) {
  const essais = [
    [1, JSON.stringify(d, null, 1)],
    [2, JSON.stringify(d, null, 2)],
    [4, JSON.stringify(d, null, 4)],
    ['\t', JSON.stringify(d, null, '\t')],
  ];
  for (const [indent, json] of essais) {
    for (const suffixe of ['', '\n']) {
      if (json + suffixe === brut) return { indent, suffixe };
    }
  }
  return null;
}

// --- Audit réseau ------------------------------------------------------------

/** Une tentative oEmbed ; renvoie { statut, http } — statut toujours défini. */
async function tentativeOembed(id) {
  const url = OEMBED + encodeURIComponent('https://www.youtube.com/watch?v=' + id);
  try {
    const reponse = await fetch(url, { signal: AbortSignal.timeout(DELAI_MS) });
    return { http: reponse.status, statut: classerHttp(reponse.status) };
  } catch {
    return { http: null, statut: 'a-verifier' };
  }
}

/** oEmbed avec une seule relance en cas de réponse non concluite. */
export async function verifierVideo(id) {
  let resultat = await tentativeOembed(id);
  if (resultat.statut === 'a-verifier') resultat = await tentativeOembed(id);
  return { id, ...resultat };
}

/** Petit pool de promesse à concurrence bornée. */
async function pool(items, worker, taille) {
  const resultats = new Array(items.length);
  let curseur = 0;
  const lancent = Array.from({ length: Math.min(taille, items.length) }, async () => {
    while (curseur < items.length) {
      const k = curseur++;
      resultats[k] = await worker(items[k]);
    }
  });
  await Promise.all(lancent);
  return resultats;
}

// --- Aide au rapport ---------------------------------------------------------

const LIBELLES = {
  ok: 'intégrable',
  'non-integrable': 'intégration désactivée par le propriétaire (401)',
  indisponible: 'vidéo privée ou supprimée (403 LOGIN_REQUIRED)',
  absente: 'identifiant inexistant (404)',
  'a-verifier': 'non concluant (timeout, 429, erreur réseau…)',
};

// --- Exécution ---------------------------------------------------------------

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--aide') || args.includes('-h')) {
    console.log('Usage : node scripts/verifier-videos.mjs [--retrograder] [--json]');
    return 0;
  }
  const modeRetrogradation = args.includes('--retrograder');
  const modeJson = args.includes('--json');

  const brut = readFileSync(FICHIER, 'utf8');
  const d = JSON.parse(brut);

  // Garde de fidélité, avant l'audit : en mode rétrogradation, le format du
  // fichier doit être reconnaissable, sinon le refus est immédiat.
  let serialisation = null;
  if (modeRetrogradation) {
    serialisation = detecterSerialization(brut, JSON.parse(brut));
    if (!serialisation) {
      console.error('Rétrogradation refusée : le format du fichier (indentation, newline final)');
      console.error('n\'a pas pu être reconnu. Réorganiser les vidéos à la main.');
      return 3;
    }
  }

  // 1. Recensement : un enregistrement par vidéo, groupé par mouvement.
  const parId = new Map(); // id → { urls:Set, mouvements:Set, sources:Set }
  for (const m of d.mouvements) {
    for (const v of m.videos) {
      const id = extraireIdVideo(v.url);
      if (!id) {
        // URL non reconnu : signalé, jamais rétrogradé.
        if (!parId.has('!!' + v.url)) parId.set('!!' + v.url, { id: null, url: v.url, mouvements: new Set([m.id]), sources: new Set(), anomalie: true });
        else parId.get('!!' + v.url).mouvements.add(m.id);
        continue;
      }
      if (!parId.has(id)) parId.set(id, { id, url: v.url, mouvements: new Set(), sources: new Set() });
      const entree = parId.get(id);
      entree.mouvements.add(m.id);
      if (v.sourceId) entree.sources.add(v.sourceId);
    }
  }

  const ids = [...parId.values()].filter((e) => e.id);
  const anomalies = [...parId.values()].filter((e) => e.anomalie);

  // 2. Audit (concurrence bornée, une relance par vidéo).
  const resultats = await pool(ids.map((e) => e.id), verifierVideo, CONCURRENCE);
  const classeParId = new Map(resultats.map((r) => [r.id, r.statut]));
  const httpParId = new Map(resultats.map((r) => [r.id, r.http]));

  // 3. Rapport.
  const compte = { ok: 0, 'non-integrable': 0, indisponible: 0, absente: 0, 'a-verifier': 0 };
  for (const r of resultats) compte[r.statut]++;
  const echecs = resultats.filter((r) => CLASSES_ECHEC.has(r.statut));
  const aVerifiers = resultats.filter((r) => r.statut === 'a-verifier');

  const totalEnregistrements = d.mouvements.reduce((n, m) => n + m.videos.length, 0);

  if (modeJson) {
    console.log(JSON.stringify({
      date: new Date().toISOString(),
      enregistrements: totalEnregistrements,
      identifiants: ids.length,
      compte,
      echecs: echecs.map((r) => ({
        id: r.id,
        http: httpParId.get(r.id),
        classe: r.statut,
        mouvements: [...parId.get(r.id).mouvements],
        sources: [...parId.get(r.id).sources],
      })),
      anomalies: anomalies.map((e) => e.url),
      aVerifiers: aVerifiers.map((r) => r.id),
    }, null, 1));
  } else {
    console.log(`Audit d'intégrabilité YouTube — ${totalEnregistrements} enregistrements, ${ids.length} identifiants distincts`);
    console.log('');
    for (const [classe, libelle] of Object.entries(LIBELLES)) {
      console.log(`  ${String(compte[classe]).padStart(4)}  ${classe.padEnd(15)} ${libelle}`);
    }
    if (echecs.length || aVerifiers.length || anomalies.length) {
      console.log('');
      for (const r of [...echecs, ...aVerifiers]) {
        const entree = parId.get(r.id);
        const mv = [...entree.mouvements].join(', ');
        const src = entree.sources.size ? [...entree.sources].join(', ') : 'sans source';
        console.log(`  ${r.id}  ${String(httpParId.get(r.id) ?? '—').padEnd(4)} ${r.statut.padEnd(15)} mv ${mv}  (${src})`);
      }
      for (const e of anomalies) {
        console.log(`  URL non YouTube : ${e.url}  (mv ${[...e.mouvements].join(', ')})`);
      }
    }
  }

  // 4. Rétrogradation (mode --retrograder uniquement).
  if (modeRetrogradation) {
    const estEnEchec = (v) => CLASSES_ECHEC.has(classeParId.get(extraireIdVideo(v.url)) ?? 'a-verifier');
    const changements = [];
    for (const m of d.mouvements) {
      if (m.videos.length < 2) continue;
      const avant = m.videos;
      const apres = retrograderVideos(avant, estEnEchec);
      if (apres.every((v, i) => v === avant[i])) continue;
      const deplacees = apres
        .map((v, i) => ({ v, i }))
        .filter(({ v, i }) => avant[i] !== v)
        .map(({ v, i }) => `${extraireIdVideo(v.url)} → position ${i + 1}/${apres.length}`);
      changements.push({ m, deplacees });
      m.videos = apres;
    }

    if (!changements.length) {
      console.log('');
      console.log('Rétrogradation : aucune réorganisation nécessaire.');
    } else {
      writeFileSync(FICHIER, JSON.stringify(d, null, serialisation.indent) + serialisation.suffixe);
      console.log('');
      console.log(`Rétrogradation : ${changements.length} mouvement(s) réorganisé(s) dans data/referentiel.json`);
      for (const { m, deplacees } of changements) {
        console.log(`  mv ${m.id} (${m.slug}) : ${deplacees.join(' ; ')}`);
      }
    }
  }

  if (echecs.length) return 1;
  if (aVerifiers.length || anomalies.length) return 2;
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then((code) => process.exit(code)).catch((erreur) => {
    console.error(erreur);
    process.exit(3);
  });
}
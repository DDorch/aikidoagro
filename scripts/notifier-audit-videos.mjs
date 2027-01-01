#!/usr/bin/env node
/**
 * Notification des échecs d'intégrabilité vidéo — pilotage de l'issue de suivi.
 *
 * Complément de `scripts/verifier-videos.mjs` (audit oEmbed) : lu le JSON de
 * l'audit, ce script tient à jour une issue GitHub unique qui recense les
 * vidéos du référentiel en échec confirmé (401 intégration désactivée, 403
 * privée/supprimée, 404 absente) :
 *
 *   - aucune issue ouverte + échecs  → l'issue est créée (corps = état +
 *     instantané machine, premier commentaire = constat) ;
 *   - issue ouverte + changements    → commentaire du comparatif + mise à jour
 *     de l'instantané dans le corps ;
 *   - issue ouverte + plus aucun échec → commentaire de clôture + fermeture ;
 *   - aucun changement               → rien (pas de bruit : on ne commente que
 *     quand quelque chose a changé).
 *
 * L'état vit dans le corps de l'issue, entre les marqueurs
 * `AUDIT-VIDEOS-SNAPSHOT-DEBUT/FIN` : les audits successifs comparent l'état
 * courant à cet instantané. Le reste du corps (rédigé une fois à la création)
 * n'est jamais écrasé — les commentaires du mainteneur sont préservés.
 *
 * Usage (déclenché par `.github/workflows/audit-videos.yml`, cron hebdomadaire
 * ou manuel) :
 *   node scripts/verifier-videos.mjs --json > audit.json
 *   node scripts/notifier-audit-videos.mjs --audit audit.json [--depot owner/repo]
 *
 * Le dépôt cible : `--depot`, sinon `GITHUB_REPOSITORY` (Actions), sinon
 * `gh repo view` (clone local). L'authentification `gh` doit porter la
 * permission `issues: write` (fournie par GITHUB_TOKEN dans l'action).
 *
 * Codes de sortie : 0 quoi qu'il arrive d'un point de vue échec vidéo (la
 * notification EST le signal) ; 3 sur erreur d'exécution (audit illisible,
 * gh en échec) — le job alors rouge, visible dans l'onglet Actions.
 */

import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const TITRE_ISSUE = 'Audit vidéo YouTube : vidéos en échec';
export const MARQUEUR_DEBUT = '<!-- AUDIT-VIDEOS-SNAPSHOT-DEBUT -->';
export const MARQUEUR_FIN = '<!-- AUDIT-VIDEOS-SNAPSHOT-FIN -->';

// --- Fonctions pures (exportées pour les tests) ------------------------------

/** Instantané normalisé : mêmes champs, ordre déterministe. */
export function construireSnapshot(echecs) {
  const normalises = echecs.map((e) => ({
    id: e.id,
    http: e.http,
    classe: e.classe,
    mouvements: [...(e.mouvements ?? [])].map(String).sort(),
    sources: [...(e.sources ?? [])].sort(),
  })).sort((a, b) => a.id.localeCompare(b.id));
  return { date: new Date().toISOString(), echecs: normalises };
}

/** Extrait l'instantané JSON du corps d'une issue ; null si absent ou cassé. */
export function extraireSnapshot(corps) {
  if (typeof corps !== 'string') return null;
  const debut = corps.indexOf(MARQUEUR_DEBUT);
  const fin = corps.indexOf(MARQUEUR_FIN);
  if (debut === -1 || fin === -1 || fin < debut) return null;
  const brut = corps.slice(debut + MARQUEUR_DEBUT.length, fin)
    .replace(/^\s*```json\s*/, '')
    .replace(/\s*```\s*$/, '');
  try {
    const d = JSON.parse(brut);
    if (!d || !Array.isArray(d.echecs)) return null;
    return d;
  } catch {
    return null;
  }
}

/** Remplace l'instantané entre marqueurs ; l'ajoute en fin de corps sinon. */
export function mettreAJourSnapshot(corps, snapshot) {
  const bloc = `${MARQUEUR_DEBUT}\n\`\`\`json\n${JSON.stringify(snapshot, null, 1)}\n\`\`\`\n${MARQUEUR_FIN}`;
  const debut = corps.indexOf(MARQUEUR_DEBUT);
  const fin = corps.indexOf(MARQUEUR_FIN);
  if (debut !== -1 && fin !== -1 && fin > debut) {
    return corps.slice(0, debut) + bloc + corps.slice(fin + MARQUEUR_FIN.length);
  }
  return corps.trimEnd() + '\n\n' + bloc + '\n';
}

/** Comparaison de deux listes d'échecs normalisés, par identifiant vidéo. */
export function comparerSnapshots(precedent, courant) {
  const parIdPrec = new Map((precedent?.echecs ?? []).map((e) => [e.id, e]));
  const parIdCour = new Map(courant.echecs.map((e) => [e.id, e]));
  return {
    nouvelles: courant.echecs.filter((e) => !parIdPrec.has(e.id)),
    disparues: (precedent?.echecs ?? []).filter((e) => !parIdCour.has(e.id)),
    changements: courant.echecs.filter((e) => {
      const av = parIdPrec.get(e.id);
      return av && (av.classe !== e.classe || av.http !== e.http);
    }),
  };
}

/** Conseil de traitement pour un mouvement porteur d'une vidéo en échec. */
export function conseil(mouvementId, nbVideos) {
  if (nbVideos > 1) return `mv ${mouvementId} (${nbVideos} vidéos : rétrograder en fin de liste ou remplacer)`;
  if (nbVideos === 1) return `mv ${mouvementId} (seule vidéo du mouvement : à remplacer)`;
  return `mv ${mouvementId} (aucune vidéo au référentiel — audit et référentiel désynchronisés ?)`;
}

/** Constat lisible : une ligne par échec, conseils par mouvement porteur. */
export function redigerConstat({ echecs, aVerifiers = [], anomalies = [] }, nbVideosParMouvement) {
  const lignes = [];
  for (const e of echecs) {
    const mvs = (e.mouvements ?? []).map((id) => conseil(id, nbVideosParMouvement.get(String(id)) ?? 0)).join(' ; ');
    const src = e.sources?.length ? e.sources.join(', ') : 'sans source';
    lignes.push(`- \`${e.id}\` — HTTP ${e.http} ${e.classe} — ${mvs || 'mouvement inconnu'} — source : ${src}`);
  }
  if (anomalies.length) {
    lignes.push(`- URL non YouTube à corriger dans le référentiel : ${anomalies.join(', ')}`);
  }
  if (aVerifiers.length) {
    lignes.push(`- ${aVerifiers.length} vidéo(s) non conclue(s) ce coup-ci (timeout, 429…) — à recontacter au prochain audit : ${aVerifiers.join(', ')}`);
  }
  return lignes.join('\n');
}

/** Corps de l'issue : présentation fixe + instantané machine entre marqueurs. */
export function construireCorps(snapshot) {
  const intro = [
    'Issue de suivi **automatique** — créée par l\'action « Audit vidéo YouTube »',
    '(`.github/workflows/audit-videos.yml`, cron hebdomadaire, déclenchement manuel',
    'possible via *Run workflow*).',
    '',
    'Elle recense les vidéos du référentiel en **échec confirmé** au test oEmbed :',
    '401 (intégration tierce désactivée par le déposeur), 403 (vidéo privée ou',
    'supprimée), 404 (identifiant inexistant). Chaque audit compare l\'état courant',
    'à l\'instantané ci-dessous : toute vidéo nouvelle, retrait ou changement d\'état',
    'déclenche un commentaire ; lorsque plus aucun échec ne subsiste, l\'issue est',
    'clôturée. Sans changement, rien n\'est publié (pas de bruit).',
    '',
    'Fermer cette issue sans traiter les échecs listés la fera recréer au prochain',
    'audit. Le traitement (remplacer, retirer, rétrograder) se décide en',
    'commentaire — contexte : ticket #11.',
  ].join('\n');
  const bloc = `${MARQUEUR_DEBUT}\n\`\`\`json\n${JSON.stringify(snapshot, null, 1)}\n\`\`\`\n${MARQUEUR_FIN}`;
  return intro + '\n\n' + bloc + '\n';
}

/** Commentaire de comparatif ; les sections vides sont tues. */
export function redigerCommentaireComparatif(diff, date) {
  const sections = [];
  if (diff.nouvelles.length) {
    sections.push(`**Nouvelles vidéos en échec (${diff.nouvelles.length}) :**\n\n` +
      diff.nouvelles.map((e) => `- \`${e.id}\` — HTTP ${e.http} ${e.classe} — ${e.mouvements.join(', ') || 'mouvement inconnu'}`).join('\n'));
  }
  if (diff.disparues.length) {
    sections.push(`**Devenues saines, retirées ou remplacées (${diff.disparues.length}) :**\n\n` +
      diff.disparues.map((e) => `- \`${e.id}\` (HTTP ${e.http} ${e.classe}, mv ${(e.mouvements ?? []).join(', ') || '?'})`).join('\n'));
  }
  if (diff.changements.length) {
    sections.push(`**Changements d'état (${diff.changements.length}) :**\n\n` +
      diff.changements.map((e) => {
        return `- \`${e.id}\` — maintenant HTTP ${e.http} ${e.classe}`;
      }).join('\n'));
  }
  if (!sections.length) return '';
  return `## Audit vidéo du ${date.slice(0, 10)} — changements constatés\n\n` +
    sections.join('\n\n') +
    '\n\nL\'instantané de l\'issue a été mis à jour.';
}

// --- Outillage gh ------------------------------------------------------------

function gh(args, { input } = {}) {
  return execFileSync('gh', args, { encoding: 'utf8', input });
}

function ecrireTempin(contenu) {
  const chemin = join(tmpdir(), `audit-videos-${process.pid}-${Date.now()}.md`);
  writeFileSync(chemin, contenu, 'utf8');
  return chemin;
}

// --- Exécution ---------------------------------------------------------------

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--aide') || args.includes('-h')) {
    console.log('Usage : node scripts/notifier-audit-videos.mjs [--audit <json>] [--depot <owner/repo>]');
    return 0;
  }
  const lire = (cle, defaut) => {
    const i = args.indexOf(cle);
    return i !== -1 && args[i + 1] ? args[i + 1] : defaut;
  };

  // 1. Audit : JSON produit par verifier-videos.mjs --json.
  const cheminAudit = resolve(lire('--audit', join(RACINE, 'audit-videos.json')));
  let audit;
  try {
    audit = JSON.parse(readFileSync(cheminAudit, 'utf8'));
  } catch (erreur) {
    console.error(`Audit illisible (${cheminAudit}) : ${erreur.message}`);
    return 3;
  }
  if (!audit || !Array.isArray(audit.echecs)) {
    console.error('Audit invalide : champ « echecs » absent — lancer `node scripts/verifier-videos.mjs --json`.');
    return 3;
  }

  // 2. Contexte référentiel : nombre de vidéos par mouvement (conseils).
  const referentiel = JSON.parse(readFileSync(resolve(RACINE, 'data/referentiel.json'), 'utf8'));
  const nbVideosParMouvement = new Map(referentiel.mouvements.map((m) => [String(m.id), m.videos.length]));

  const snapshot = construireSnapshot(audit.echecs);
  if (audit.date) snapshot.date = audit.date; // horodatage de l'audit, si présent
  const date = snapshot.date;

  // 3. Dépôt cible et issue de suivi ouverte.
  let depot = lire('--depot', process.env.GITHUB_REPOSITORY ?? '');
  if (!depot) depot = gh(['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner']).trim();
  const ouvertes = JSON.parse(gh(['issue', 'list', '--repo', depot, '--state', 'open', '--limit', '200', '--json', 'number,title,body']));
  const issue = ouvertes.find((i) => i.title === TITRE_ISSUE);

  const constat = redigerConstat(audit, nbVideosParMouvement);

  if (!issue) {
    if (!snapshot.echecs.length) {
      console.log('Aucun échec confirmé et pas d\'issue de suivi : rien à faire.');
      return 0;
    }
    const fichier = ecrireTempin(construireCorps(snapshot));
    try {
      const url = gh(['issue', 'create', '--repo', depot, '--title', TITRE_ISSUE, '--body-file', fichier]).trim();
      const numero = url.match(/\/issues\/(\d+)/)?.[1];
      if (!numero) throw new Error(`Numéro de l'issue introuvable dans : ${url}`);
      gh(['issue', 'comment', '--repo', depot, numero, '--body-file',
        ecrireTempin(`## Audit vidéo du ${date.slice(0, 10)} — constat initial\n\n` + constat + '\n')]);
      console.log(`Issue créée (#${numero}) : ${snapshot.echecs.length} échec(s) confirmé(s) — ${TITRE_ISSUE}`);
    } finally {
      unlinkSync(fichier);
    }
    return 0;
  }

  const precedent = extraireSnapshot(issue.body);
  if (!precedent) {
    console.log(`Issue #${issue.number} : instantané absent ou illisible — l'état précédent est traité comme vide.`);
  }
  const diff = comparerSnapshots(precedent, snapshot);
  const toutPropre = !snapshot.echecs.length && (precedent?.echecs?.length ?? 0) > 0;

  if (!diff.nouvelles.length && !diff.disparues.length && !diff.changements.length) {
    console.log(`Issue #${issue.number} : aucun changement depuis le dernier audit — rien à publier.`);
    return 0;
  }

  if (toutPropre) {
    const commentaire = `## Audit vidéo du ${date.slice(0, 10)} — clôture\n\n` +
      `Plus aucun échec confirmé dans le référentiel. Dernier état connu :\n\n` +
      diff.disparues.map((e) => `- \`${e.id}\` (HTTP ${e.http} ${e.classe})`).join('\n') + '\n';
    gh(['issue', 'comment', '--repo', depot, String(issue.number), '--body-file', ecrireTempin(commentaire)]);
    gh(['issue', 'close', '--repo', depot, String(issue.number)]);
    console.log(`Issue #${issue.number} clôturée : plus aucun échec confirmé.`);
    return 0;
  }

  const commentaire = redigerCommentaireComparatif(diff, date);
  gh(['issue', 'comment', '--repo', depot, String(issue.number), '--body-file', ecrireTempin(commentaire)]);
  // L'instantané est remplacé entre marqueurs ; sans marqueurs (corps modifié à
  // la main), le bloc est ajouté en fin de corps — le reste n'est jamais écrasé.
  gh(['issue', 'edit', '--repo', depot, String(issue.number), '--body-file',
    ecrireTempin(mettreAJourSnapshot(issue.body ?? '', snapshot))]);
  console.log(`Issue #${issue.number} mise à jour : ${diff.nouvelles.length} nouvelle(s), ${diff.disparues.length} disparue(s), ${diff.changements.length} changement(s) d'état.`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then((code) => process.exit(code)).catch((erreur) => {
    console.error(erreur);
    process.exit(3);
  });
}
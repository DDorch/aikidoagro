#!/usr/bin/env node
/**
 * Migration du dump SPIP (material_old_spip_website/aikidoagro.sql) vers le
 * référentiel du nouveau site Aïkido Agro.
 *
 * Sorties :
 *   - data/referentiel.json                 référentiel complet, validé par docs/schema/referentiel.schema.json
 *   - docs/import/club/*.md                 brouillons Markdown des cinq articles du club
 *   - docs/migration/rapport-migration.md   comptages, corrections, anomalies
 *
 * Script Node ESM ponctuel, versionné ; il n'est pas une dépendance du build.
 * Spécifications : docs/migration/specification-migration.md.
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DUMP = resolve(RACINE, 'material_old_spip_website/aikidoagro.sql');

// ---------------------------------------------------------------------------
// Constantes de la décision de migration
// ---------------------------------------------------------------------------

const ID_GENERIQUE = 'Kg0qELpCIGA'; // film Tissier « Aïkido fondamental » : seule vidéo générale
const MARQUEUR_AUCUNE_REFERENCE = '43'; // « Aucune référence » : note de curation, pas une source
const RUBRIQUE_TECHNIQUES = '7';
const FUSION = ['154', '180', '203']; // un seul mouvement, ID principal 154
const ID_PRINCIPAL_FUSION = '154';
const ARTICLES_CLUB = ['1', '10', '13', '14', '15'];
const NATURE_EXERCICE = new Set(['145']); // Shikko
const NATURE_JYUWAZA = new Set(['190', '193', '197']);

// Corrections de fautes manifestes (décision du ticket modèle) : ces formes ne
// deviennent pas des alias. Le titre SPIP d'origine reste dans legacyTitle.
const CORRECTIONS_LIBELLE = new Map([
  ['Katate dori (Gyaku hamni)', 'Katate dori (Gyaku hanmi)'],
]);
const CORRECTIONS_TITRE = new Set(['lkkyo', 'Ushi kaiten nage']);

// Lien mort du certificat médical → page FFAAA actuelle (inventaire des médias).
const LIEN_CERTIFICAT_MORT = 'http://telechargement.ffaaa.com/ffaaa/commissions/medicale/note-info-certificat-medical.pdf';
const LIEN_CERTIFICAT_VIVANT = 'https://aikido.com.fr/commission-medicale-les-infos-utiles-pour-bien-demarrer-la-saison/';

// Documents SPIP retenus pour la v1 (inventaire des médias) → routes du nouveau site.
const DOCS_RETENUS = new Map([
  ['2', { route: '/documents/statuts-aikido-agro-2014.pdf', titre: 'Statuts Aïkido-Agro 2014' }],
  ['3', { route: '/documents/reglement-interieur-aikido-agro-2014.pdf', titre: 'Règlement intérieur Aïkido-Agro 2014' }],
]);

// Pages du club : article SPIP → route du nouveau site.
const ROUTES_CLUB = new Map([
  ['1', '/'],
  ['10', '/club/'],
  ['13', '/club/'],
  ['14', '/club/'],
  ['15', '/infos-pratiques/'],
]);

// Groupes de mots-clés SPIP → familles du référentiel.
const FAMILLES = [
  ['techniques', '2'],
  ['attaques', '3'],
  ['situations', '4'],
  ['progressions', '5'],
  ['sources', '6'],
];

// ---------------------------------------------------------------------------
// Parseur du dump MySQL/SPIP
// ---------------------------------------------------------------------------

function loadDump(path) {
  const sql = readFileSync(path, 'utf8');

  function unquoteMySQL(s) {
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c !== '\\') { out += c; continue; }
      const n = s[++i];
      switch (n) {
        case '0': out += '\0'; break;
        case 'n': out += '\n'; break;
        case 'r': out += '\r'; break;
        case 't': out += '\t'; break;
        case 'Z': out += '\x1a'; break;
        case 'b': out += '\b'; break;
        default: out += n;
      }
    }
    return out;
  }

  function parseTuple(t) {
    const fields = [];
    let cur = '', inQ = false, quoted = false, i = 0;
    while (i < t.length) {
      const c = t[i];
      if (inQ) {
        if (c === '\\') { cur += t[i] + t[i + 1]; i += 2; continue; }
        if (c === "'") { inQ = false; i++; continue; }
        cur += c; i++; continue;
      }
      if (c === "'") {
        if (cur.trim() === '') cur = '';
        inQ = true; quoted = true; i++; continue;
      }
      if (c === ',') { fields.push([cur, quoted]); cur = ''; quoted = false; i++; continue; }
      cur += c; i++;
    }
    fields.push([cur, quoted]);
    return fields.map(([f, q]) => {
      if (!q) return f.trim() === 'NULL' ? null : f.trim();
      return unquoteMySQL(f);
    });
  }

  function parseInserts(table) {
    const colRe = new RegExp('INSERT INTO `' + table + '` \\(([^)]*)\\) VALUES\\s*', 'g');
    const rows = [];
    let m;
    while ((m = colRe.exec(sql))) {
      let i = colRe.lastIndex;
      let depth = 0, inQ = false, start = -1;
      for (; i < sql.length; i++) {
        const c = sql[i];
        if (inQ) {
          if (c === '\\') { i++; continue; }
          if (c === "'") inQ = false;
          continue;
        }
        if (c === "'") { inQ = true; if (start === -1) start = i - 1; continue; }
        if (c === '(') { if (start === -1) start = i; depth++; continue; }
        if (c === ')') {
          depth--;
          if (depth === 0 && start !== -1) { rows.push(parseTuple(sql.slice(start + 1, i))); start = -1; }
          continue;
        }
        if (c === ';' && depth === 0) break;
      }
      colRe.lastIndex = i;
    }
    return rows;
  }

  return { parseInserts };
}

// ---------------------------------------------------------------------------
// Normalisation et conversion SPIP → Markdown
// ---------------------------------------------------------------------------

function slugify(texte) {
  return texte
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normaliserLabel(label) {
  // Comparaison de libellés : insensible à la casse et aux espaces multiples.
  return label.trim().toLowerCase().replace(/\s+/g, ' ');
}

const RE_IFRAME = /<iframe[^>]*src="([^"]*)"[^>]*>[\s\S]*?<\/iframe>/gi;
const RE_YT_LIEN = /https?:\/\/(?:www\.)?(?:youtube\.com\/[\w./?&=%#-]*|youtu\.be\/[\w?&=%#-]*)/gi;
const RE_URL = /https?:\/\/[^\s\])>"]+/g;

function extraireVideos(texte) {
  // Parcourt le texte dans l'ordre ; remonte les vidéos YouTube (iframes et
  // liens simples) avec le marqueur Omote/Ura courant, le cas échéant.
  const events = [];
  const re = /(<iframe[^>]*src="([^"]*)"[^>]*>[\s\S]*?<\/iframe>)|(https?:\/\/(?:www\.)?(?:youtube\.com\/[\w./?&=%#-]*|youtu\.be\/[\w?&=%#-]*))|(\{\{\{([^}]*)\}\}\})/g;
  let marque = null;
  let m;
  while ((m = re.exec(texte)) !== null) {
    if (m[4] !== undefined) {
      const lib = m[5].trim();
      const v = lib.match(/^(omote|ura)\b/i);
      marque = v ? v[1].toLowerCase() : null;
      continue;
    }
    const src = m[2] ?? m[3];
    const idm = String(src).match(/(?:youtube\.com\/embed\/|youtube-nocookie\.com\/embed\/|youtu\.be\/|v=|\/shorts\/|\/v\/)([\w-]{11})/);
    if (!idm) continue;
    const sm = String(src).match(/[?&](?:start|t)=(\d+)/);
    const start = sm ? parseInt(sm[1], 10) : null;
    events.push({
      id: idm[1],
      start,
      url: 'https://www.youtube.com/watch?v=' + idm[1] + (start !== null ? '&t=' + start : ''),
      variante: marque,
    });
  }
  return events;
}

function spipVersMarkdown(texte, reecritureLien = null) {
  let t = texte;
  // Commentaires HTML, scripts, widgets.
  t = t.replace(/<!--[\s\S]*?-->/g, '');
  t = t.replace(/<script[\s\S]*?<\/script>/gi, '');
  t = t.replace(/<div class="elfsight[^>]*>[\s\S]*?<\/div>/gi, '');
  // Titres SPIP {{{...}}} → titres Markdown.
  t = t.replace(/\{\{\{([^}]*)\}\}\}/g, (_, s) => '## ' + s.trim());
  // Liens [texte->url] → Markdown.
  t = t.replace(/\[([^\]]*?)->([^\]]*?)\]/g, (_, label, url) => {
    const cible = reecritureLien ? reecritureLien(url) : url;
    if (cible === null) return label;
    if (label.trim() === cible) return cible;
    return '[' + label.trim() + '](' + cible + ')';
  });
  // Notation [texte|autre] : lien si « autre » est une URL, sinon texte entre parenthèses.
  t = t.replace(/\[([^\]|]*)\|([^\]]*)\]/g, (_, a, b) => {
    const bb = b.trim();
    if (/^https?:\/\//.test(bb)) {
      const cible = reecritureLien ? reecritureLien(bb) : bb;
      return '[' + a.trim() + '](' + cible + ')';
    }
    return a.trim() + ' (' + bb + ')';
  });
  // Annotations SPIP {(texte)}.
  t = t.replace(/\{\(([^)]*)\)\}/g, '($1)');
  // Liens auteur [?Nom].
  t = t.replace(/\[\?([^\]]*)\]/g, '$1');
  // Mots SPIP {{...}} → texte nu.
  t = t.replace(/\{\{([^}|]*)\|([^\]]*)\}\}/g, (_, a, b) => (b.trim() || a.trim()));
  t = t.replace(/\{\{([^}]*)\}\}/g, '$1');
  // Documents incorporés <docN|...> et <docN>.
  t = t.replace(/<doc\d+(?:\|[^>]*)?>/g, '');
  // Iframes restantes (cartes, lecteurs Google Maps) : retirées.
  t = t.replace(RE_IFRAME, '');
  // Listes SPIP.
  t = t.replace(/^-\* /gm, '- ');
  // Lien mort du certificat médical → source FFAAA actuelle.
  if (t.includes(LIEN_CERTIFICAT_MORT)) {
    t = t.split(LIEN_CERTIFICAT_MORT).join(LIEN_CERTIFICAT_VIVANT);
  }
  // Espaces et lignes vides.
  t = t.replace(/\r\n/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  return t.trim();
}

// ---------------------------------------------------------------------------
// Lecture du corpus
// ---------------------------------------------------------------------------

const { parseInserts } = loadDump(DUMP);
const articles = parseInserts('spip_articles');
const mots = parseInserts('spip_mots');
const liensMots = parseInserts('spip_mots_liens');

const articleParId = new Map(articles.map((a) => [a[0], a]));
const motParId = new Map(mots.map((m) => [m[0], m]));
const tagsDe = (idArticle) =>
  liensMots
    .filter((l) => l[2] === 'article' && l[1] === idArticle)
    .map((l) => motParId.get(l[0]))
    .filter(Boolean);

const MOVEMENTS_SOURCE = articles
  .filter((a) => a[4] === RUBRIQUE_TECHNIQUES && a[10] === 'publie')
  .sort((a, b) => Number(a[0]) - Number(b[0]));

if (MOVEMENTS_SOURCE.length !== 159) {
  throw new Error('Attente de 159 articles de mouvement, lu ' + MOVEMENTS_SOURCE.length);
}

// ---------------------------------------------------------------------------
// Entités (techniques, attaques, situations, progressions, sources)
// ---------------------------------------------------------------------------

function nomCanoniqueMot(m) {
  const brut = m[1].trim();
  return CORRECTIONS_LIBELLE.get(brut) ?? brut;
}

function descriptionMot(m) {
  const parties = [m[2], m[3]].map((p) => (p || '').trim()).filter(Boolean);
  if (parties.length === 0) return '';
  return spipVersMarkdown(parties.join('\n\n'));
}

function urlExplicite(...champs) {
  for (const c of champs) {
    const m = (c || '').match(RE_URL);
    if (m) return m[0].replace(/[.,)\-]+$/, '');
  }
  return null;
}

function construireEntites() {
  const entites = { techniques: [], attaques: [], situations: [], progressions: [], sources: [] };
  for (const [cle, groupe] of FAMILLES) {
    for (const m of mots.filter((x) => x[4] === groupe)) {
      if (m[0] === MARQUEUR_AUCUNE_REFERENCE) continue; // note de curation, pas une entité
      const nom = nomCanoniqueMot(m);
      const e = { id: slugify(nom), nom, legacyIds: [m[0]] };
      if (cle === 'sources') {
        const url = urlExplicite(m[2], m[3]);
        if (url) e.url = url;
      }
      const desc = descriptionMot(m);
      if (desc) {
        // Une description réduite à la seule URL déjà reprise dans source.url est omise.
        const sansUrl = desc.replace(RE_URL, '').replace(/[\s.,()[\]]+/g, '');
        if (sansUrl.length > 0) e.description = desc;
      }
      entites[cle].push(e);
    }
  }
  return entites;
}

// ---------------------------------------------------------------------------
// Mouvements
// ---------------------------------------------------------------------------

function construireMouvements(entites) {
  const entiteParLegacy = new Map();
  for (const [cle, liste] of FAMILLES) {
    for (const e of entites[cle]) entiteParLegacy.set(e.legacyIds[0], { famille: cle, entite: e });
  }
  const motDeEntite = (famille, entiteId) =>
    mots.find((m) => m[4] === FAMILLES.find((f) => f[0] === famille)[1] && slugify(nomCanoniqueMot(m)) === entiteId) ?? null;

  const mouvements = [];
  const anomalies = [];
  const vues = new Map(); // id article principal → { mvt, segments, slots }

  for (const a of MOVEMENTS_SOURCE) {
    const id = a[0];
    const dansFusion = FUSION.includes(id);
    if (dansFusion && id !== ID_PRINCIPAL_FUSION) continue; // absorbé par 154

    // Articles du groupe fusionné : agrégation des vidéos et des tags.
    const membres = dansFusion ? FUSION.map((f) => articleParId.get(f)) : [a];
    const tags = new Map(); // idMot → mot
    const textes = [];
    for (const mem of membres) {
      for (const t of tagsDe(mem[0])) tags.set(t[0], t);
      textes.push(mem[7] || '');
    }

    // Correction 201 : taguée Ikkyo, le titre et la décision disent Nikyo.
    if (id === '201' && tags.has('4')) {
      tags.delete('4');
      tags.set('13', motParId.get('13'));
      anomalies.push('Article 201 : tag technique Ikkyo (4) corrigé en Nikyo (13), conformément au titre « Suwari waza, Kata dori, Nikyo ».');
    }

    let parGroupe = { '2': [], '3': [], '4': [], '5': [], '6': [] };
    const repartir = (listeMots) => {
      const p = { '2': [], '3': [], '4': [], '5': [], '6': [] };
      for (const t of listeMots) p[t[4]].push(t);
      return p;
    };
    parGroupe = repartir([...tags.values()]);

    // 190 sans tag : situation et attaque reconstruites depuis le titre.
    if (id === '190' && parGroupe['4'].length === 0 && parGroupe['3'].length === 0) {
      const segments = a[2].split(',').map((s) => s.trim()).filter(Boolean);
      const sit = entites.situations.find((e) => normaliserLabel(e.nom) === normaliserLabel(segments[0]));
      const att = entites.attaques.find((e) => normaliserLabel(e.nom) === normaliserLabel(segments[1]));
      if (sit) parGroupe['4'].push(motDeEntite('situations', sit.id));
      if (att) parGroupe['3'].push(motDeEntite('attaques', att.id));
      anomalies.push('Article 190 : sans tag, situation et attaque reconstruites depuis le titre « ' + a[2] + ' ».');
    }

    const nature = NATURE_EXERCICE.has(id) ? 'exercice'
      : NATURE_JYUWAZA.has(id) ? 'jyuwaza'
      : 'combinaison';

    const situationMot = parGroupe['4'][0] ?? null;
    const attaqueMot = parGroupe['3'][0] ?? null;
    const techniqueMot = nature === 'jyuwaza' ? null : (parGroupe['2'][0] ?? null);
    const entDe = (mot) => (mot ? entiteParLegacy.get(mot[0])?.entite ?? null : null);
    const situation = entDe(situationMot);
    const attaque = entDe(attaqueMot);
    const technique = entDe(techniqueMot);

    // Titre généré : situation, attaque, technique ; « Jyuwaza » en place de la
    // technique ; exercice : libellé conservé.
    let titre;
    if (nature === 'exercice') {
      titre = a[2].trim();
    } else {
      const segments = [];
      if (situation) segments.push(situation.nom);
      if (attaque) segments.push(attaque.nom);
      segments.push(nature === 'jyuwaza' ? 'Jyuwaza' : (technique ? technique.nom : ''));
      titre = segments.filter(Boolean).join(', ');
    }
    const slug = slugify(titre);

    // Vidéos : agrégées dans l'ordre des membres, dédoublonnées par URL normalisée.
    const videos = [];
    const vus = new Set();
    for (const texteMembre of textes) {
      for (const ev of extraireVideos(texteMembre)) {
        if (vus.has(ev.url)) continue;
        vus.add(ev.url);
        const v = { url: ev.url, generique: ev.id === ID_GENERIQUE };
        if (ev.variante) v.variantes = [ev.variante];
        videos.push(v);
      }
    }

    // Description : texte hors iframes et liens YouTube. Les liens artN sont
    // réécrits dans une seconde passe, une fois toutes les routes connues.
    const texteHorsVideos = textes
      .join('\n')
      .replace(RE_IFRAME, '')
      .replace(RE_YT_LIEN, '');
    const description = spipVersMarkdown(texteHorsVideos);

    // Progressions et sources.
    const progressions = parGroupe['5'].map((t) => entDe(t)?.id).filter(Boolean);
    const sources = [];
    for (const t of parGroupe['6']) {
      if (t[0] === MARQUEUR_AUCUNE_REFERENCE) continue;
      const e = entDe(t);
      if (e) sources.push(e.id);
    }

    const mvt = {
      id,
      slug,
      nature,
      ...(situation ? { situationId: situation.id } : {}),
      ...(attaque ? { attaqueId: attaque.id } : {}),
      ...(technique ? { techniqueId: technique.id } : {}),
      videos,
      progressions: [...new Set(progressions)],
      sources: [...new Set(sources)],
      ...(description ? { description } : {}),
      legacyIds: dansFusion ? [...FUSION] : [id],
      legacyTitle: a[2].trim(),
    };
    mouvements.push(mvt);
    vues.set(id, {
      mvt,
      segments: a[2].split(',').map((s) => s.trim()).filter(Boolean),
      slots: [situationMot, attaqueMot, techniqueMot].filter(Boolean),
    });
  }

  return { mouvements, anomalies, vues };
}

// ---------------------------------------------------------------------------
// Alias : formes de titre différant substantiellement du libellé canonique
// ---------------------------------------------------------------------------

function calculerAlias(entites, vues) {
  const parId = new Map();
  for (const [cle, liste] of FAMILLES) for (const e of entites[cle]) parId.set(e.id, { cle, e });

  const alias = [];
  for (const [, vue] of vues) {
    if (vue.mvt.nature === 'exercice') continue; // titre = libellé conservé, pas situation × attaque × technique
    vue.slots.forEach((mot, index) => {
      const cible = parId.get(slugify(nomCanoniqueMot(mot)));
      if (!cible) return;
      const surface = vue.segments[index];
      if (surface === undefined) return;
      if (CORRECTIONS_TITRE.has(surface)) return; // faute corrigée, pas un alias
      if (normaliserLabel(surface) === normaliserLabel(cible.e.nom)) return; // casse/espaces seulement
      alias.push({ entiteId: cible.e.id, entite: cible.e.nom, forme: surface, mouvement: vue.mvt.id });
    });
  }

  // Regroupement par entité.
  const parEntite = new Map();
  for (const a of alias) {
    if (!parEntite.has(a.entiteId)) parEntite.set(a.entiteId, []);
    parEntite.get(a.entiteId).push(a);
  }
  for (const [entiteId, liste] of parEntite) {
    const { e } = parId.get(entiteId);
    e.alias = [...new Set(liste.map((a) => a.forme))];
  }
  return alias;
}

// ---------------------------------------------------------------------------
// Brouillons du club
// ---------------------------------------------------------------------------

function brouillonClub(a, artVersRoute) {
  const id = a[0];
  const titre = a[2].trim();
  const brut = a[7] || '';
  const markdown = spipVersMarkdown(brut, (url) => {
    const interne = url.match(/spip\.php\?page=article&(?:amp;)?id_article=(\d+)/);
    if (interne) return ROUTES_CLUB.get(interne[1]) ?? url;
    const libre = url.match(/aikidoagro\.free\.fr\/.*id_article=(\d+)/);
    if (libre && ROUTES_CLUB.has(libre[1])) return ROUTES_CLUB.get(libre[1]);
    const art = url.match(/^art(\d+)$/);
    if (art && artVersRoute.has(art[1])) return artVersRoute.get(art[1]);
    return url;
  });
  const docs = [];
  for (const m of brut.matchAll(/<doc(\d+)(?:\|[^>]*)?>/g)) {
    const retenu = DOCS_RETENUS.get(m[1]);
    if (retenu) docs.push('- [' + retenu.titre + '](' + retenu.route + ')');
  }
  const front = [
    '---',
    'sourceArticleId: "' + id + '"',
    'sourceTitle: "' + titre.replace(/"/g, '\\"') + '"',
    'pageCible: "' + (ROUTES_CLUB.get(id) ?? '') + '"',
    '---',
    '',
  ].join('\n');
  const corps = markdown + (docs.length ? '\n\nDocuments retenus :\n' + docs.join('\n') + '\n' : '');
  return front + '\n' + corps;
}

// ---------------------------------------------------------------------------
// Rapport de migration
// ---------------------------------------------------------------------------

function ecrireRapport(ctx) {
  const { entites, mouvements, anomalies, compteurs } = ctx;
  const L = [];
  L.push('# Rapport de migration SPIP');
  L.push('');
  L.push('Produit par `scripts/migrate-spip.mjs` à partir de `material_old_spip_website/aikidoagro.sql`.');
  L.push('Sorties : `data/referentiel.json`, `docs/import/club/`, ce rapport.');
  L.push('');
  L.push('## Comptages');
  L.push('');
  L.push('| Élément | Attendu (spécification) | Obtenu |');
  L.push('| --- | --- | --- |');
  const cmp = (label, attendu, obtenu) => L.push('| ' + label + ' | ' + attendu + ' | ' + obtenu + ' |');
  cmp('Articles rubrique Techniques', '159', compteurs.articlesSource);
  cmp('Mouvements après fusion', '157', mouvements.length);
  cmp('Techniques', '21', entites.techniques.length);
  cmp('Attaques', '17', entites.attaques.length);
  cmp('Situations', '6 (dont Jo dori sans mouvement)', entites.situations.length + (compteurs.joDoriSansMouvement ? ' (Jo dori sans mouvement)' : ''));
  cmp('Progressions', '15', entites.progressions.length);
  cmp('Sources', '9 (marqueur « Aucune référence » exclu)', entites.sources.length);
  cmp('Occurrences vidéo brutes', '218', compteurs.occurrences);
  cmp('Identifiants YouTube distincts', '175', compteurs.ids);
  cmp('Enregistrements vidéo', '216', compteurs.enregistrements);
  cmp('URL vidéo distinctes', '214', compteurs.urls);
  cmp('Mouvements sans vidéo', '8', compteurs.sansVideo.join(', '));
  cmp('Mouvements à vidéo générale seule', '9', compteurs.generiqueSeule);
  cmp('Descriptions de mouvements', '73', compteurs.descriptionsMouvement);
  cmp('Descriptions de mots-clés', '23 dont le marqueur', compteurs.descriptionsMot + ' dans le JSON + ' + compteurs.descriptionsUrlSeule + ' réduites à leur URL (reprises dans source.url) + 1 note de curation ci-dessous');
  cmp('Brouillons du club', '5', compteurs.brouillons);
  L.push('');
  L.push('## Fusions et corrections');
  L.push('');
  L.push('- Fusion 154/180/203 en un seul mouvement (ID principal 154, `legacyIds` 154, 180, 203) ; vidéos dédoublonnées par URL normalisée.');
  L.push('- Article 201 : tag technique Ikkyo (4) corrigé en Nikyo (13).');
  L.push('- Article 190 : sans tag ; situation (Tachi waza) et attaque (Shomen uchi) reconstruites depuis le titre ; nature jyuwaza.');
  L.push('- Articles 190, 193, 197 : nature jyuwaza, sans technique.');
  L.push('- Article 145 (Shikko) : nature exercice.');
  L.push('- Libellé « Katate dori (Gyaku hamni) » corrigé en « Katate dori (Gyaku hanmi) ».');
  L.push('- Fautes de titre corrigées dans les titres générés, non propagées comme alias : « lkkyo » → Ikkyo, « Ushi kaiten nage » → Uchi kaiten nage.');
  L.push('');
  L.push('## Alias migrés');
  L.push('');
  if (compteurs.alias.length === 0) {
    L.push('Aucun.');
  } else {
    L.push('| Entité | Alias | Mouvements concernés |');
    L.push('| --- | --- | --- |');
    const par = new Map();
    for (const a of compteurs.alias) {
      if (!par.has(a.forme + '\u0000' + a.entiteId)) par.set(a.forme + '\u0000' + a.entiteId, { a, mouvements: [] });
      par.get(a.forme + '\u0000' + a.entiteId).mouvements.push(a.mouvement);
    }
    for (const { a, mouvements: mvts } of par.values()) {
      L.push('| ' + a.entite + ' | ' + a.forme + ' | ' + [...new Set(mvts)].join(', ') + ' |');
    }
  }
  L.push('');
  L.push('## Note de curation « Aucune référence »');
  L.push('');
  L.push('Le mot-clé SPIP 43 « Aucune référence » n\'est pas une source (décision du ticket modèle). Sa note : « ' + compteurs.noteAucuneReference + ' ». Elle est conservée ici, hors du modèle public.');
  L.push('');
  L.push('## Vidéos');
  L.push('');
  L.push('- Identité d\'une vidéo : (identifiant YouTube, horodatage `start`). URL normalisée `https://www.youtube.com/watch?v=<id>` avec `&t=<start>` ; paramètres de suivi (`si`, etc.) écartés.');
  L.push('- `generique: true` uniquement pour ' + ID_GENERIQUE + ' (film Tissier « Aïkido fondamental »).');
  L.push('- Variantes omote/ura renseignées uniquement lorsque le texte du corpus les nomme explicitement.');
  L.push('');
  L.push('## Anomalies rencontrées');
  L.push('');
  if (anomalies.length === 0) L.push('Aucune.');
  else for (const x of anomalies) L.push('- ' + x);
  L.push('');
  L.push('## Hors périmètre (non migré)');
  L.push('');
  L.push('- Actualités (25 billets publiés 2015–2024), brochures, fiches d\'inscription, pages contact et auteurs.');
  L.push('- Aucune table d\'anciennes URL, aucune redirection (décision Q5-C) ; l\'ancien site reste l\'archive.');
  L.push('');
  return L.join('\n');
}

// ---------------------------------------------------------------------------
// Exécution
// ---------------------------------------------------------------------------

function principal() {
  const entites = construireEntites();
  const { mouvements, anomalies, vues } = construireMouvements(entites);
  const alias = calculerAlias(entites, vues);

  // Jo dori sans mouvement ?
  const situationsUtilisees = new Set(mouvements.map((m) => m.situationId).filter(Boolean));
  const joDori = entites.situations.find((e) => e.id === 'jo-dori');
  const joDoriSansMouvement = Boolean(joDori && !situationsUtilisees.has(joDori.id));

  // Routes des mouvements (réécriture des liens internes artN).
  const routeDe = (m) => '/mouvements/' + m.id + '-' + m.slug + '/';
  const artVersRoute = new Map();
  for (const m of mouvements) for (const legacy of m.legacyIds) artVersRoute.set(legacy, routeDe(m));
  for (const m of mouvements) {
    if (m.description) {
      // Liens internes : `[texte->artN]` et `[texte->N]` (les deux syntaxes
      // cohabitent dans le corpus, par exemple à l'article 190).
      m.description = m.description.replace(/\]\((?:art)?(\d+)\)/g, (tout, n) => {
        const route = artVersRoute.get(n);
        if (!route) return tout;
        return '](' + route + ')';
      });
    }
  }

  // Comptages.
  let occurrences = 0;
  for (const a of MOVEMENTS_SOURCE) occurrences += extraireVideos(a[7] || '').length;
  const compteurs = {
    articlesSource: MOVEMENTS_SOURCE.length,
    occurrences,
    ids: new Set(),
    enregistrements: 0,
    urls: new Set(),
    sansVideo: [],
    generiqueSeule: 0,
    descriptionsMouvement: 0,
    descriptionsMot: 0,
    brouillons: 0,
    alias,
    mouvementsSansSource: [],
    noteAucuneReference: '',
    joDoriSansMouvement,
  };
  for (const m of mouvements) {
    if (m.videos.length === 0) compteurs.sansVideo.push(m.id);
    else {
      compteurs.enregistrements += m.videos.length;
      for (const v of m.videos) {
        compteurs.urls.add(v.url);
        compteurs.ids.add(v.url.match(/[?&]v=([\w-]{11})/)[1]);
      }
      if (m.videos.every((v) => v.generique)) compteurs.generiqueSeule++;
    }
    if (m.description) compteurs.descriptionsMouvement++;
    if (m.sources.length === 0) compteurs.mouvementsSansSource.push(m.id);
  }
  for (const [cle] of FAMILLES) for (const e of entites[cle]) if (e.description) compteurs.descriptionsMot++;
  // Descriptions de mots-clés réduites à leur seule URL (non reprises dans le JSON).
  let descUrlSeule = 0;
  for (const m of mots) {
    if (m[0] === MARQUEUR_AUCUNE_REFERENCE || !FAMILLES.some(([, g]) => g === m[4])) continue;
    const desc = descriptionMot(m);
    if (!desc) continue;
    const sansUrl = desc.replace(RE_URL, '').replace(/[\s.,()[\]]+/g, '');
    if (sansUrl.length === 0) descUrlSeule++;
  }
  compteurs.descriptionsUrlSeule = descUrlSeule;
  const noteMot = motParId.get(MARQUEUR_AUCUNE_REFERENCE);
  compteurs.noteAucuneReference = noteMot ? (noteMot[3] || noteMot[2]).trim() : '';
  compteurs.ids = compteurs.ids.size;
  compteurs.urls = compteurs.urls.size;

  // Sorties.
  const referentiel = {
    techniques: entites.techniques,
    attaques: entites.attaques,
    situations: entites.situations,
    progressions: entites.progressions,
    sources: entites.sources,
    mouvements,
  };
  mkdirSync(resolve(RACINE, 'data'), { recursive: true });
  writeFileSync(resolve(RACINE, 'data/referentiel.json'), JSON.stringify(referentiel, null, 2) + '\n', 'utf8');

  mkdirSync(resolve(RACINE, 'docs/import/club'), { recursive: true });
  for (const id of ARTICLES_CLUB) {
    const a = articleParId.get(id);
    if (!a) throw new Error('Article club absent du dump : ' + id);
    const nom = slugify(a[2].trim().replace(/^\d+\.\s*/, ''));
    writeFileSync(resolve(RACINE, 'docs/import/club', 'article-' + id + '-' + nom + '.md'), brouillonClub(a, artVersRoute), 'utf8');
    compteurs.brouillons++;
  }

  mkdirSync(resolve(RACINE, 'docs/migration'), { recursive: true });
  writeFileSync(resolve(RACINE, 'docs/migration/rapport-migration.md'), ecrireRapport({ entites, mouvements, anomalies, compteurs }), 'utf8');

  console.log('Migration terminée.');
  console.log('- mouvements :', mouvements.length);
  console.log('- vidéos :', compteurs.enregistrements, 'enregistrements /', compteurs.occurrences, 'occurrences /', compteurs.ids, 'IDs /', compteurs.urls, 'URLs');
  console.log('- sans vidéo :', compteurs.sansVideo.join(', '));
  console.log('- vidéo générale seule :', compteurs.generiqueSeule);
  console.log('- descriptions mouvement :', compteurs.descriptionsMouvement, '/ mots-clés :', compteurs.descriptionsMot);
  console.log('- alias :', compteurs.alias.length);
}

principal();
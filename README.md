# Aïkido Agro — site statique

Site statique du club d'aïkido Aïkido Agro : référentiel des techniques
(157 mouvements, vidéos de référence, sources) et révision espacée « mouvement
→ vidéo » (FSRS, données locales). Carte de travail : issue DDorch/aikidoagro#1.

Ancien site SPIP (`aikidoagro.free.fr`) : conservé en ligne comme archive, hors
de ce dépôt (archive locale dans `material_old_spip_website/`, ignorée par git).

## Pile

- [Astro](https://astro.build) (statique, `base: /aikidoagro/`, trailing slashes)
- Tailwind CSS 4 (plugin Vite)
- Îles [Vue](https://vuejs.org) pour la page Réviser
- [Pagefind](https://pagefind.app) pour la recherche (indexé après le build)
- [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) pour la révision espacée

## Commandes

```bash
npm install          # dépendances
npm run dev          # serveur de développement
npm run validate     # valide data/referentiel.json (schéma + intégrité + critères)
npm run migrate      # régénère data/referentiel.json depuis le dump SPIP (ponctuel)
npm run build        # astro build + pagefind (postbuild)
npm run preview      # sert dist/
```

Note : la télémétrie d'Astro écrit dans le répertoire de config utilisateur ; en
environnement sandboxé, lancer avec `XDG_CONFIG_HOME=/tmp/xdg-config` et
`ASTRO_TELEMETRY_DISABLED=1`.

## Données

- `data/referentiel.json` — référentiel unique (mouvements, techniques,
  attaques, situations, progressions, sources). Généré par
  `scripts/migrate-spip.mjs` depuis le dump SPIP ; ne pas éditer à la main.
- `scripts/validate-data.mjs` — validation JSON Schema
  (`docs/schema/referentiel.schema.json`), intégrité référentielle et critères
  d'acceptation. Échoue le build en cas de rupture.
- `docs/migration/rapport-migration.md` — rapport de migration (fusions,
  corrections, alias, anomalies, note « Aucune référence »).
- `docs/import/club/` — brouillons Markdown des cinq articles du club
  (points de départ des pages éditoriales).

## Pages

| Route | Contenu |
|---|---|
| `/` | Accueil (synthèse club, playlist YouTube, Instagram) |
| `/club/` | Le Club : qu'est-ce que l'aïkido, comité directeur, statuts/règlement |
| `/infos-pratiques/` | Source unique : horaires, tarifs, dojos, enseignants, documents |
| `/techniques/` | Hub : annuaire des mots-clés + liste filtrable des 157 mouvements |
| `/techniques/<id>/`, `/attaques/…`, `/situations/…`, `/progressions/…`, `/sources/…` | Pages d'entités |
| `/mouvements/<id>-<slug>/` | Pages mouvement (vidéos, description, sources) |
| `/reviser/` | Révision espacée (îles Vue, IndexedDB, export/import JSON) |
| `/recherche/` | Recherche Pagefind (exclue de l'index, noindex) |

Les pages Réviser, Recherche et 404 portent `noindex` et sont hors index
Pagefind (pas de `data-pagefind-body`).

## Médias (`public/`)

Sélection v1 fixée par `docs/media/inventaire-ftp.md` : logo, favicon,
statuts 2014, règlement intérieur 2014, guide du débutant FFAAA, reishiki
FFAAA. Les droits de rediffusion des documents FFAAA restent à confirmer ;
sinon, pointer vers la source officielle.

## Déploiement

GitHub Pages via `.github/workflows/deploy.yml` (validation des données,
build, index Pagefind, déploiement de `dist/`). Base du site : `/aikidoagro/`.
Aucune redirection n'est mise en place depuis l'ancien site (décision Q5-C de
la carte #1) : l'ancien site reste une archive.

## Points de contenu à valider avant mise en ligne

1. Valeurs club 2026-2027 (horaires, tarifs, dojos, siège, email, comité
   directeur, version des statuts) — décisions du ticket #4 ;
2. Embed Instagram : intégrer le code d'embed officiel du dernier post (modèle
   commenté dans `src/pages/index.astro`) ;
3. Accord FFAAA pour les documents hébergés localement.
# Spécification de migration SPIP

## Statut et périmètre

Spécification issue du ticket « Spécifier la migration des données, les identifiants et les redirections » (carte #1, ticket #6). Elle décrit le passage du dump SPIP au référentiel du nouveau site ; elle n'implémente pas encore le script ni les données.

Source unique : `material_old_spip_website/aikidoagro.sql`, conservé hors Git. Le site live n'est pas une source de migration.

Décisions retenues :

- un seul fichier de données, `data/referentiel.json`, validé par le schéma racine ;
- les textes existants sont migrés, sans invention ;
- les cinq articles du club retenus sont extraits en brouillons Markdown puis édités ;
- les URL du nouveau site sont stables et lisibles ;
- **aucune table de correspondance ancienne→nouvelle URL et aucune redirection** ne sont produites (Q5-C) ; l'ancien site reste l'archive ;
- la migration est un script Node ESM ponctuel, versionné, complété par une validation JSON Schema et une vérification d'intégrité référentielle ;
- l'identité d'une vidéo est son URL normalisée, horodatage `start` inclus. Les liens YouTube simples sont des vidéos.

## Sorties

- `data/referentiel.json` : référentiel complet, un seul objet JSON racine.
- `docs/schema/referentiel.schema.json` : schéma cible, avec le champ `slug` de mouvement.
- `docs/import/club/` : brouillons Markdown des cinq articles du club, avec leur `sourceArticleId`.
- `docs/migration/rapport-migration.md` : rapport de migration (comptages, anomalies, corrections).
- Aucun fichier de correspondance d'anciennes URL, aucun plan de redirection.

Le script de migration produit ces artefacts ; le site ne les régénère pas au build. Les pages publiées du club sont éditées à la main à partir des brouillons.

## Périmètre

### Référentiel

- 159 articles de la rubrique Techniques, ramenés à **157 mouvements** après fusion de 154/180/203.
- Vocabulaires : **21 techniques, 17 attaques, 6 situations (5 utilisées, `Jo dori` vide mais conservée), 15 progressions, 9 références** (le marqueur « Aucune référence » n'est pas une entité).
- **23 descriptions** de mots-clés existantes (9 attaques, 3 situations, 2 progressions, 9 références dont le marqueur).
- **73 articles de mouvement** avec du texte hors vidéo ; les 86 autres n'ont que des vidéos.
- **8 mouvements sans vidéo** : 49, 51, 59, 60, 63, 105, 190, 193.
- Les 25 actualités publiées (2015–2024) ne sont pas migrées.

### Pages du club

Articles sources retenus : **1** (Édito), **10** (statuts et règlement), **13** (Qu'est-ce que l'Aïkido ?), **14** (comité directeur), **15** (infos pratiques).

Ils alimentent `Accueil`, `Le Club` et `Infos pratiques`. Les anciens articles 143 (doublon « Le club ») et 142 (vidéo « Une idée de la pratique ») ne sont pas des sources de page.

### Exclusions

Actualités et leurs médias, anciennes brochures et fiches, pages de contact, auteurs, pages de mots-clés non retenues, activités et codes SPIP. L'ancien site reste consultable en archive ; les anciennes URL ne sont pas redirigées et aucune table de correspondance n'est créée.

## Identifiants et libellés

### Entités

- `id` = slug lisible, stable, ASCII minuscule (`ikkyo`, `shomen-uchi`, `tachi-waza`, `ffaaa-2eme-kyu`, `paul-muller`).
- `nom` = libellé canonique issu du mot-clé SPIP ; corrections orthographiques de la décision de modèle, notamment `Katate dori (Gyaku hanmi)`.
- `legacyIds` = IDs SPIP d'origine.
- `alias` = variantes de libellé et de titre migrées.
- Les espaces seuls ne créent pas d'entité ; « Aucune référence » n'est pas une source.

### Mouvements

- `id` = ID SPIP de l'article principal (154 pour le groupe fusionné, qui porte `legacyIds` 154, 180, 203).
- `slug` = slug de l'URL, calculé depuis le titre généré puis **figé**. Il est stocké dans le mouvement et requis par le schéma.
- `legacyTitle` = titre SPIP d'origine.
- `nom` n'est pas stocké : le titre affiché est généré depuis les libellés canoniques.
- `nature` : `exercice` pour Shikko (145), `jyuwaza` pour 190, 193 et 197, `combinaison` pour le reste.
- Le titre généré ordonne situation, attaque, technique ; pour un jyuwaza, la partie technique est remplacée par « Jyuwaza » ; pour un exercice, le libellé conservé (par exemple « Shikko »). Les segments absents sont omis.

Les tags 201 sont corrigés (Nikyo). Le 190, sans aucun tag, récupère sa situation et son attaque depuis son titre ; 190, 193 et 197 sont des jyuwaza, nature déduite de leur titre, sans techniqueId. Aucun autre mouvement n'est fusionné.

### Slugs

Règle : normalisation Unicode NFKD, suppression des diacritiques, minuscules, séquences non alphanumériques remplacées par `-`, début et fin nettoyés. Les collisions éventuelles sont résolues explicitement au moment de la migration ; le corpus actuel n'en produit pas. Un slug publié ne change plus, même si le libellé est corrigé plus tard ; les variantes restent des alias, pas des URL.

## Textes et descriptions

- Les descriptions de mots-clés existantes (champ `description` des entités concernées) sont reprises en Markdown.
- Le texte des articles de mouvement hors iframe devient `mouvement.description`, en Markdown ; les 8 articles sans vidéo conservent leur texte.
- Les URL explicites des références sont reprises dans `source.url` ; les autres liens restent dans la description.
- Aucune description nouvelle n'est rédigée. Les techniques n'ont pas de description, faute de source. `nomJaponais` reste vide.
- La conversion SPIP→Markdown retire les iframes, convertit `[texte->url]` en liens Markdown et les titres `{{{...}}}` en titres. Les liens internes `artN`, `motN` et les documents retenus sont réécrits vers les routes du nouveau site ; les liens externes sont conservés. Aucun fichier de correspondance n'est publié pour autant.
- Les textes décrivant l'absence de vidéo restent dans les descriptions ; ils ne conditionnent pas la présence de vidéos.

## Vidéos

- Source : iframes YouTube et liens YouTube simples des articles de mouvement. L'article 66 (lien `youtu.be/lP_ktzor27k`) est donc une vidéo.
- URL normalisée en URL de visionnage YouTube (`https://www.youtube.com/watch?v=<id>`), avec `t=<start>` si un horodatage existe. Les paramètres de suivi (`si`, etc.) sont écartés. Exemple : `https://www.youtube.com/watch?v=Kg0qELpCIGA&t=593`.
- Une vidéo est identifiée par `(id YouTube, start)` : le même film avec deux `start` différents donne deux enregistrements. C'est ce qui conserve les segments Omote/Ura du film générique de Tissier.
- Dédoublonnage par URL normalisée dans chaque mouvement ; fusion des vidéos du groupe 154/180/203.
- `generique` vaut `true` pour le film Tissier `Kg0qELpCIGA` et seulement pour lui ; les autres vidéos sont dédiées.
- `variantes` reprend uniquement `omote`/`ura` lorsqu'un libellé explicite du corpus les nomme ; aucune variante n'est déduite.
- `titre` n'est pas renseigné en v1 : les libellés de contexte restent dans la description.
- Comptages après normalisation : **218 occurrences, 175 identifiants YouTube, 216 enregistrements vidéo, 214 URL distinctes, 8 mouvements sans vidéo, 9 mouvements avec seulement la vidéo générique.**
- Les 8 mouvements sans vidéo restent dans le référentiel mais sont exclus du deck de révision.

## Pages du club

Le script extrait les articles 1, 10, 13, 14 et 15 dans `docs/import/club/`, un fichier Markdown par article, avec au minimum `sourceArticleId` et `sourceTitle` en front matter. Les iframes, scripts et widgets (Elfsight, YouTube) sont retirés ; le texte, les listes, les tableaux et les liens utiles sont conservés en Markdown.

Ces brouillons ne sont pas publiés tels quels. Les pages finales sont éditées à la main ; elles remplacent les adresses, horaires, tarifs et liens obsolètes par les valeurs validées. Les articles sources ne sont pas relus au build, et la page « Infos pratiques » reste la source factuelle unique décidée au ticket de périmètre.

## URL du nouveau site

Routes relatives à la base GitHub Pages (`/aikidoagro/`) :

- `/` — Accueil
- `/club/` — Le Club
- `/infos-pratiques/` — Infos pratiques
- `/techniques/` — hub de référence
- `/reviser/` — révision
- `/recherche/` — recherche Pagefind
- `/techniques/<slug>/`, `/attaques/<slug>/`, `/situations/<slug>/`, `/progressions/<slug>/`, `/sources/<slug>/` — pages d'entité
- `/mouvements/<id>-<slug>/` — page d'un mouvement

Exemples : `/mouvements/18-tachi-waza-ushiro-ryo-kata-dori-ikkyo/` et `/mouvements/154-tachi-waza-katate-ryote-dori-shihoo-nage/`.

Le slug du mouvement est le champ `slug` du JSON ; l'ID reste concaténé pour garantir l'identité. Les routes d'entité utilisent leur `id` lisible. Les traînées de slash et le préfixe de base sont des paramètres d'implémentation Astro, cohérents sur tout le site.

Décision Q5-C : **aucune table ancienne URL → nouvelle URL, aucune redirection active**. L'ancien site (SPIP, y compris les actualités et les URL de mots-clés) reste l'archive. Le nouveau site ne reproduit pas les chemins `spip.php?page=...`. Les liens internes des textes migrés sont réécrits vers les nouvelles routes, mais aucune correspondance n'est publiée comme artefact.

## Script et contrôles

- `scripts/migrate-spip.mjs` : script Node ESM ponctuel, lit le dump, produit `data/referentiel.json`, les cinq brouillons et le rapport. Il n'est pas une dépendance du build.
- `scripts/validate-data.mjs` : validation JSON Schema du fichier unique, plus contrôles d'intégrité référentielle, d'unicité des IDs, slugs, `legacyIds`, et de cohérence des vidéos.
- Les données générées et la validation sont versionnées ; la migration n'est pas rejouée à chaque build.

Critères d'acceptation à faire échouer en cas d'écart :

- 157 mouvements ; 21 techniques ; 17 attaques ; 6 situations ; 15 progressions ; 9 références ;
- 216 enregistrements vidéo pour 175 identifiants YouTube et 214 URL distinctes ; 8 mouvements sans vidéo ; 9 mouvements avec seulement la vidéo générique ;
- une seule fusion (154/180/203) ; correction du 201 ; 190 reconstruit depuis son titre ; 190, 193 et 197 reconnus jyuwaza ;
- `Jo dori` présente mais sans mouvement ;
- tous les `situationId`/`attaqueId`/`techniqueId`, progressions et sources résolvent ; aucun identifiant orphelin ; tous les slugs uniques ;
- toutes les vidéos ont une URL YouTube normalisée et `generique` ; seules les vidéos `Kg0qELpCIGA` sont générales ;
- 23 descriptions de mots-clés et 73 descriptions de mouvements existantes migrées ; 5 brouillons du club produits ;
- aucun article d'actualité, aucune brochure ni fiche ancienne dans le référentiel ;
- aucun fichier de correspondance d'anciennes URL et aucune redirection produits.

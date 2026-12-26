# Inventaire des médias SPIP et politique de conservation

## Périmètre

L'archive complète de l'ancien site est dans `material_old_spip_website/`. Elle reste hors Git, ignorée par `.gitignore` : c'est l'archive de référence de l'ancien site, pas le futur dossier `public/` du nouveau site.

L'archive contient l'arborescence SPIP complète (code, plugins, caches, base SQL, médias) : 2 954 fichiers pour 46 Mo. Le présent inventaire porte sur les médias utilisables par le nouveau site, principalement dans `material_old_spip_website/IMG/` et le `favicon.ico` à la racine de l'ancien site.

## Synthèse

- `IMG/` contient 57 fichiers : 46 médias (19 PNG, 18 JPG, 7 PDF, 1 DOCX, 1 GIF) et 11 fichiers de support SPIP (`.ok`, `.php`, `.txt`, `.xml`).
- Les 46 médias représentent environ 12,5 Mo. Le `favicon.ico` à la racine de l'ancien site ajoute 50 Ko.
- La base SPIP décrit 31 documents : 24 fichiers locaux et 7 URL externes. Le document 4 (« Bandeau Osensei ») pointe vers une mauvaise URL interne (`config/mes_options.php`), mais le fichier réel est bien présent sous `IMG/jpg/bandeau_osensei.jpg`.
- Le logo du club est présent en double strict : `IMG/png/logo_200_fondblanc.png` et `IMG/siteon0.png` (même empreinte SHA-256). Le favicon est une version 128 × 128 du même logo.
- Les actualités (25 billets publiés, 2015–2024) et leurs affiches/photos ne sont pas migrées dans la v1. Elles restent consultables dans l'ancien site et dans l'archive.
- Les brochures 2022-2023, la brochure de septembre 2023 et la fiche d'inscription 2022-2023 ne sont pas retenues.
- Le lien historique du certificat médical (`telechargement.ffaaa.com`) ne résout plus. La FFAAA publie une notice à jour ; le nouveau site doit pointer vers cette source ou vers la page de la commission médicale.
- Le lien externe historique du reishiki (`campus-aikido.fr`) répond 404, mais la copie locale `IMG/pdf/ffaaa-reishiki.pdf` est présente.

## Sélection retenue pour la v1

Les chemins de destination sont une proposition pour l'implémentation Astro ; ils ne sont pas encore créés.

| Média | Source | Destination proposée | Pourquoi |
| --- | --- | --- | --- |
| Logo du club | `IMG/png/logo_200_fondblanc.png` | `public/images/logo-aikido-agro.png` | Identité du club ; source identique à `siteon0.png` |
| Favicon | `favicon.ico` | `public/favicon.ico` | Logo du club en 128 × 128 |
| Statuts | `IMG/pdf/aikido-agro_statuts_2014_formatbrochure.pdf` | `public/documents/statuts-aikido-agro-2014.pdf` | Document institutionnel conservé ; version à confirmer |
| Règlement intérieur | `IMG/pdf/aikido-agro_reglementinterieur_2014_formatbrochure.pdf` | `public/documents/reglement-interieur-aikido-agro-2014.pdf` | Document institutionnel conservé ; version à confirmer |
| Guide du débutant FFAAA | `IMG/pdf/aikido-ffaaa-guide-debutant.pdf` | `public/documents/guide-debutant-ffaaa.pdf` | Ressource de débutant retenue ; ≈6,4 Mo ; droits de rediffusion à confirmer |
| Reishiki FFAAA | `IMG/pdf/ffaaa-reishiki.pdf` | `public/documents/reishiki-ffaaa.pdf` | Ressource de débutant retenue ; le lien externe historique est cassé |

Ces fichiers ne sont pas copiés dans le dépôt à ce stade : la sélection est fixée, l'implémentation viendra avec le site.

Le certificat médical n'a pas de copie locale dans l'archive. Le nouveau site doit pointer vers la page ou la notice actuelle de la FFAAA, pas vers l'ancienne URL morte. La notice [Note d'info — certificat médical du 11 septembre 2023](https://aikido.com.fr/wp-content/uploads/2023/09/Note-dinfo_certif_med-du-11-09-2023.pdf) est la notice publiée par la FFAAA ; la page de la [commission médicale](https://aikido.com.fr/commission-medicale-les-infos-utiles-pour-bien-demarrer-la-saison/) doit être préférée comme point d'entrée durable.

## Candidats visuels, à réserver à la direction artistique

Ces images restent dans l'archive tant que la direction visuelle n'a pas choisi. Leur utilisation éventuelle doit être accompagnée d'une vérification des droits.

| Média | Caractéristiques | Statut |
| --- | --- | --- |
| `IMG/jpg/bandeau_osensei.jpg` | Bandeau 1980 × 600, 76 Ko, crédit « Ⓒ JG » | Ancien visuel ; candidat si l'identité graphique s'inscrit dans l'héritage du club |
| `IMG/arton115.jpg` | Photo keikogi 2448 × 3264, 1,1 Mo, aucun crédit dans le corpus | Image d'article ; droits à vérifier |
| `IMG/arton141.png` | Photo dojo/keikogi 240 × 320, 100 Ko, aucun crédit dans le corpus | Image d'article ; droits à vérifier |
| `IMG/png/_100.png` | Calligraphie 合気道, 100 × 366 | Élément décoratif possible de « Qu'est-ce que l'Aïkido ? » |
| `IMG/jpg/dojo_100.jpg` | Photo du dojo 100 × 62, crédit « Ⓒ JG » | Trop basse résolution pour un grand format ; candidat de petite vignette seulement |

Ces candidats ne sont pas copiés dans `public/` maintenant. Si la direction visuelle en retient un, la question de son auteur et de son droit de réutilisation devra être tranchée.

## Archive uniquement

- **Actualités et événements** : toutes les affiches, photos de stages, interclubs, captures et photos d'articles non retenues ci-dessus.
- **Documents datés** : brochures 2022-2023 et septembre 2023, fiche d'inscription 2022-2023, affiche du stage de rentrée 2016.
- **Images dérivées SPIP** : fichiers `arton*`, `auton*`, `siteon1` à `siteon5`, `rubon7`, images `distant/`.
- **Logos de partenaires** : `siteon1` à `siteon5` (FFAAA, Ligue, CoDep 34, CoDep 30, Instagram), non retenus faute de section « partenaires » dans la v1.
- **Portraits d'auteurs** : `auton*`, non retenus.
- **Code et caches SPIP** : `ecrire/`, `plugins/`, `plugins-dist/`, `local/`, `config/`, autres fichiers de support, base SQL. Ils restent des sources d'archive, pas des médias du site.

Le doublon `IMG/siteon0.png` n'est pas copié deux fois : la source retenue pour le logo est `IMG/png/logo_200_fondblanc.png`.

## Politique de conservation

1. **L'archive reste entière dans `material_old_spip_website/`**, hors Git. Elle n'est ni renommée ni éclatée.
2. **Seuls les médias retenus sont copiés** dans le dépôt du nouveau site, sous `public/images/` et `public/documents/`.
3. **On utilise les fichiers originaux** de `IMG/` et pas les vignettes générées dans `local/cache-vignettes/`, ni les dérivés `arton`/`auton`/`siteon`/`rubon` sauf décision visuelle explicite.
4. **Les actualités ne sont pas migrées** : elles restent sur l'ancien site, qui sert d'archive publique, et dans l'archive locale.
5. **Aucun fichier de l'archive n'est servi par le nouveau site** sans avoir été copié explicitement dans `public/`. Le dossier ignoré n'est pas une source de production.
6. **Les documents FFAAA** (guide du débutant, reishiki) sont conservés localement comme sur l'ancien site, sous réserve de l'accord de rediffusion de la FFAAA. Si cet accord n'est pas obtenu, le site pointe vers la source officielle au lieu de les héberger.
7. **Le certificat médical** n'est pas hébergé : le site renvoie vers la page FFAAA actuelle, pas vers l'ancienne URL morte.
8. **Les images de personnes** (portraits d'auteurs, photos d'événements) ne sont pas copiées sans besoin explicite et sans autorisation.
9. **Les logos et documents institutionnels** doivent être remplacés par leur version à jour si le club en fournit une (statuts, règlement, comité, tarifs, brochure).

## Droits et attributions à vérifier

- **Logo et favicon** : aucune attribution n'est renseignée dans le corpus ; à traiter comme identité du club, avec vérification de l'auteur ou du dessinateur.
- **Bandeau Osensei et photo du dojo** : crédit « Ⓒ JG » ; attribution à conserver et droit de réutilisation à confirmer.
- **`arton115.jpg`, `arton141.png`** : aucune attribution dans le corpus ; vérifier la provenance avant tout usage.
- **Guide du débutant FFAAA et reishiki** : documents FFAAA ; l'ancien site les publiait localement. La rediffusion doit être confirmée.
- **Affiches, photographies de stages, portraits d'auteurs et logos de partenaires** : non retenus ; leurs droits restent dans l'archive.

## Points d'attention pour la migration

- Le document SPIP 4 pointe vers `config/mes_options.php` mais le fichier réel est `IMG/jpg/bandeau_osensei.jpg` : ne pas recopier cette erreur de métadonnées.
- Le document 5 et `siteon0.png` sont identiques : choisir une seule source.
- Le document 37 (brochure septembre 2023) est lié à la page « Infos pratiques » mais n'est pas retenu : le nouveau contenu ne doit pas conserver ce lien.
- Les documents 24 à 26 sont des URL dupliquées vers le reishiki externe, qui répond 404 ; la copie locale `doc 27` est la source retenue.
- Le lien `telechargement.ffaaa.com` du certificat médical est mort ; le remplacer par le lien FFAAA actuel.
- Le MP4 Dropbox de « Une idée de la pratique » n'est pas retenu par la décision du ticket club.
- Les liens conservés vers le compte Instagram et la playlist YouTube du club répondent ; ils restent des liens externes, sans copie locale.
- Le certificat médical se trouve désormais côté FFAAA ; l'ancien site ne contient aucun PDF local à copier.

## Inventaire détaillé des médias

Le tableau ci-dessous recense les 46 médias de `IMG/` et le `favicon.ico`. Les statuts « Sélection », « Candidat visuel » et « Archive » reprennent les sections ci-dessus. Les 11 fichiers de support SPIP sont listés après le tableau.

| Fichier | Taille | Statut | Note |
| --- | ---: | --- | --- |
| `favicon.ico` | 50 Ko | Sélection | Logo du club en 128 × 128 ; à utiliser comme favicon. |
| `IMG/arton10.png` | 2 Ko | Archive | Image d’article SPIP ; archive. |
| `IMG/arton115.jpg` | 1.1 Mo | Candidat visuel | Photo keikogi 2448 × 3264 ; aucun crédit ; droits à vérifier. |
| `IMG/arton13.png` | 4 Ko | Archive | Image d’article SPIP ; archive. |
| `IMG/arton14.png` | 13 Ko | Archive | Image d’article SPIP ; archive. |
| `IMG/arton141.png` | 98 Ko | Candidat visuel | Photo dojo/keikogi 240 × 320 ; aucun crédit ; droits à vérifier. |
| `IMG/arton155.jpg` | 19 Ko | Archive | Image d’article SPIP ; archive. |
| `IMG/arton5.png` | 2 Ko | Archive | Image d’article SPIP ; archive. |
| `IMG/arton93.jpg` | 14 Ko | Archive | Image d’article SPIP ; archive. |
| `IMG/auton1.png` | 14 Ko | Archive | Portrait d’auteur ; archive. |
| `IMG/auton2.jpg` | 3 Ko | Archive | Portrait d’auteur ; archive. |
| `IMG/auton3.jpg` | 4 Ko | Archive | Portrait d’auteur ; archive. |
| `IMG/auton4.jpg` | 3 Ko | Archive | Portrait d’auteur ; archive. |
| `IMG/auton5.jpg` | 64 Ko | Archive | Portrait d’auteur ; archive. |
| `IMG/auton6.jpg` | 118 Ko | Archive | Portrait d’auteur ; archive. |
| `IMG/distant/gif/articlenumerca71.gif` | 5 Ko | Archive | Image distante d’article ; archive. |
| `IMG/docx/fiche_renseignement_2022-2023.docx` | 38 Ko | Archive | Fiche d’inscription 2022-2023 ; archive. |
| `IMG/jpg/20160925_alain_tendron_montpellier.jpg` | 65 Ko | Archive | Image d’actualité ou affiche ; archive. |
| `IMG/jpg/affiche_stage_codep_20160918.jpg` | 504 Ko | Archive | Image d’actualité ou affiche ; archive. |
| `IMG/jpg/aikido_stage_20161002_narbonne.jpg` | 68 Ko | Archive | Image d’actualité ou affiche ; archive. |
| `IMG/jpg/bandeau_osensei.jpg` | 76 Ko | Candidat visuel | Bandeau O Sensei 1980 × 600 ; crédit Ⓒ JG. |
| `IMG/jpg/codep.jpg` | 75 Ko | Archive | Image d’actualité ou affiche ; archive. |
| `IMG/jpg/dojo_100.jpg` | 42 Ko | Candidat visuel | Photo du dojo 100 × 62 ; crédit Ⓒ JG ; basse résolution. |
| `IMG/jpg/interclub_2016.jpg` | 104 Ko | Archive | Image d’actualité ou affiche ; archive. |
| `IMG/jpg/interclubs_agro_escal_2_mars_2017-page-001-2.jpg` | 139 Ko | Archive | Image d’actualité ou affiche ; archive. |
| `IMG/jpg/interclubs_agro_escal_2_mars_2017-page-001.jpg` | 139 Ko | Archive | Image d’actualité ou affiche ; archive. |
| `IMG/pdf/aikido-agro_reglementinterieur_2014_formatbrochure.pdf` | 298 Ko | Sélection | Règlement intérieur (2014) ; version à confirmer. |
| `IMG/pdf/aikido-agro_statuts_2014_formatbrochure.pdf` | 207 Ko | Sélection | Statuts de l’association (2014) ; version à confirmer. |
| `IMG/pdf/aikido-ffaaa-guide-debutant.pdf` | 6.4 Mo | Sélection | Guide FFAAA, ≈6,4 Mo ; droits de rediffusion à confirmer. |
| `IMG/pdf/brochure_2022-08.pdf` | 373 Ko | Archive | Brochure 2022-2023 ; archive. |
| `IMG/pdf/brochure_2023-09-12.pdf` | 377 Ko | Archive | Brochure septembre 2023 ; archive (ticket club). |
| `IMG/pdf/ffaaa-reishiki.pdf` | 103 Ko | Sélection | Document FFAAA ; le lien externe historique est 404. |
| `IMG/pdf/stage_rentree_3_sept_2016.pdf` | 449 Ko | Archive | Affiche de stage 2016 ; archive. |
| `IMG/png/20161029_stage_norbelly_marguerittes.png` | 207 Ko | Archive | Image d’actualité ou affiche ; archive. |
| `IMG/png/_100.png` | 8 Ko | Candidat visuel | Calligraphie 合気道, 100 × 366. |
| `IMG/png/affiche_inteclub_escal34_2019.png` | 131 Ko | Archive | Image d’actualité ou affiche ; archive. |
| `IMG/png/affiche_saison_2022-2023.png` | 173 Ko | Archive | Image d’actualité ou affiche ; archive. |
| `IMG/png/affiche_stage_rentree_escal_2016.png` | 42 Ko | Archive | Image d’actualité ou affiche ; archive. |
| `IMG/png/logo_200_fondblanc.png` | 34 Ko | Sélection | Logo du club ; identique à siteon0.png. |
| `IMG/png/screenshot-2018-4-3_interclubs_agro_escal_22_fevrier_2018_-_https_webmail_laposte_net_service_home_auth=co_loc=fr_id=1186_._.png` | 194 Ko | Archive | Image d’actualité ou affiche ; archive. |
| `IMG/rubon7.png` | 25 Ko | Archive | Icône de rubrique SPIP ; archive. |
| `IMG/siteon0.png` | 34 Ko | Archive | Doublon exact du logo ; ne pas copier deux fois. |
| `IMG/siteon1.png` | 14 Ko | Archive | Logo de site partenaire ; archive. |
| `IMG/siteon2.jpg` | 29 Ko | Archive | Logo de site partenaire ; archive. |
| `IMG/siteon3.png` | 18 Ko | Archive | Logo de site partenaire ; archive. |
| `IMG/siteon4.png` | 152 Ko | Archive | Logo de site partenaire ; archive. |
| `IMG/siteon5.png` | 79 Ko | Archive | Logo de site partenaire ; archive. |

### Fichiers de support SPIP (hors médias)

Ces fichiers ne sont pas des médias du site et restent dans l’archive :

- `IMG/.about.php`
- `IMG/img_cache.php`
- `IMG/remove.txt`
- `IMG/distant/.ok`
- `IMG/distant/gif/.ok`
- `IMG/distant/xml/.ok`
- `IMG/distant/xml/principalxml369a.xml`
- `IMG/docx/.ok`
- `IMG/jpg/.ok`
- `IMG/pdf/.ok`
- `IMG/png/.ok`

Les autres dossiers de l’ancien site (`ecrire/`, `plugins/`, `plugins-dist/`, `local/`, `config/`, `lib/`) et la base `aikidoagro.sql` restent également dans l’archive.

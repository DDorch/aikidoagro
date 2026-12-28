# R1 — Chaînes YouTube des vidéos du référentiel

Ticket : [#24 — R1 : Récupérer les chaînes YouTube des vidéos du site](https://github.com/DDorch/aikidoagro/issues/24) (carte wayfinder #23)
Branche : `research/r1-chaines-youtube` (jetable, pas de PR)
Date : 2026-12-28

## Objectif

Pour chacune des 175 vidéos uniques du référentiel (`data/referentiel.json`,
champ `mouvements[].videos[].url`), identifier le canal YouTube qui a mis en
ligne la vidéo, puis rattacher chaque vidéo soit à une des 9 sources existantes
du référentiel, soit à un canal nouveau. Les vidéos irrécupérables sont
recensées (sous-produit pour le ticket #12, **non traité ici**).

## Méthode

1. Extraction des 175 ids uniques (`watch?v=<11car>` ou `youtu.be/<11car>`)
   depuis `data/referentiel.json`.
2. Pour chaque id : appel de l'**oEmbed YouTube public**
   `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<ID>&format=json`
   (sans clé API) → champs `title`, `author_name`, `author_url`.
   Appels polis : pause de 0,7–1,2 s entre appels, backoff sur HTTP 429
   (aucun 429 rencontré), retries sur erreurs réseau. Chaque réponse est
   enregistrée telle quelle (code HTTP inclus).
   - `200` = ok ; `401` = vidéo privée/injoignable ; `404` = supprimée ou
     inexistante ; `403` = **statut non documenté par l'oEmbed public**, observé
     11 fois (typiquement : intégration désactivée ou vidéo restrictivement
     accessible — à confirmer pour #12).
3. Regroupement par canal (`author_url`), normalisation des urls et des noms.
4. Rattachement aux 9 sources du référentiel par **url source**, **handle
   YouTube** (`@…`) et **nom** (normalisation accents/casse, contenu
   bidirectionnel), plus deux overrides vérifiés à la main (London Aikido Club,
   La Vaudoise — voir plus bas).
5. Pour chaque canal nouveau : tentative de récupération de la description via
   la page « À propos » (`https://www.youtube.com/<handle>/about`, extraction de
   `ytInitialData` → `aboutChannelViewModel` : description, abonnés, nombre de
   vidéos, date d'activité, pays). Best effort : échec → description vide.

Scripts utilisés (reproductibilité) : `research/r1/scripts/`.

## Compteurs

| Mesure | Nombre |
|---|---|
| Ids vidéo uniques dans le référentiel | 175 |
| Vidéos résolues (oEmbed 200) | **162** |
| Vidéos irrécupérables | **13** (11× 403, 1× 401, 1× 404) |
| Canaux YouTube uniques | **20** |
| Vidéos rattachées à des sources existantes | 148 (7 sources) |
| Vidéos vers des canaux nouveaux | 14 (13 canaux) |
| Canaux nouveaux avec description récupérée | 7 sur 13 |

## Rattachements aux sources existantes (confirmés)

| Source (id référentiel) | Canal YouTube | Preuve | Vidéos |
|---|---|---|---|
| `francois-pichereau` — François Pichereau | **François PICHEREAU** `https://www.youtube.com/@francoispichereau5103` | nom identique (la source a le site jimdo `francoispichereau-aikido.jimdo.com`) | 77 |
| `paul-muller` — Paul Muller | **Paul Muller Aikido** `https://www.youtube.com/@paulmulleraikido2154` | nom identique (la source a le site `aikido-paul-muller.com`) | 62 |
| `patrice-reuschle` — Patrice Reuschlé | **aikidopatrice** `https://www.youtube.com/@aikidopatrice` | handle = url de la source | 3 |
| `aikido-club-de-londres` — Aïkido club de Londres | **thelondonaikidoclub** `https://www.youtube.com/@thelondonaikidoclub` | le handle reprend le domaine du site source `thelondonaikidoclub.co.uk` | 3 |
| `edojo` — eDojo | **eDojo** `https://www.youtube.com/@aikidoamtmem` | handle = url de la source | 1 |
| `aikido-dojo-darmstadt` — Aikido Dojo Darmstadt | **Aikido Dojo Darmstadt** `https://www.youtube.com/@aikidodojodarmstadt` | handle = url de la source | 1 |
| `la-vaudoise-aikido-budo` — La Vaudoise Aikido Budo | **abh70dotcom** `https://www.youtube.com/@abh70dotcom` | ⚠️ rattachement **par preuve**, à confirmer : la description de la chaîne cite « le club La Vaudoise Aikido Budo à Héricourt, BEeançon et Offemont » (la source n'a pas d'url dans le référentiel) | 1 |

Sources du référentiel **sans vidéo YouTube identifiée** :

- `christian-tissier` — aucun canal ne correspond (ni nom, ni handle).
- `aikido-club-cheminots` — pas de canal propre ; **voir l'anomalie @aikidopatrice** ci-dessous.

## Canaux nouveaux (13)

Descriptions best-effort via la page « À propos » (extraites dans
`raw/channel_descriptions.json`, complètes). Stats au 2026-12-28.

| Canal | Url | Vidéos réf. | Abonnés | Vidéos chaîne | Depuis | Pays | Description |
|---|---|---|---|---|---|---|---|
| aikidocantabria | [@aikidocantabria](https://www.youtube.com/@aikidocantabria) | 2 (`QgMkf1sC1WY`, `c1nXVr7_990`) | 200 | 116 | mai 2012 | Espagne | « MÁS DE 30 AÑOS PRACTICANDO Y TRANSMITIENDO EL AIKIDO TRADICIONAL… club homologado… Aikido Tradicional, Iwama Ryu / Takemusu Aikido » |
| Angelina Demilhanova | [@gelya1981](https://www.youtube.com/@gelya1981) | 1 (`-CRMXOcicwI`) | 2,67 k | 975 | oct. 2011 | — | *(pas de description)* |
| bloganimatech | [@bloganimatech](https://www.youtube.com/@bloganimatech) | 1 (`IGqHSZ0Rkyo`) | 78 | 76 | mai 2007 | — | « Retrouver toutes les informations sur le club sur www.aikido-club-privaden.fr » (club de Privas) |
| Intelligent Combat Applications | [@IntelligentCombatApplications](https://www.youtube.com/@IntelligentCombatApplications) | 1 (`Kg0qELpCIGA`) | 25,9 k | 254 | janv. 2015 | — | « Only the best. Self Defense Instructional Videos and Battle Tested - Combat Proven Martial Arts content… » |
| Alvarado4449 | [@Alvarado4449](https://www.youtube.com/@Alvarado4449) | 1 (`LnrS8u3yIX0`) | 10 | 4 | déc. 2008 | — | *(pas de description)* |
| AIKIDO SILVERDALE | [@AIKIDOSILVERDALE](https://www.youtube.com/@AIKIDOSILVERDALE) | 1 (`PIxA6f9bbGg`) | 18,6 k | 707 | déc. 2019 | Nouvelle-Zélande | « The official channel for Aikido Silverdale, a world class dojo in Auckland, New Zealand… Hosted by Dunken Francis 6th dan, Institute of Aikido International. » |
| Bodo Rödel Shihan, 6. Dan Aikikai | [@BodoRödelShihan6.DanAikikai](https://www.youtube.com/@BodoR%C3%B6delShihan6.DanAikikai) | 1 (`WJCFNnR5yCk`) | — | — | — | — | *(aucune description récupérable ; page À propos sans `aboutChannelViewModel`)* |
| Aikido klub Centar | [@aikidoklubcentar](https://www.youtube.com/@aikidoklubcentar) | 1 (`ZzeMw9bctc8`) | 3,19 k | 165 | févr. 2009 | Serbie | « Official YouTube channel of Aikido club Centar from Belgrade, Serbia. » |
| TomoSei Aikido-Dojo | [@alextomosei](https://www.youtube.com/@alextomosei) | 1 (`hykf4KbGNYc`) | 85 | 19 | mai 2009 | Allemagne | *(pas de description)* |
| Ondřej Malina | [@ondrejmalina666](https://www.youtube.com/@ondrejmalina666) | 1 (`it1tU6SI2Bg`) | 873 | 254 | mars 2012 | — | *(pas de description)* |
| AikidoeDintorni | [@AikidoeDintorni](https://www.youtube.com/@AikidoeDintorni) | 1 (`n-FRjEfP94s`) | 825 | 42 | août 2007 | — | *(pas de description)* |
| Deutsche Aikido Renmei e.V. | [@deutscheaikidorenmei](https://www.youtube.com/@deutscheaikidorenmei) | 1 (`u3_69813KUA`) | 99 | 3 | oct. 2015 | Allemagne | « Im Aikido Renmei haben sich Lehrer und Übungsleiter zusammengeschlossen, die Aikido nach den von Nishio Shoji Sensei gelehrten Prinzipien und Techniken üben und unterrichten… » |
| Howcast | [@howcast](https://www.youtube.com/@howcast) | 1 (`uEEV-ZzoWgo`) | 9,4 M | 23 077 | oct. 2007 | États-Unis | Chaîne généraliste de didacticiels (« high-quality instructional video production… ») — **pas une chaîne d'aïkido**, à traiter en conséquence (voir recommandations). |

## Table de rattachement vidéo → canal

La table complète (175 lignes : `video_id`, `status`, `title`, `author_name`,
`author_url`, `mouvements`) est dans **`raw/videos_channels.csv`** (et le
JSON équivalent `raw/videos_channels.json`). Récapitulatif par canal :

- **François PICHEREAU** (77) : voir `raw/videos_channels.csv`, lignes
  `author_url = @francoispichereau5103`.
- **Paul Muller Aikido** (62) : idem, `@paulmulleraikido2154`.
- **aikidopatrice** (3) : `raw/videos_channels.csv`, `@aikidopatrice`.
- **thelondonaikidoclub** (3) : `@thelondonaikidoclub`.
- **aikidocantabria** (2), puis 1 vidéo chacun pour les 12 autres canaux
  nouveaux (ids listés dans le tableau ci-dessus).
- **eDojo** (1), **Aikido Dojo Darmstadt** (1), **abh70dotcom** (1).
- **13 vidéos sans canal** (irrécupérables) : voir section suivante.

## Vidéos irrécupérables (13) — sous-produit pour #12, NON traité ici

Codes HTTP stables sur retries (vérifiés manuellement). Aucun titre récupérable
via oEmbed.

| Video id | Statut | Mouvement(s) référentiel |
|---|---|---|
| `JRHCOGJ0Gf8` | 403 | #21 tachi-waza-kata-dori-men-uchi-nikyo |
| `quaPafaZmog` | 403 | #61 hanmi-handachi-waza-shomen-uchi-kote-gaeshi |
| `sqk0t3-Ln_U` | 403 | #62 hanmi-handachi-waza-ryote-dori-shihoo-nage |
| `lP_ktzor27k` | **401** (privée) | #66 tachi-waza-ai-hanmi-katate-dori-irimi-nage |
| `_rMIt6g8HVk` | 403 | #79 tachi-waza-katate-dori-gyaku-hanmi-ude-kime-nage |
| `GAYr5w5HhQI` | 403 | #80 tachi-waza-katate-dori-gyaku-hanmi-sokumen-irimi-nage |
| `aQH8x1-7zVs` | 403 | #83 tachi-waza-ai-hanmi-katate-dori-sankyo |
| `nS95DZghM4w` | 403 | #85 tachi-waza-ai-hanmi-katate-dori-ude-kime-nage |
| `jY270B9YV2g` | 403 | #103 hanmi-handachi-waza-shomen-uchi-ikkyo |
| `4tOqZBTkQww` | 403 | #104 hanmi-handachi-waza-shomen-uchi-nikyo |
| `71hCqUhHVlc` | 403 | #111 tachi-waza-jodan-tsuki-nikyo |
| `cy3I3nSX2fM` | 403 | #112 tachi-waza-jodan-tsuki-sankyo |
| `6Xib9Igafyc` | **404** (supprimée/inexistante) | #36 tachi-waza-shomen-uchi-soto-kaiten-nage |

Constat pour #12 : 11 des 13 échecs sont des **403** concentrés sur des vidéos
tachi-waza / hanmi-handachi (probablement un même lot uploadé avec
intégration désactivée) ; 1 vidéo 401 (privée) ; 1 vidéo 404 (supprimée).

## Anomalies et points d'attention

1. **Ambiguïté @aikidopatrice** : les 3 vidéos du canal `@aikidopatrice` sont
   rattachées à la source `patrice-reuschle` (handle = url de la source). Mais
   la source `aikido-club-cheminots` a pour url `http://www.aikidopatrice.com`
   — le club et la personne partagent le même domaine. À trancher en D1 :
   fusion des deux sources, ou rattachement des vidéos à `patrice-reuschle`
   (choix retenu ici par préférence de la preuve la plus forte : l'handle).
2. **`la-vaudoise-aikido-budo` sans url** dans le référentiel ; le rattachement
   de la chaîne `@abh70dotcom` repose uniquement sur la description du canal
   (mention explicite du club). Solide mais à confirmer.
3. **`christian-tissier`** : aucune chaîne YouTube trouvée pour ses vidéos —
   soit ses vidéos du référentiel font partie des 13 irrécupérables, soit il
   n'a pas de chaîne. À creuser hors périmètre R1.
4. **Howcast** est une chaîne généraliste (9,4 M d'abonnés), pas une source
   d'aïkido : la vidéo référencée est un tutoriel aïkido ponctuel.
5. **Bodo Rödel Shihan** : page « À propos » sans description extractible
   (chaîne probablement sans description).
6. **403** : statut absent de la documentation oEmbed publique ; interprété ici
   comme « vidéo injoignable par oEmbed » (intégration désactivée ou
   restriction), à affiner pour #12.

## Recommandations pour la migration D1

**Mettre à jour les sources existantes** (ajouter l'url YouTube) :

| Source | Ajouter `url` (ou champ youtube) |
|---|---|
| `paul-muller` | `https://www.youtube.com/@paulmulleraikido2154` (même entité que le site `aikido-paul-muller.com`, nom homogène — à confirmer une fois) |
| `francois-pichereau` | `https://www.youtube.com/@francoispichereau5103` |
| `aikido-club-de-londres` | `https://www.youtube.com/@thelondonaikidoclub` |
| `la-vaudoise-aikido-budo` | `https://www.youtube.com/@abh70dotcom` (après confirmation du point 2) |
| `patrice-reuschle` | déjà l'url ; décider du lien avec `aikido-club-cheminots` (même domaine `aikidopatrice.com`) — fusion probable |

**Créer 13 entités source nouvelles** (une par canal nouveau), avec nom = nom
de la chaîne, url = url de la chaîne, description = description récupérée
(`raw/channel_descriptions.json`) :

1. `aikidocantabria` — Aikido Cantabria (Espagne) — 2 vidéos
2. Angelina Demilhanova (`@gelya1981`) — 1 vidéo
3. bloganimatech (club de Privas, `aikido-club-privaden.fr`) — 1 vidéo
4. Intelligent Combat Applications — 1 vidéo
5. Alvarado4449 — 1 vidéo
6. AIKIDO SILVERDALE (Auckland, NZ) — 1 vidéo
7. Bodo Rödel Shihan, 6e dan Aikikai — 1 vidéo (description vide)
8. Aikido klub Centar (Belgrade, Serbie) — 1 vidéo
9. TomoSei Aikido-Dojo (Allemagne) — 1 vidéo
10. Ondřej Malina — 1 vidéo
11. AikidoeDintorni — 1 vidéo
12. Deutsche Aikido Renmei e.V. (Allemagne, style Nishio Shoji) — 1 vidéo
13. Howcast (états-unienne, généraliste) — 1 vidéo ; envisager de la signaler
    comme source « généraliste » plutôt que dojo.

Pour les canaux sans description (5 : gelya1981, alvarado4449, alextomosei,
ondrejmalina666, AikidoeDintorni + Bodo Rödel), la description pourra être
affinée manuellement plus tard ; les stats (abonnés, vidéos, date) sont déjà
dans `raw/channel_descriptions.json`.

**Ne pas toucher** aux vidéos irrécupérables ici (périmètre #12).

## Données brutes

- `raw/oembed_results.json` — réponse oEmbed par vidéo (statut, titre, auteur).
- `raw/videos_channels.csv` / `.json` — table vidéo → canal (175 lignes).
- `raw/channels.json` — canaux regroupés, rattachement et preuve.
- `raw/channel_descriptions.json` — descriptions/stats des canaux neufs.
- `raw/oembed_run.log` — journal d'exécution des appels oEmbed.
- `scripts/` — les trois scripts (résolution oEmbed, analyse, descriptions).
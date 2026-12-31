# Termes de l'inventaire ↔ pages du site — note de synthèse

- **Ticket** : [#45 — Correspondances termes ↔ pages du site (référentiel et pages existantes)](https://github.com/DDorch/aikidoagro/issues/45)
- **Carte wayfinder** : [#43](https://github.com/DDorch/aikidoagro/issues/43) — liée à [#44 — Catégories, index alphabétique et liens croisés](https://github.com/DDorch/aikidoagro/issues/44)
- **Date** : 2026-12-31
- **Livrable machine** : [`correspondances-glossaire.json`](./correspondances-glossaire.json) (244 termes, un bloc par terme)
- **Script reproductible** : [`correspondances-glossaire-match.py`](./correspondances-glossaire-match.py)

## 1. Méthode

**Entrées** (sources primaires) :
- `data-candidat/inventaire-glossaire.json` — 244 termes extraits des 16 PDF du corpus (branche `research/glossaire-inventaire`, ticket #49) ;
- `data/referentiel.json` à `origin/main` (8676218) : 26 techniques, 21 attaques, 6 situations, 21 progressions, 21 sources, 267 mouvements ;
- structure des pages : `src/pages/{techniques,attaques,situations,progressions}/[slug].astro` (une page par entité, `slug` = `id` du référentiel), `src/pages/mouvements/[route].astro` (une page par mouvement, route = `id-slug`), `src/pages/techniques/index.astro` (annuaire/hub), `src/lib/ref.js` (routes et titres). Le dépli `/techniques/` liste toutes les familles ; il n'y a **pas** d'index `/progressions/`, `/attaques/`, `/situations/` séparés.

**Normalisation** : minuscules, sans accents, sans ponctuation ni espaces (`ikkyo` = `Ikkyo` = `Ikyo` via alias) ; tokens = mots alpha-numériques.

**Règles** (par variante du terme — terme, `variantes`, éclatements « X / Y ») :
- **exact** : égalité de la chaîne normalisée avec `nom` ou un `alias` du référentiel, ou égalité des ensembles de tokens à ordre libre (`gyaku hanmi katate dori` ↔ « Katate dori (Gyaku hanmi) ») ;
- **plausible** : inclusion de tokens dans un sens ou l'autre (terme plus spécifique que la page : `eri dori` → [Ushiro Eri dori](https://ddorch.github.io/aikidoagro/attaques/ushiro-eri-dori/) ; page plus spécifique que le terme : `ryo sode dori` → [Sode dori](https://ddorch.github.io/aikidoagro/attaques/sode-dori/)) ; proximité orthographique difflib ≥ 0,90 avec garde anti-sous-chaîne (évite `ikkyo` ⊂ `nikkyo`) ; terme composé ≤ 2 tokens contenant un nom d'entité (`maegeri kokyunage` → Mae geri + Kokyu nage) ; titre de mouvement contenant le terme (les undoka) ; deux appariages **curés** motivés par les définitions (`ushiro hijitori` → Ushiro Ryo hiji dori : définitions identiques « saisie des deux coudes par derrière » ; `ninnin dori` → Niningake : « travail avec deux uke » ≈ « randori contre deux adversaires ») ;
- **aucun** : rien de tout cela.

**Stoplist** (tokens isolés exclus du fuzzy, marqueurs de famille et non entités) : suffixes `waza, nage, dori, geri, tsuki, otoshi, gaeshi, ukemi, undo, kyu, dan, shime` ; directions et parties du corps `ushiro, mae, yoko, soto, uchi, ura, omote, kote, kubi, mune, ude, hiji, hiza, ashi, aiki` ; homonymes `kata` (forme *et* épaule), `kiri`, `dojo`, `ai` (timing). Les variantes « X undo » sont ramenées à « X » et **plafonnées à plausible** (un undoka n'est pas une technique du référentiel).

## 2. Dénombrements

| | Nombre |
|---|---:|
| Termes de l'inventaire | **244** |
| Appariés **exact** (≥ 1 page) | **48** |
| Appariés **plausible** (aucun exact) | **28** |
| Sans équivalent sur le site | **168** |
| Entités du référentiel (4 familles) | 74 |
| … dont au moins un terme | 57 |
| … **sans terme** dans l'inventaire | **17** |

Par catégorie d'inventaire (exact / plausible / aucun) :

| Catégorie | exact | plausible | aucun |
|---|---:|---:|---:|
| techniques (46) | 23 | 4 | 19 |
| saisies_dori (30) | 15 | 4 | 11 |
| attaques (16) | 6 | 1 | 9 |
| situations → positions (35) | 4 | 7 | 24 |
| grades (11) | 0 | 3 | 8 |
| autre (85) | 0 | 9 | 76 |
| rôles (14) | 0 | 0 | 14 |
| ukemi (7) | 0 | 0 | 7 |

Les 17 entités du référentiel sans terme : `uki-otoshi` et `ushiro-hage-ijime` (technique/attaque récentes, absentes du corpus) + 15 progressions « programmes » (FFAAA 2e–5e kyu, Strasbourg 2e–6e kyu, ASU 2e–6e kyu, CSDGE fondamentaux). Les progressions ne sont pas des notions du corpus mais des programmes d'examen : ce n'est pas un manque de l'inventaire.

## 3. Cas ambigus et homonymes

- **`katate dori`** (terme générique de l'inventaire) : le site n'a **pas** de page générique « Katate dori » ; l'alias `Katate dori` du référentiel pointe vers [Katate dori (Gyaku hanmi)](https://ddorch.github.io/aikidoagro/attaques/katate-dori-gyaku-hanmi/). Le lien exact est techniquement correct mais sémantiquement étroit. Idem **`ryokata dori`** → alias de [(Mae) Ryo kata dori](https://ddorch.github.io/aikidoagro/attaques/mae-ryo-kata-dori/) alors que la variante inventaire `ushiro ryokatotori` désigne [Ushiro Ryo Kata dori](https://ddorch.github.io/aikidoagro/attaques/ushiro-ryo-kata-dori/) (les deux pages sont d'ailleurs reliées au terme).
- **`mune dori` / `muna dori`** : résolu par la variante inventaire `muna dori` → exact vers [Muna dori](https://ddorch.github.io/aikidoagro/attaques/muna-dori/). À l'oral les deux orthographes cohabitent (mune = poitrine, muna aussi dans le corpus).
- **`tenchi nage` ↔ [Tenshi nage](https://ddorch.github.io/aikidoagro/techniques/tenshi-nage/)** (0,90) : homonymes à trancher par un humain — 天地 (ciel-terre, décrit dans l'inventaire) vs le `tenshi-nage` du référentiel ; ce n'est pas forcément la même technique.
- **`seiza`** → exact via l'alias `Seiza` de [Suwari waza](https://ddorch.github.io/aikidoagro/situations/suwari-waza/) : la posture nomme la situation de travail ; lien acceptable mais à assumer.
- **`shomenuchi ikkyo undo`** (undoka) : pas de page propre ; relié à Ikkyo (plausible), Shomen uchi et aux 2 mouvements `tachi/suwari waza, Shomen uchi, Ikkyo`. Seuls undoka du corpus ont assez de matière pour ce traitement.
- **Familles plurielles** : `kokyu` → Kokyu hoo + Kokyu nage ; `hanmi` → 3 pages ; `irimi` → Irimi nage + Sokumen irimi nage ; `kaiten nage` → Soto/Uchi kaiten nage ; `1er kyu` → 3 programmes (FFAAA, ASU, Strasbourg). Un terme peut donc pointer vers plusieurs pages.
- **Proximités rejetées par le seuil** (à revoir manuellement si besoin) : `ushiro mune dakishime` ↔ Ushiro hage ijime (0,897 — étreinte vs encerclement, proches mais distincts) ; `ushiro tekubitori` ↔ Ushiro Eri dori (0,828) ; `katate kosatori` ↔ Katate dori (Gyaku hanmi) (0,833).
- **`gyaku hanmi katate dori`** → exact par égalité de tokens avec « Katate dori (Gyaku hanmi) » (ordre des mots différent).

## 4. Termes sans équivalent (168) — lecture

Ils ne sont pas « manquants », ils nomment surtout ce que le site ne couvre pas encore :
- **rôles** (14/14) et **ukemi** (7/7) : aucune page — le `GLOSSARY.md` du dépôt les couvre déjà en partie (Tori, Uke, Ukemi) ;
- **positions/kamae** (24/35) : `tai sabaki`, `tenkan`, `hanza`, `shikko`… notions de déplacement sans page dédiée ;
- **familles de techniques** (19/46) : `buki waza`, `osae waza`, `kaeshi waza`, `kansetsu waza`, `kihon waza`, `nage`, `gaeshi`… classes, pas entités ;
- **saisies non référentielles** (11/30) : `tekubitori`, `kubishime`, `ryomune dori`, `shime`, `ushiro waza`, `bokken dori`… ;
- **attaques non référentielles** (9/16) : `atemi`, `ganmenuchi`, `gedan/yoko/mawashi geri`, `munetsuki`, `kogeki`… ;
- **grades-concepts** (8/11) : `kyu`, `dan`, `shodan`, `hakama`… les pages progressions étant des programmes, pas des notions ;
- **autre** (76/85) : vocabulaire philosophique et d'usage (`ki`, `musubi`, `zanshin`, `rei`, `dojo`, `tatami`…), undoka (`funakogi undo`, `happo undo`…), armements (`bo`, `jo`, `tanto` seuls…).

Conséquence pour le glossaire : environ **2 termes sur 3 seront des fiches de définition sans lien site** (ou seulement vers le `GLOSSARY.md`), ce qui est attendu.

## 5. Recommandations pour #44 (catégories, index alphabétique, liens croisés)

1. **Règle de lien croisé** : lier automatiquement terme → page seulement sur **exact** (nom/alias du référentiel) — 48 termes ; exposer les **plausible** (28) comme suggestions « voir aussi » à valider humainement, jamais en lien dur.
2. **Réutiliser les `alias` du référentiel** comme source des variantes du glossaire (c'est déjà le mécanisme : `Shiho nage`, `Kokyu ho`, `Seiza`, `Ryokata dori`, `Katate dori`…) plutôt que de dupliquer l'information.
3. **Pas de lien terme → mouvement** en lien primary : les 267 pages mouvement sont des combinaisons (titre = situation, attaque, technique) ; les 32 liens trouvés ici sont des bonus de contexte, pas des cibles de glossaire.
4. **Index alphabétique** : trier sur la chaîne normalisée (minuscules, sans accents) mais afficher les `nom` avec accents et césures du référentiel (`Ikkyo`, `Kokyu hoo`) ; prévoir une note d'homonymie pour `kata` (forme / épaule) et regrouper les variantes sous l'entrée principale (`koshinage` → Koshi nage, `kubinage` → Kubi nage).
5. **Catégories du glossaire** : calquer sur celles de l'inventaire (techniques, saisies/attaques, situations, positions, rôles, ukemi, grades) ; seules les trois premières ont des pages sitewide, le reste sont des fiches seules. Les progressions « programmes » méritent une rubrique à part (liens depuis les grades-concepts, pas l'inverse).
6. **Trous à signaler au référentiel** (pas au glossaire) : pas de page générique `katate dori` ; `ushiro ryo kata dori` n'a aucun terme corpus direct (le terme générique `ryokata dori` est absorbé par l'alias de la page mae) ; `uki-otoshi` et `ushiro-hage-ijime` attendent un terme corpus.
7. **Reproductibilité** : le script (`correspondances-glossaire-match.py`) relit l'inventaire + `data/referentiel.json` ; toute évolution du référentiel (nouvelles techniques, alias) doit déclencher une réexécution avant la mise en prod du glossaire.

---

*Rappel des URLs de départ : hub [Techniques](https://ddorch.github.io/aikidoagro/techniques/) (annuaire des 5 familles), pages d'entités [`/techniques/<id>/`](https://ddorch.github.io/aikidoagro/techniques/ikkyo/), [`/attaques/<id>/`](https://ddorch.github.io/aikidoagro/attaques/shomen-uchi/), [`/situations/<id>/`](https://ddorch.github.io/aikidoagro/situations/tachi-waza/), [`/progressions/<id>/`](https://ddorch.github.io/aikidoagro/progressions/ffaaa-1er-kyu/), mouvements [`/mouvements/<id>-<slug>/`](https://ddorch.github.io/aikidoagro/mouvements/69-tachi-waza-shomen-uchi-ikkyo/). Base de déploiement : `https://ddorch.github.io/aikidoagro/`.*
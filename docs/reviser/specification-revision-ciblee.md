# Spécification de la révision ciblée et des filtres

## Statut et vocabulaire

Spécification issue de la carte [Carte : révision ciblée depuis les listes et filtres sur /reviser/](https://github.com/DDorch/aikidoagro/issues/20) (carte #20) ; elle consolide les onze décisions du grilling du mainteneur (ticket [Rédiger la spécification « révision ciblée et filtres »](https://github.com/DDorch/aikidoagro/issues/21), ticket #21) et la variante A du prototype (ticket [Prototyper la barre de filtres et la session de révision ciblée sur /reviser/](https://github.com/DDorch/aikidoagro/issues/22), ticket #22). Elle décrit le comportement de la fonctionnalité ; elle ne l'implémente pas. L'implémentation est l'étape suivante, au-delà de la carte #20, qui s'arrête ici : spécification rédigée, route vers l'implémentation dégagée.

Le vocabulaire suit le glossaire : **révision ciblée** et **révision quotidienne** ; **mouvement** ≠ **technique** (un mouvement appartient à une technique ; « Kote gaeshi » est une technique du référentiel, pas une attaque) ; **Progression** (pas « grade ») ; « référentiel » est masculin.

Les données ne changent pas : `data/referentiel.json` — 157 mouvements (149 pourvus d'au moins une vidéo, 8 sans), 21 techniques, 17 attaques, 6 situations, 15 progressions, 9 sources. Chaque mouvement porte au plus une situation, une attaque et une technique, et 0 à N progressions et sources.

## Bouton « Réviser cette liste »

Emplacement (décision Q2) :

- **Hub `/techniques/`** : un bouton près de la liste des mouvements. Le lien cible la **liste complète des 157 mouvements**, indépendamment du filtre texte de navigation du hub (décision Q10) : `/reviser/?tout=1`.
- **Pages d'entité des 5 familles** (techniques, attaques, situations, progressions, sources), via le composant partagé `PageEntite` : un bouton dans la section « Mouvements liés », ciblant la liste de la page : `/reviser/?<paramètre>=<id>` (voir plus bas).
- **`/recherche/` est exclue** : aucun bouton n'y est injecté (hors périmètre de la carte #20).
- La **page de mouvement** est inchangée : « Réviser ce mouvement » (`/reviser/?carte=<id>`) conserve son comportement actuel.

Le bouton est un **simple lien** (décision Q6) : il fonctionne sans JavaScript et mène à une URL partageable.

Le bouton n'est affiché **que si la liste de la page contient au moins un mouvement pourvu d'au moins une vidéo** :

- page d'entité sans mouvement lié (`Jo dori`, « Aucun mouvement ») : pas de bouton — rien à réviser ;
- page d'entité dont tous les mouvements sont sans vidéo : pas de bouton — la session serait vide d'entrée ; la page signale déjà « (sans vidéo) » par mouvement.

Dans l'état actuel des données, seul `Jo dori` (0 mouvement) est concerné par la première règle ; les 67 pages d'entité qui portent au moins un mouvement (21 techniques, 17 attaques, 5 situations, 15 progressions, 9 sources) en contiennent tous au moins un pourvu d'au moins une vidéo. Le second cas ne se présente pas aujourd'hui, mais son comportement est défini.

## Paramètres d'URL

La sélection ciblée est portée par les paramètres d'URL de `/reviser/` (décision Q6) : partageable, bookmarkable, retour arrière naturel.

| Paramètre | Valeurs | Rôle |
| --- | --- | --- |
| `tout` | `1` | révision ciblée de tout le référentiel (157 mouvements). |
| `prog` | identifiant de progression | restreint aux mouvements portant cette progression (répétable). |
| `tech` | identifiant de technique | restreint aux mouvements de cette technique (répétable). |
| `att` | identifiant d'attaque | restreint aux mouvements de cette attaque (répétable). |
| `sit` | identifiant de situation | restreint aux mouvements de cette situation (répétable). |
| `src` | identifiant de source | restreint aux mouvements citant cette source (répétable). |
| `carte` | identifiant de mouvement | mode carte unique (existant), inchangé. |

Règles :

- `tout=1` est exclusif : s'il est présent, les autres paramètres de sélection sont ignorés.
- `carte=<id>` l'emporte : le mode carte unique gagne, les paramètres de sélection sont ignorés (comportement actuel inchangé).
- Les identifiants inconnus ou malformés sont ignorés, sans erreur ; si tous les paramètres de sélection sont invalides, la page retombe sur la révision quotidienne.
- **Aucun paramètre de sélection** : `/reviser/` garde le **comportement actuel** (décision Q9) — seules les cartes dont l'échéance est arrivée, triées par échéance. Le mode ciblé n'existe que si `tout` ou au moins un paramètre de filtre est présent.

Exemples :

- `/reviser/?tout=1` — bouton du hub ;
- `/reviser/?tech=kote-gaeshi` — page de la technique « Kote gaeshi » (15 mouvements) ;
- `/reviser/?prog=ffaaa-3eme-kyu` — page de la progression « FFAAA 3ème Kyu » (21 mouvements) ;
- `/reviser/?tech=kote-gaeshi&prog=ffaaa-3eme-kyu` — exemple du mainteneur : 4 mouvements, tous pourvus d'au moins une vidéo.

## Barre de filtres sur /reviser/

Emplacement (décision Q8) : la barre de filtres vit dans l'onglet « Réviser » existant (« À réviser »), en tête de l'onglet. L'onglet « Données manquantes » reste **global** : il liste toujours les 8 mouvements sans vidéo, indépendamment de toute sélection.

Dès qu'un mode ciblé est actif (au moins un paramètre de sélection dans l'URL), l'onglet affiche, de haut en bas :

1. **Filtres actifs** : une puce par valeur sélectionnée (libellé canonique + bouton ✕ pour la retirer) et un bouton « Effacer tout ». Sans filtre (`tout=1`) : le message « Aucun filtre — la sélection couvre tout le référentiel. »
2. **Bandeau** : « Révision ciblée — <sélection> : N mouvements » puis, le cas échéant, « , X sans vidéo exclu(s) ». `<sélection>` réunit les libellés des filtres actifs séparés par « · », dans l'ordre des dimensions (progressions, techniques, attaques, situations, puis sources), ou « tout le référentiel » sans filtre. Singulier/pluriel : « 1 mouvement » / « 2 mouvements » ; « 1 sans vidéo exclu » / « 2 sans vidéo exclus ».
3. **Panneaux** (variante A du prototype — panneaux dépliables, un `<details>` par dimension), dans l'ordre (décision Q5) :
   - **Progressions** — ouvert par défaut, valeurs groupées par famille (FFAAA, FFAAA CSDGE, Strasbourg Université Club, Hombu Dojo), dans cet ordre d'affichage ;
   - **Techniques** ;
   - **Attaques** ;
   - **Situations de travail**.

   Chaque valeur est une case à cocher portant le libellé canonique et l'**effectif** de mouvements la portant. L'effectif n'est **pas** croisé avec les autres filtres actifs : il compte les mouvements correspondant à cette seule valeur (sémantique du prototype).
4. **Bouton de lancement** : « Réviser les N mouvements » (N = mouvements de la sélection pourvus d'au moins une vidéo). Si la sélection ne contient aucun mouvement avec vidéo : avertissement « Aucun mouvement avec vidéo dans cette sélection (X sans vidéo). » — ou « Aucun mouvement dans cette sélection. » si la sélection est vide — et aucun bouton.

L'arrivée sur `/reviser/` avec un ou plusieurs paramètres de sélection affiche cette barre, préremplie avec la sélection venue de l'URL ; **la session ciblée ne démarre pas automatiquement** — elle commence au clic sur le bouton de lancement. Le bouton « Réviser cette liste » des pages de liste est donc un lien qui prépare la sélection, pas qui la lance.

Règles de correspondance (décision Q4) : **OU** entre plusieurs valeurs d'une même dimension, **ET** entre dimensions. Le paramètre `src` participe au ET comme les autres, mais **n'a pas de panneau** dans la barre : les quatre dimensions de filtrage sont progression, technique, attaque, situation (décision Q4) ; un `src` venant d'une page de source apparaît comme puce amovible.

Le titre du panneau des progressions est « Progressions », **sans** la mention « (grade) » figurant au prototype : le glossaire et la spécification de consultation imposent « Progression », pas « grade ».

Familles de progressions : `data/referentiel.json` ne porte pas de champ `famille` ; les familles sont dérivées du `nom` de la progression par préfixe, du plus spécifique au plus général (« FFAAA CSDGE », « Strasbourg Université Club », « Hombu Dojo », « FFAAA »). Répartition actuelle : FFAAA ×5, FFAAA CSDGE ×3, Strasbourg Université Club ×6, Hombu Dojo ×1. Une progression sans préfixe connu formerait un bloc « Autres progressions » (vide aujourd'hui). L'alternative consistant à ajouter un champ `famille` au schéma et à la migration est écartée : aucune donnée n'est touchée, et la dérivation est fixée par un test.

Pendant une session ciblée, un lien « Modifier les filtres » ramène à la barre en gardant la sélection courante.

## File de révision ciblée

- **Entrée en file** (décision Q3) : tous les mouvements de la sélection **pourvus d'au moins une vidéo** entrent en file, **quelle que soit leur échéance**. Les mouvements sans vidéo en sont exclus, avec le compte annoncé au bandeau (décision Q7).
- **Ordre** : ordre FSRS — échéance croissante ; les cartes jamais révisées sont traitées comme dues « maintenant » (le tri de la révision quotidienne, moins le filtre d'échéance).
- **Notation** : les quatre boutons existants (« À refaire », « Difficile », « Correct », « Facile ») et le même chemin FSRS que la révision quotidienne : chaque notation met à jour la mémoire habituelle de la carte (magasins IndexedDB `etats` et `compteurs`), **sans jamais réinitialiser** la mémoire du pratiquant (décision Q3 ; glossaire).
- **« Revoir dans cette session »** (question Q5 du prototype) : conservé en mode ciblé — la carte repoussée réapparaît en fin de file.
- « Passer sans noter », « Signaler un problème » et la sélection des vidéos (dédiées d'abord, puis générales) : inchangés.
- **Progression** : le compteur de l'onglet « À réviser (N) » affiche la taille de la file ciblée ; « Données manquantes (8) » est inchangé. Le bandeau reste visible pendant la session, à côté de la progression « Carte n / N ».
- **Révision quotidienne** : sans paramètre de sélection, le comportement actuel est inchangé (décision Q9) — seules les cartes arrivées à échéance, triées par échéance ; le bouton « Reconstruire la file » reste.

## Écran de fin de session ciblée

(question Q4 du prototype, wording validé par le mainteneur.) Quand la dernière carte de la file est notée :

- « **Session terminée** — N cartes révisées » puis, le cas échéant, « · X remises en fin de file » ;
- mention : « La mémoire FSRS habituelle a été mise à jour ; elle n'a pas été réinitialisée. » ;
- **[Retour à la révision quotidienne]** : efface les filtres et ramène à la révision normale (les cartes dont l'échéance est arrivée) ;
- **[Réviser une autre liste]** : revient à la barre de filtres en **gardant la sélection actuelle**, pour la modifier et enchaîner une autre session ciblée tout de suite.

L'écran de fin quotidien (« Session terminée… Reconstruire la file ») est inchangé ; l'écran ciblée ne le remplace qu'en mode ciblé.

## Cas limites et arbitrages

Les cas répertoriés dans le brouillard de la carte sont tranchés ainsi :

1. **Page d'entité sans mouvement lié** (`Jo dori`) : pas de bouton « Réviser cette liste ».
2. **Liste dont tous les mouvements sont sans vidéo** : pas de bouton sur la page ; dans la barre de filtres, avertissement « Aucun mouvement avec vidéo dans cette sélection (X sans vidéo). » et pas de bouton de lancement. Aucun cas dans l'état actuel des données, comportement défini quand même.
3. **Mouvement rattaché à plusieurs progressions** : filtrer par une progression inclut les mouvements qui la portent **parmi d'autres** (`m.progressions.includes(id)` — sémantique du prototype, validée). Symétriquement, un mouvement apparaît dans la sélection de chacune de ses progressions.
4. **Mouvement sans progression** (9 dans les données) : jamais retenu par un filtre `prog` ; inclus dans « tout le référentiel » et dans toute sélection sans dimension progression.
5. **Jyuwaza et exercices** : un jyuwaza n'a pas de technique, un exercice n'a pas de titre canonique — ils sont exclus dès qu'un filtre `tech` est actif ; inclus par ailleurs. Le bouton du hub (`tout=1`) les couvre.
6. **Paramètre `src` et les quatre dimensions** : la décision Q2 place un bouton sur les pages de sources et la décision Q4 limite les dimensions de filtrage à quatre. Arbitrage : `src` est un paramètre de sélection à part entière (puce amovible, participe au ET) mais **sans panneau** dans la barre. L'entrée « révision ciblée » du glossaire (non commitée) cite technique, attaque, situation et progression ; le bouton des pages de sources reste valable — la source est l'ancrage de la liste, pas une dimension de filtrage.
7. **`tout` combiné à d'autres paramètres** : `tout` l'emporte, les autres sont ignorés.
8. **`carte` combiné à des filtres** : le mode carte unique l'emporte, les filtres sont ignorés.
9. **Export/import JSON et compteurs par carte : sans effet de bord en mode ciblé** (confirmation demandée par la carte). La révision ciblée écrit par les mêmes chemins `saverEtat` / `saverCompteur`, dans les mêmes magasins (`etats`, `compteurs`, `signalements`) ; le format d'export est inchangé ; un import remplace l'ensemble des données locales et reconstruit la file courante (quotidienne ou ciblée). Aucun magasin ni clé supplémentaire.

## Route d'implémentation

La spécification est implémentable sans décision supplémentaire ; le travail se découpe ainsi (tranché par la session d'implémentation) :

- **`src/lib/ref.js`** : helper des familles de progressions (correspondance par préfixe, fixée par test) ; helper de construction des liens ciblés (`/reviser/?…`) depuis une famille d'entité — centralise le nommage des paramètres.
- **Pages Astro** (statiques, sans JavaScript) : bouton dans `src/pages/techniques/index.astro` (`?tout=1`) et dans `src/components/PageEntite.astro` (conditionné à la présence d'au moins un mouvement avec vidéo).
- **Île Vue `ReviserApp.vue`** : lecture des paramètres d'URL (`tout`, `prog`, `tech`, `att`, `sit`, `src`, priorité `carte`) ; mode ciblé (sélection → file, ordre FSRS) ; barre de filtres (panneaux, puces, bandeau, effectifs, lancement) ; écran de fin ciblée à deux sorties. Le stockage (`stockage.js`) et le moteur FSRS (`fsrs.js`) ne changent pas.
- **Données et schéma** : aucune modification.
- Le prototype (`prototypes/filtres-revision.html`, branche jetable `prototype/filtres-revision`, commit `f9329ae`, jamais fusionnée) est la référence visuelle de la variante A ; son banc d'assertions jsdom (34 assertions : rendu des variantes, exemple Kote gaeshi · FFAAA 3ème Kyu → 4 mouvements, sans filtre → 149 cibles + 8 exclus, OU/ET, flux de session complet) sert de base aux vérifications.

## Critères d'acceptation

- Le hub `/techniques/` et les 67 pages d'entité portant au moins un mouvement avec vidéo affichent un bouton « Réviser cette liste » ; `Jo dori` et `/recherche/` n'en affichent aucun ; le bouton est un simple lien qui fonctionne sans JavaScript.
- `/reviser/?tout=1` : bandeau « Révision ciblée — tout le référentiel : 149 mouvements, 8 sans vidéo exclus » ; file de 149 cartes, quelle que soit leur échéance.
- Exemple du mainteneur — `/reviser/?tech=kote-gaeshi&prog=ffaaa-3eme-kyu` : bandeau « Révision ciblée — FFAAA 3ème Kyu · Kote gaeshi : 4 mouvements » ; file de 4 cartes.
- OU dans une dimension, ET entre dimensions ; effectif par valeur non croisé ; le retrait d'une puce et « Effacer tout » mettent à jour le bandeau et la file.
- Panneau « Progressions » : blocs par famille dans l'ordre FFAAA, FFAAA CSDGE, Strasbourg Université Club, Hombu Dojo ; titre « Progressions » sans mention « (grade) ».
- Sans paramètre de sélection, `/reviser/` se comporte comme aujourd'hui (seules les cartes arrivées à échéance, triées par échéance).
- Une notation en mode ciblé met à jour la mémoire FSRS habituelle par carte ; la mémoire n'est jamais réinitialisée ; l'export, l'import et les compteurs sont inchangés en mode ciblé.
- Écran de fin : « Session terminée — N cartes révisées » + [Retour à la révision quotidienne] (efface les filtres) + [Réviser une autre liste] (garde la sélection) ; « Revoir dans cette session » repousse la carte en fin de file.
- L'onglet « Données manquantes » liste toujours les 8 mouvements sans vidéo, quelle que soit la sélection.
- Une URL partagée recharge le même mode et la même sélection ; `carte` conserve sa priorité.
- Mobile-first et accessibilité (WCAG 2.1 AA) : panneaux et puces pilotables au clavier, contrôles libellés, bandeau annoncé (`aria-live`), aucun débordement horizontal.
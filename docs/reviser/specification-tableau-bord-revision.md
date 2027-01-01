# Spécification — tableau de bord de l'état de révision sur `/reviser/` et reset de la base de révision

Origine : carte [Carte : tableau de bord de l'état de révision sur /reviser/ + reset de la base](https://github.com/DDorch/aikidoagro/issues/60) (wayfinder), décision issue de
[Tableau de bord : définition des indicateurs sur la sélection courante](https://github.com/DDorch/aikidoagro/issues/63),
[Tableau de bord : mise en forme en haut de la page réviser](https://github.com/DDorch/aikidoagro/issues/61) et
[Reset de la base : déroulé de la confirmation et de l'après-reset](https://github.com/DDorch/aikidoagro/issues/62).
Maquette : branche jetable `prototype/tableau-bord-revision`, fichier `prototypes/tableau-bord-revision.html` (variante retenue : B).
Vocabulaire : `GLOSSARY.md` — « Base de révision », « Révision ciblée », « mouvement », « progression ».
Prédécesseur : `docs/reviser/specification-revision-ciblee.md`.

## Problem statement

Le praticien qui révise sur `/reviser/` ne voit jamais l'état de sa **base de révision**. Il ignore combien de cartes
l'attendent, à quel point sa mémoire a progressé (combien de mouvements tout juste découverts, combien en cours, combien
mémorisés), combien de révisions il a accumulées et quand il a révisé pour la dernière fois. Et ces questions se posent
souvent **par sélection** : le praticien qui révise le 4ème kyu FFAAA veut savoir où il en est de *ce* kyu, pas de tout
le référentiel.

Par ailleurs, quand la base dérive (mauvais appareil, changement d'usage, essais), il n'existe aucun moyen d'effacer la
mémoire de révision : export/import existent, mais aucun reset. La seule option est de vider le stockage du navigateur à
la main — invisible pour le praticien, effrayante par nature.

## Solution

Deux ajouts sur `/reviser/`, aucun compte, aucune synchronisation — tout reste local.

**Un tableau de bord en tête de page** (variante B « Carte de synthèse », retenue par le mainteneur sur maquette) :
un panneau unique encadré affichant le grand nombre de cartes **à réviser aujourd'hui**, une **barre empilée**
proportionnelle de la répartition (nouvelles / en apprentissage / en rappel), et un pied avec le nombre total de
révisions et la date de la dernière révision. Tous les indicateurs se calculent sur la **sélection courante** — la
sélection ciblée portée par les paramètres d'URL (cinq dimensions prog/tech/att/sit/src) s'il y en a une, sinon toute
la base (révision quotidienne). Le tableau de bord et la file de révision partagent la même sélection et se recalculent
en direct : aux changements de filtre comme après chaque notation.

**Un reset global de la base de révision** dans la section « Mes données » : bouton « Réinitialiser la base de
révision » avec avertissement immédiat, confirmation lourde en ligne (saisie du mot `REINITIALISER`, export proposé en
amorce sans être exigé), effacement sur place de la mémoire de révision — états FSRS et compteurs — avec message de
confirmation et reconstruction immédiate de la file.

## User stories

1. En tant que praticien, je veux voir d'un coup d'œil le nombre de cartes à réviser aujourd'hui, pour savoir combien de cartes m'attendent avant de lancer une session.
2. En tant que praticien, je veux que le compte « à réviser aujourd'hui » inclue les cartes jamais révisées, pour qu'une base neuve ne paraisse pas vide alors que tout est à faire.
3. En tant que praticien, je veux voir la répartition de ma base en trois casiers — nouvelles, en apprentissage, en rappel —, pour saisir l'état de ma mémoire d'un seul regard.
4. En tant que praticien, je veux voir le total de cartes suivies sur la sélection, pour situer la répartition (sur combien de mouvements).
5. En tant que praticien, je veux voir le nombre total de révisions, pour mesurer mon travail accumulé.
6. En tant que praticien, je veux voir la date de la dernière révision, pour savoir depuis quand je n'ai pas révisé.
7. En tant que praticien qui révise une sélection ciblée (par exemple le 4ème kyu FFAAA), je veux que les indicateurs ne couvrent que les mouvements de cette sélection, pour que les statistiques parlent de ce que je travaille réellement.
8. En tant que praticien sans sélection (révision quotidienne), je veux que le tableau de bord couvre toute la base, pour voir la situation générale.
9. En tant que praticien qui change les filtres d'une sélection ciblée, je veux que le tableau de bord se recalcule instantanément, pour comparer les sélections sans recharger la page.
10. En tant que praticien qui note une carte, je veux que le tableau de bord se mette à jour après la notation, pour voir l'effet immédiat de ma session.
11. En tant que praticien arrivant sur une base neuve, je veux que le tableau de bord affiche des zéros et un trait vacant, pour que le panneau soit toujours là comme point de départ (« tout est à faire »).
12. En tant que praticien au dojo sur mobile, je veux que le panneau se replie naturellement sur petit écran, pour le lire sans zoom.
13. En tant que praticien qui veut repartir de zéro, je veux un bouton « Réinitialiser la base de révision », pour effacer ma mémoire quand j'en décide.
14. En tant que praticien, je veux un avertissement disant clairement que l'effacement est global (« toutes sélections confondues ») et irréversible, pour ne pas subir une perte surprise même quand un filtre est actif.
15. En tant que praticien, je veux qu'un export soit proposé avant l'effacement, pour garder une copie de sauvegarde si je le veux.
16. En tant que praticien, je veux devoir taper le mot `REINITIALISER` pour confirmer, pour ne pas effacer par maladresse.
17. En tant que praticien, je veux que le bouton « Effacer définitivement » reste désactivé tant que le mot ne correspond pas, pour que le danger soit explicite à chaque instant.
18. En tant que praticien, je veux un message « Base de révision réinitialisée. » après l'effacement, pour savoir que l'action a réussi.
19. En tant que praticien, je veux que la file et le tableau de bord soient reconstruits immédiatement après l'effacement, sans rechargement de page, pour continuer sans friction.
20. En tant que praticien en pleine session de révision, je veux pouvoir réinitialiser à tout moment (la session se termine), pour ne jamais être prisonnier d'un état que je veux effacer.
21. En tant que praticien, je veux que le reset ne touche qu'à la mémoire de révision (états et compteurs), pour que rien d'autre — notamment les signalements — ne soit impacté.
22. En tant que praticien, je veux que les mouvements de la sélection sans vidéo soient exclus des comptages, pour que le tableau de bord ne compte que ce qui est réellement révivable.

## Implementation decisions

Décisions issues des tickets #63 (définition), #61 (mise en forme) et #62 (reset) ; le détail des échanges est dans
les commentaires de résolution de chaque ticket.

### Tableau de bord — sémantique des indicateurs

Tous les indicateurs se calculent sur la **sélection courante** : la sélection ciblée (moteur `selectionRevision`,
mêmes paramètres d'URL que la révision ciblée) s'il existe, sinon toute la base. Le tableau de bord et la file de
révision partagent strictement la même sélection.

1. **« À réviser aujourd'hui »** : cartes dont l'échéance FSRS est arrivée (`due` ≤ maintenant), **jamais révisées
   comprises** — une carte sans état est traitée « maintenant », exactement comme dans la file quotidienne. L'indicateur
   répond à « combien de cartes ai-je à traiter maintenant ? ».
2. **Répartition** en trois casiers sur la sélection, dérivée de l'état FSRS de la carte :
   - **Nouvelles** : état FSRS `New` (jamais révisées) ;
   - **En apprentissage** : états `Learning` et `Relearning` (cartes en cours, reprises après oubli comprises) ;
   - **En rappel** : état `Review` (cartes mémorisées).
   La répartition est affichée avec le **total de cartes suivies** sur la sélection (`cibles` de `selectionRevision` :
   mouvements pourvus d'au moins une vidéo).
3. **Nombre total de révisions** : somme des compteurs (`revues`) sur les cartes de la sélection.
4. **Dernière révision** : la plus récente des `last_review` sur la sélection ; trait vacant (« aucune révision sur
   cette sélection ») si la sélection n'a jamais été révisée.

Règles transverses :

- **Toujours visible**, base neuve comprise : zéros et trait vacant, pas d'écran ni de masqueage spécifiques.
- **Recalcul en direct** : à chaque changement de filtre en mode ciblée (avant lancement) et après chaque notation —
  mécanique réactive existante de l'île, la file et le tableau de bord réagissent ensemble.
- **Mouvements exclus** (sélection sans vidéo) : ni comptés ni affichés — le bandeau de sélection les signale déjà.
- Pas de lapses, pas de décompte « jamais révisées » : la répartition couvre déjà l'information.

### Tableau de bord — mise en forme (variante B « Carte de synthèse »)

Panneau **unique** encadré, en tête de `/reviser/` — sous le bandeau de sélection s'il existe, au-dessus de la file :

- le **grand nombre** « à réviser aujourd'hui », suivi de « sur N cartes suivies » ;
- une **barre empilée proportionnelle** de la répartition, avec légende et comptes : Nouvelles en roi (`#991b1b`),
  En apprentissage en or (`#a16207`), En rappel (cartes connues) en olive (`#556b2f`) — tokens du site (thème clair) ;
- un **pied** : « N révisions au total · dernière révision : … » (trait vacant si aucune).

Comportement responsive : le haut du panneau passe à la ligne sur mobile, la barre reste sur une ligne. En base neuve,
la barre est pleine roi (« 156 à réviser aujourd'hui sur 156 cartes suivies », 156 nouvelles). (Structure et couleurs
issues de la maquette `prototype/tableau-bord-revision`, branche jetable — variante B retenue par le mainteneur ; les
variantes A « bande de chiffres » et C « bandeau fusionné » sont écartées. Couleurs des casiers réaffectées par le
mainteneur le 2027-01-02 : « en rappel » (cartes connues) était peint en rouge, ce qui signalait à tort les cartes
maîtrisées ; il est passé à l'olive, le rouge allant aux « nouvelles ».)

### Reset de la base

**Périmètre** : effacer les deux magasins `etats` et `compteurs` de la base IndexedDB locale ; **conserver**
`signalements` (canal distinct, mis en sourdine, appelé à disparaître de la base locale à terme — effort futur distinct ;
la clause « conserve les signalements » disparaîtra d'elle-même avec ce magasin). Le reset est **toujours global** —
jamais partiel par sélection, même quand un filtre est actif.

**Emplacement et libellés** : bouton « **Réinitialiser la base de révision** » dans la section « Mes données », à côté
d'Exporter/Importer ; ligne d'avertissement immédiate sous la section : « Efface **toutes** vos révisions, toutes
sélections confondues. Cette action est irréversible. »

**Confirmation lourde** — panneau dépliable **en ligne** dans « Mes données » (pas de boîte de dialogue modale),
contenant :

- le rappel de l'avertissement ;
- un bouton « **Exporter d'abord (JSON)** » — proposé en amorce, **non bloquant** : on peut confirmer sans avoir
  téléchargé (exiger un téléchargement réussi serait fragile sur mobile) ;
- un champ de saisie : taper `REINITIALISER` (insensible à la casse, espaces trimés) ;
- le bouton « **Effacer définitivement** », **désactivé tant que le mot ne correspond pas** ;
- « Annuler ».

**Après l'effacement — mise à jour sur place** (pas de rechargement de page) : vider les états et compteurs en mémoire,
effacer les deux magasins IndexedDB, reconstruire la file, afficher le message « **Base de révision réinitialisée.** »
dans « Mes données » (même mécanique que le message d'import existant, `role="status"`) ; le tableau de bord affiche
l'état neuf en direct — c'est la confirmation visuelle. Si une session de révision était en cours, elle se termine.

**Reset en pleine session** : toujours autorisé ; le bouton reste accessible depuis « Mes données » en permanence.

### Modules touchés

- **Nouveau module pur de calcul des indicateurs** (à côté du moteur de sélection existant, sans dépendance DOM) :
  entrée — cibles de la sélection, états, compteurs ; sortie — `{ à réviser, nouvelles, en apprentissage, en rappel,
  cartes suivies, révisions, dernière révision }`. C'est la couture de test principale (voir plus bas).
- **Module de persistance locale** : une fonction d'effacement (clear des magasins `etats` et `compteurs`), dans
  l'esprit des fonctions existantes (transaction unique, connexion mise en cache).
- **Île de révision** (composant Vue) : rendu du panneau en tête de page ; section « Mes données » enrichie (avertissement,
  bouton, panneau de confirmation, message d'après-reset) ; recalcul réactif du tableau de bord sur la sélection.
- Le moteur de sélection et la spécification de la révision ciblée ne changent pas : le tableau de bord consomme la
  sélection telle quelle.

## Testing decisions

Un bon test vérifie le **comportement externe** — chiffres rendus, données effacées, messages affichés — jamais la
structure interne du composant ou l'implémentation IndexedDB.

1. **Module pur de calcul des indicateurs** (`node --test`, aucune dépendance DOM) : given sélection + états +
   compteurs, then les chiffres exacts attendus. Prior art : le banc de la sélection (`tests/ref.test.mjs`), qui
   recalcule les chiffres sur le référentiel réel — mêmes principes ici (casiers FSRS, échéances, comptes, base neuve,
   sélection sans aucune révision).
2. **Harnais DOM de l'île de révision** (jsdom + fake-indexeddb, vitest) — coutures existantes, réutilisées telles
   quelles :
   - rendu du panneau : en révision quotidienne (toute la base) et en sélection ciblée (chiffres restreints à la
     sélection) ; base neuve → zéros et trait vacant ;
   - recalcul en direct : changement de filtre avant lancement, puis notation d'une carte ;
   - déroulé du reset : ouverture du panneau, bouton « Effacer définitivement » désactivé tant que le mot ne correspond
     pas (et sensible à la casse), effacement effectif des magasins `etats`/`compteurs` avec **conservation de
     `signalements`**, message « Base de révision réinitialisée. », file reconstruite, session en cours terminée.
   Prior art : les tests DOM existants de l'île (montage de l'application, fake-indexeddb) et le test du canal
   signalement.

## Out of scope

- Indicateurs par dimension de filtre (détail par progression, technique…) et graphes d'évolution dans le temps.
- Réactivation ou affichage du canal signalement (mis en sourdine ; sa suppression de la base locale est un effort
  futur distinct).
- Synchronisation multi-appareils ou comptes utilisateurs.
- Reset partiel par sélection (le reset est toujours global).
- Toute modification du moteur de sélection ou de la révision ciblée.

## Further notes

- La page visée est `/reviser/` (déployée sur `https://ddorch.github.io/aikidoagro/reviser/`) ; aucune autre page du
  site n'est touchée.
- Les états FSRS proviennent de l'emballage ts-fsrs existant (quatre états : New, Learning, Review, Relearning) ; la
  carte de révision reste le **mouvement** — le filtrage par source ne touche pas la mémoire.
- Les chiffres de la maquette (156 cartes, 42 cibles FFAAA…) sont fictifs ; les chiffres réels dépendent du référentiel
  au moment de l'implémentation — les tests du module pur les recalcule sur le référentiel réel, comme le banc de la
  sélection.
- Carte d'origine : [carte #60](https://github.com/DDorch/aikidoagro/issues/60) — frontière épuisée le 2027-01-01,
  cette spec est l'acte de handoff. L'implémentation sera planifiée dans un effort séparé.

# Spécification de consultation, navigation et recherche

## Statut et vocabulaire

Spécification issue du ticket « Spécifier la consultation, la navigation et la recherche » (carte #1, ticket #7). Elle décrit le site consultable ; elle n'implémente pas les pages.

Le vocabulaire suit le glossaire : **Progression** (pas « grade »), **Source** (pas « référence »). Les « familles » sont les types d'entité existants — techniques, attaques, situations, progressions, sources — et non une nouvelle taxonomie.

Les routes de base sont celles de la spécification de migration ; ce ticket ajoute la page de recherche et la page 404. L'ancien site reste l'archive ; aucune table d'anciennes URL ni redirection n'est produite.

## Carte des pages

| Route | Page | Rôle |
| --- | --- | --- |
| `/` | Accueil | Présentation du club, accès à Infos pratiques, Techniques et Réviser |
| `/club/` | Le Club | À propos, comité, statuts et règlement |
| `/infos-pratiques/` | Infos pratiques | Horaires, dojo, tarifs, documents et certificat médical |
| `/techniques/` | Hub de référence | Annuaire des familles et liste des mouvements |
| `/techniques/<slug>/` | Page technique | Fiche d'une technique et mouvements liés |
| `/attaques/<slug>/`, `/situations/<slug>/`, `/progressions/<slug>/`, `/sources/<slug>/` | Pages d'entité | Fiche d'une attaque, situation, progression ou source et mouvements liés |
| `/mouvements/<id>-<slug>/` | Page de mouvement | Fiche complète d'un mouvement, vidéos et liens de navigation croisée |
| `/reviser/` | Révision | Onglets « À réviser » et « Données manquantes » |
| `/recherche/` | Recherche | Recherche plein texte Pagefind |
| `404` | Page introuvable | Retour vers l'accueil et le hub |

Il n'y a pas de pages d'index `/mouvements/`, `/attaques/`, `/situations/`, `/progressions/` ou `/sources/` : le hub `/techniques/` joue ce rôle. La navigation principale reste les cinq pages actées — Accueil, Le Club, Infos pratiques, Techniques, Réviser — plus l'accès à la recherche. Les onglets de révision ne sont pas des routes séparées.

## Hub `/techniques/`

Le hub est le point d'entrée unique du référentiel :

- annuaire des 21 techniques, 17 attaques, 6 situations, 15 progressions et 9 sources, avec leurs liens de fiche ;
- liste filtrable des 157 mouvements, chaque entrée renvoyant à `/mouvements/<id>-<slug>/` ;
- `Jo dori` apparaît dans les situations avec « Aucun mouvement » et sa page existe ;
- les filtres portent sur les familles et les libellés canoniques ; ils ne créent pas de taxonomie supplémentaire ;
- la liste et les liens restent présents sans JavaScript ; le filtrage est une amélioration progressive ;
- lien vers la recherche et vers les pages d'entité.

## Pages d'entité

Chaque page d'entité affiche :

- le libellé canonique et ses alias migrés ;
- la description existante, si elle existe ;
- l'URL de la source, pour une source ;
- le nombre et la liste des mouvements liés, avec leur titre généré et un lien vers leur page.

Les descriptions vides ne sont pas affichées. Aucune description nouvelle ni aucun nom japonais ne sont rédigés. Les alias et les anciens libellés éventuels sont réunis dans un bloc « Autres libellés » replié lorsqu'ils diffèrent du libellé canonique. Une entité sans mouvement, comme `Jo dori`, conserve sa page avec la mention « Aucun mouvement ». Aucun lecteur vidéo n'est intégré sur ces pages.

## Pages de mouvement

Une page de mouvement affiche :

- le titre généré ;
- les tags cliquables de situation, attaque, technique, progression et source, lorsqu'ils existent ;
- les vidéos selon les règles ci-dessous ;
- la description existante, si elle existe ;
- un fil d'Ariane `Accueil > Techniques > <titre du mouvement>` ;
- un bloc « Autres libellés » replié si `legacyTitle` diffère du titre généré ;
- l'action de révision décrite plus bas, ou le renvoi vers les données manquantes.

Un jyuwaza n'a pas de technique ; une combinaison sans attaque ou un exercice n'affiche que les tags présents. Les contenus sans description ne montrent pas de section description. Les pages ne reproduisent pas les anciens chemins SPIP et n'utilisent pas les anciennes URL.

## Vidéos dans la consultation

- La page de mouvement affiche toutes les vidéos dédoublonnées : les vidéos dédiées d'abord, puis la ou les vidéos générales avec le badge « Vidéo générale ».
- Les variantes omote/ura sont signalées lorsqu'elles sont présentes dans les données.
- Aucune lecture automatique : le lecteur YouTube est intégré directement (sans clic pour le charger) ; un lien YouTube accompagne chaque vidéo.
- Les pages d'index et les pages d'entité n'intègrent aucun lecteur.
- Un mouvement sans vidéo affiche un message explicite et un lien vers « Données manquantes » ; les 8 mouvements concernés restent consultables.
- Les 9 mouvements qui n'ont qu'une vidéo générale affichent cette vidéo avec son badge.
- La carte de révision utilise la même sélection : dédiées avant générales, une vidéo générale servant de repli.

## Recherche

La recherche retenue est **Pagefind**, indexée après le build Astro dans GitHub Actions. La page `/recherche/` est accessible depuis l'en-tête du site, sur toutes les pages.

Indexé : les pages de contenu `/`, `/club/`, `/infos-pratiques/`, `/techniques/`, les pages d'entité et les pages de mouvement, avec leurs titres, leurs libellés, alias et anciens libellés, et leurs descriptions existantes.

Exclu de l'index : `/reviser/` (mémoire locale), `/recherche/`, la page 404, les vidéos (aucune transcription) et les PDF. Les pages de contenu sont donc indexées, mais pas la page de révision.

La page de recherche présente :

- un champ de recherche avec libellé accessible ;
- des filtres par type : mouvement, technique, attaque, situation, progression, source, page du club ;
- des résultats avec type, titre, extrait et lien ;
- un état vide et un état « aucun résultat » avec renvoi vers `/techniques/` ;
- les résultats annoncés aux technologies d'assistance après chaque recherche.

Pagefind fournit le moteur, les filtres et l'interface ; aucun moteur de recherche client maison n'est maintenu. L'index n'existe pas en développement tant que la commande d'indexation n'a pas été lancée ; il est produit après le build. La page de recherche n'est pas indexée par Pagefind ni par les moteurs de recherche. La documentation de référence est [Pagefind](https://pagefind.app/docs/).

## Navigation et révision

La navigation principale est l'en-tête à cinq entrées : Accueil, Le Club, Infos pratiques, Techniques, Réviser, plus l'accès à la recherche. Sur mobile, les liens sont regroupés dans un menu accessible. Les pages d'entité et de mouvement portent un fil d'Ariane. La navigation croisée passe par les tags de mouvement, les listes de mouvements des pages d'entité, les liens vers les progressions et les sources, et le hub.

### Révision

`/reviser/` reste le seul espace de révision ; il porte les onglets « À réviser » et « Données manquantes » :

- « À réviser » contient le deck de cartes pourvues d'au moins une vidéo ;
- « Données manquantes » liste les 8 mouvements sans vidéo ;
- la page de mouvement propose « Réviser ce mouvement » ; l'action ouvre une tentative sur cette seule carte, toujours avec révélation et notation manuelles, et met à jour FSRS comme une révision ordinaire ;
- le lien cible `/reviser/?carte=<id>` pour une carte pourvue de vidéo, et `/reviser/#donnees-manquantes` sinon ;
- le deck normal n'est pas remplacé ni complété automatiquement par cette action ;
- une page de mouvement sans vidéo renvoie vers « Données manquantes » au lieu de proposer une carte.

Aucune carte n'est intégrée directement dans la page de mouvement. Les erreurs de données sont signalées dans l'espace de révision, sans modifier la note FSRS.

## Mobile, accessibilité, performance et partage

- **Mobile** : mise en page mobile-first, menu réduit, cibles tactiles suffisantes, aucun débordement horizontal.
- **Accessibilité** : cible WCAG 2.1 AA. Structure sémantique, titres hiérarchisés, lien d'évitement, focus visible, navigation clavier, contrastes suffisants, respect de `prefers-reduced-motion`, aucun autoplay. Les lecteurs vidéo et la recherche sont accessibles au clavier ; les résultats de recherche sont annoncés.
- **Sans JavaScript** : les pages de consultation (accueil, club, infos, hub, entité, mouvement) restent lisibles et navigables, lecteur vidéo intégré compris. JavaScript n'est nécessaire que pour la recherche, la révision et le widget Instagram du club.
- **Performance** : pages statiques, photographies en chargement différé, lecteurs YouTube intégrés avec chargement différé, Pagefind chargé pour la recherche, aucun lecteur vidéo sur les index. Les scripts ne sont pas ajoutés aux pages qui n'en ont pas besoin.
- **Partage** : URL canoniques, titre et description propres à chaque page, balises Open Graph et Twitter. Pas de widgets ni de scripts de partage social ou de suivi ajouté. Le widget Instagram Feed du club (Elfsight, sur l'accueil ; décision du ticket #65, qui remplace l'embed manuel du dernier post de #4) reste l'exception acceptée : il charge des scripts tiers (Elfsight, Instagram) au chargement de la page, au choix du mainteneur.
- **Indexation** : `/reviser/`, `/recherche/` et la page 404 sont exclues de l'indexation par les moteurs de recherche ; les autres pages publiques de consultation sont indexables.

## Critères d'acceptation

- Le hub `/techniques/` présente les cinq familles et la liste des 157 mouvements ; aucune route d'index de famille supplémentaire n'est créée.
- Les 21 techniques, 17 attaques, 6 situations, 15 progressions et 9 sources ont une page ; `Jo dori` affiche « Aucun mouvement ».
- Les pages de mouvement affichent titre, tags, description éventuelle, vidéos, progression et sources, fil d'Ariane et action de révision ou renvoi vers les données manquantes.
- Les vidéos dédiées précèdent les générales, les variantes sont signalées, aucune lecture automatique, aucune page d'index ou d'entité n'a de lecteur.
- Les 8 mouvements sans vidéo sont absents du deck et listés dans « Données manquantes » ; les 9 mouvements à vidéo générale seule restent consultables.
- Pagefind est construit après le build et sur `/recherche/` ; l'index couvre les pages et entités de contenu, exclut la révision, la recherche, la 404, les vidéos et les PDF.
- « Réviser ce mouvement » ouvre une tentative sur une seule carte sans notation automatique et sans modifier le deck normal.
- Les critères mobile, WCAG 2.1 AA, fonctionnement sans JavaScript, chargement différé et métadonnées de partage sont vérifiés.
- Aucune URL SPIP, aucune redirection et aucun tableau de correspondance d'anciennes URL ne sont produits.

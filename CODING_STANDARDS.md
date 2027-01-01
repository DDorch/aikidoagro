# Standards de codage

Jugements de revue : ce que ni un test ni un lint ne décide. Les vérifications
mécaniques vivent dans les scripts et la CI.

## Rédaction des textes visibles

Tout texte publié est écrit pour la personne qui lit, avec la voix du club :
factuelle, directe, utile. Avant de publier une rédaction, la relire contre la
liste de tics ci-dessous (relevés dans le dépôt, purge du 2027-01-01 — #68) et
corriger chaque occurrence.

### Principes

1. **Décrire le geste du lecteur, pas la plomberie du site** : il voit le lien,
   la vidéo, le widget.
2. **Les chiffres vivent dans les données** : tout compte visible est lu depuis
   `data/*.json` au build ; une chaîne qui porte un nombre dépendant du contenu
   dérive (cf. « 157 mouvements » affichés alors que le référentiel en comptait
   269).
3. **Une méta description, une idée** ; phrases courtes.
4. **Dire le bénéfice, pas le mécanisme** — ce que le lecteur y gagne, pas la
   façon dont le site s'y prend.

### Tics relevés, avec leur réécriture

| Tic | Exemple du dépôt | Réécriture |
|---|---|---|
| Décrire ce qui est déjà visible | « (lien simple, pas de lecteur intégré) » ; « les vidéos sont hébergées sur YouTube ; le lecteur est intégré directement dans les pages » | supprimer la phrase |
| Expliquer un lien ou un widget | « Instagram du club — le canal d'actualités du club » (le widget Instagram est juste en dessous) | le lien seul |
| Définir par une absence | « pas de filtres ni de moteur de recherche sur cette page » | supprimer |
| Sur-expliquer un détail d'affichage | « La vidéo de référence précède ; les autres restent accessibles » | supprimer |
| Hedge | « pour le moment » | supprimer |
| Formulation guindée | « Ce mouvement ne dispose que de sa vidéo générale » | supprimer, ou « Seule la vidéo générale est disponible » |
| Énumération en méta | « …: mouvements, techniques, attaques, situations, progressions, sources et pages du club » | une idée par page |
| Rassurance technique | « en local » ; « aucun compte, aucune synchronisation » | le bénéfice, ou rien |

## Ancre sensible aux espaces

Dans les gabarits Astro, une ancre suivie de texte ou de ponctuation a son
contenu serré contre ses balises : tout espace à l'intérieur d'un `<a>` devient
cliquable (bug passé deux fois par-dessus bord — #68). Un espace qui sépare deux
textes contigus se place **hors** de l'ancre. L'ouverture peut s'étaler sur
plusieurs lignes ; ce qui compte, c'est le blanc interne contigu au texte.

Le garde-fou `npm run check:html` (branché dans la CI de déploiement) applique
cette règle au HTML buildé, avec les espaces manquants autour des éléments en
ligne (`scripts/check-html-espaces.mjs`).
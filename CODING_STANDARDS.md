# Standards de codage

Jugements de revue : ce que ni un test ni un lint ne décide. Les vérifications
mécaniques vivent dans les scripts (`npm test`, `npm run test:dom`,
`npm run validate`, `npm run check:html`) et dans la CI
(`.github/workflows/deploy.yml`).

## Rédaction des textes visibles

Tout texte publié — phrase de page, pied de page, bouton, méta description — est
écrit pour la personne qui lit, avec la voix du club : factuelle, directe, utile.
Avant de publier une rédaction, la relire contre la liste de tics ci-dessous
(relevés dans le dépôt, purgés le 2027-01-01 — carte #68, ticket #69) et corriger
chaque occurrence.

### Principes

1. **Décrire le geste du lecteur, pas la plomberie du site.** Il voit le lien, la
   vidéo, le widget : il n'a pas besoin qu'on lui dise ce qu'ils sont.
2. **Les chiffres vivent dans les données.** Tout compte visible est lu depuis
   `data/*.json` au build ; une chaîne visible ne porte jamais un nombre qui
   dépend du contenu — il dérive (cf. « 157 mouvements » affiché alors que le
   référentiel en comptait 269).
3. **Une méta description, une idée.** Phrases courtes ; pas d'énumération à trois
   éléments après les deux-points.
4. **Dire le bénéfice, pas le mécanisme.** « Vos notes restent dans ce navigateur »
   suffit ; « aucun compte, aucune synchronisation » redit la même chose en
   négations.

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

### Ancre sensible aux espaces

Dans les gabarits Astro, une ancre suivie de texte ou de ponctuation a son
contenu serré contre ses balises : tout espace à l'intérieur d'un `<a>` devient
cliquable (bug passé deux fois par-dessus bord — carte #68). Un espace qui
sépare deux textes contigus se place **hors** de l'ancre. L'ouverture peut
s'étaler sur plusieurs lignes (attributs) ; l'interdit porte sur le blanc
interne contigu au texte.

`npm run check:html` — branché dans la CI de déploiement — détecte dans le HTML
buildé les espaces manquants autour des éléments en ligne et les blancs
parasites en début/fin d'ancre contigus à un texte
(`scripts/check-html-espaces.mjs`, tests dans `tests/check-html-espaces.test.mjs`).
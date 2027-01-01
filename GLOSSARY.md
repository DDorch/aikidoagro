# Glossaire

Termes du domaine de l'aïkido utilisés dans le référentiel de techniques, les scripts
et les pages du site, en lien direct avec les noms de techniques. Pas de détails
d'implémentation ici. Le vocabulaire grand public (rôles, théorie atemi, saisies
génériques, Praxis…) vit dans le glossaire public du site — spécification :
`docs/glossaire/specification-page-glossaire.md`.

## Attaques

**Shomen-uchi** (正面打ち) : coupe descendante portée au tranchant de la main vers le
haut du crâne de l'adversaire. Dans ce référentiel, uke frappe de son côté gauche
devant et tori se tient côté droit ; uke arme le bras droit à la verticale puis
effectue un pas du pied droit pendant la coupe.

**Coupe** : le geste de frappe shomen-uchi lui-même, mouvement vertical : le haut
du bras baisse d'abord, puis le coude se déploie progressivement jusqu'à quasi
extension (au plus 15°), la main arrivant sur le haut du crâne de tori.

**Tranchant** : le bord ulnaire de la main (côté auriculaire) — aussi appelé *tegatana*
(手刀, « sabre-main »). Pour une coupe shomen, il reste orienté vers le bas pendant
toute la descente.

**Omote** : côté externe de la main. « Paume restant côté omote » pour une coupe
droitière signifie que la paume regarde vers l'intérieur, vers le centre du crâne
de tori, le tranchant vers le bas.

**Centre du tranchant** : milieu du bord ulnaire de la main, entre le poignet et la
phalange distale de l'auriculaire, du côté ulnaire. C'est le point de la main que
porte une coupe shomen : dans le référentiel, c'est lui qui doit atteindre le haut
du front de tori (identifiant moteur : `tranchant_center`).

**Haut du front** : partie supérieure du front, à la surface des cheveux — la sphère
crânienne épaissie de la chevelure, car l'œil voit les cheveux et une coupe qui poserait
sur la sphère nue poserait dedans. Dans ce référentiel, la cible du centre du tranchant de
uke pour la coupe shomen ; les textes anciens disaient « haut du crâne », le catalogue de
kamae dit forehead — les deux désignent ici le même point, épaissi des cheveux (identifiant
moteur : `forehead_top`). Le contrôle de non-pénétration prend donc les cheveux en compte.

## Atemi : les coups

**Yokomen uchi** (横面打ち) : frappe de biais sur la tempe avec le tranchant de la
main, toute l'allonge du bras déployée (la tempe gauche frappée avec le bras droit et
réciproquement). La main monte d'abord sur l'axe médian du corps — ce qui protège le
visage d'une contre-attaque et cache l'intention (yokomen ou shomen ?) — puis prend
une trajectoire de biais dès le début de la descente.

**Chudan tsuki** (中段突き) : coup de poing direct à l'abdomen, avec l'idée de le
traverser (on ne retire pas immédiatement le poing) ; accompagnement de tout le corps
vers l'avant. Équivalent : *mune-tsuki* (« prise à la poitrine »).

**Jodan tsuki** (上段突き) : coup de poing dirigé vers la trachée (et non le menton,
comme un uppercut) ; porté selon un demi-cercle, le bras arrive en extension à l'impact.

## Dori : les saisies

**Katate dori** (片手取り) : saisie d'un poignet avec une main. Soit vis-à-vis
(*gyaku hanmi* : poignet gauche saisi de la main droite et réciproquement), soit
croisée (*ai hanmi* : poignet droit saisi de la main droite et réciproquement — au
départ, on place de préférence le dos des poignets l'un contre l'autre ; issu de la
garde au sabre).

**Ryote dori** (両手取り) : saisie des deux poignets.

**Katate ryote dori** (片手両手取り), ou **morote dori** (諸手取り) : saisie d'un
poignet avec les deux mains ; la saisie simple est renforcée par l'arrivée de la
deuxième main et l'avancée de la jambe correspondante — uke se trouve ainsi à
l'extérieur de tori et dispose d'une saisie très forte.

**Kata dori** (肩取り) : saisie de l'épaule du keikogi d'une seule main ; la saisie
doit être ferme, dans l'idée de pousser tori (le déstabiliser) ou de le tirer pour
lui porter un coup.

**Ryo kata dori** (両肩取り) : saisie du keikogi au niveau des deux épaules, de face.

**Muna dori** (胸取り) : saisie de la doublure du keikogi à la poitrine, à une main
ou à deux ; équivalent : *eri dori* (« saisie du col »).

**Ushiro waza** (後ろ技) : attaques portant par l'arrière — saisie des deux poignets
en passant derrière tori (*ushiro katate dori*), des coudes (*ushiro ryo hiji dori*),
des deux épaules (*ushiro ryo kata dori*), du col (*ushiro eridori*), ou étranglement
une main sur le revers du keikogi autour du cou (*ushiro katate dori kubi shime*).

**Kata dori men uchi** (肩取り面打ち) : uke saisie d'une main l'épaule du keikogi de
tori et tente de frapper le sommet de sa tête de l'autre ; selon les enseignants, le
coup est soit une vraie attaque, soit la parade à une feinte de tori.

## Principes et familles de techniques

**Les cinq principes fondamentaux** (五教) — les cinq techniques didactiques qui
sous-tendent nombre de techniques, déclinées selon la posture et l'attaque :

**Ikkyo** (一教) : « premier principe » — contrôle du bras : une main sur le coude,
l'autre près du poignet, effet de levier pour amener uke au sol (aussi appelé *ude
osae*, « maintien du bras ») ; pression sur le nerf ulnaire au poignet.

**Nikyo** (二教) : « deuxième principe » — clu de poignet rotative de pronation (*kote
mawashi*, « tour d'avant-bras ») qui tord le bras et exerce une pression douloureuse
sur les nerfs ; il existe une version en adduction (*ura*, « verrou Z »).

**Sankyo** (三教) : « troisième principe » — clé de poignet rotative (*kote hineri*,
« torsion d'avant-bras ») dirigeant une tension spirale ascendante dans tout le bras,
jusqu'à l'épaule.

**Yonkyo** (四教) : « quatrième principe » — contrôle d'épaule analogue à l'ikkyo mais
les deux mains saisissent l'avant-bras (*kote osae*, « maintien d'avant-bras ») ;
les paumes appliquent la pression sur le nerf radial contre le périoste de l'avant-bras.

**Gokyo** (五教) : « cinquième principe » — visuellement proche de l'ikkyo mais avec
inversion de la saisie du poignet, rotation médiale du bras et de l'épaule, et pression
descendante sur le coude (aussi appelé *ude nobashi*, « extension du bras ») ; courant
dans les désarmements.

**Kokyu hoo** (呼吸法) : « méthode respiratoire » — coordination du souffle et du
mouvement ; selon la tradition, le souffle (*kokyu*) accorde l'effort de tori à la
direction et à l'intensité de la saisie d'uke. Dont dérive la famille des **kokyu
nage**, lancers dits « du souffle ».

## Postures et déplacements

**Hanmi** : position d'ouverture du corps, un côté devant (droit ou gauche).

**Ai hanmi** : position de face où tori et uke ont le même côté devant (pied droit
contre pied droit) — position de la saisie croisée (*ai hanmi katate dori*).

**Gyaku hanmi** : position de face où tori et uke ont des côtés opposés devant —
position de la saisie vis-à-vis (*gyaku hanmi katate dori*).

**Irimi** (入り) : « entrée » — déplacement qui entre dans l'attaque en s'y fondissant,
par un pas en avant ou sur le côté, plutôt que par la confrontation ; base de l'*irimi
nage* (lancer par l'entrée) et du *sokumen irimi nage*.

**Suwari waza** (座技, aussi *zagi*) : techniques exécutées à genoux (position *seiza*), tori et uke
en vis-à-vis agenouillés.

**Tachi waza** (立ち技) : techniques exécutées debout, par opposition au suwari waza.

**Hanmi handachi waza** : techniques débutant depuis la posture *hanmi handachi* —
position d'ouverture un côté devant, l'une des six situations du référentiel.

## Mouvement

Un mouvement est une combinaison situation × attaque × technique (ADR 0001), une pratique
libre (`jywaza`) ou un exercice ; il porte les vidéos, les progressions et les sources.

Chaque mouvement est identifié par ses dimensions : l'identifiant est la concaténation des
identifiants de la situation, de l'attaque et de la technique
(`tachi-waza-ushiro-ryo-kata-dori-ikkyo`). Le libellé humain se construit depuis les noms des
trois entités ; le titre hérité du site SPIP (`legacyTitle`) n'est jamais un libellé.

## Vidéos

**Consigne de repérage** : note attachée à une vidéo du référentiel ; elle indique
quelle forme ou quelle technique la vidéo montre et où la situer dans la vidéo
(début de la vidéo, deuxième forme, première d'une série…), pour guider le
praticien qui révise par la vidéo. Portée par la vidéo et non par le mouvement :
un mouvement peut porter plusieurs vidéos, chacune avec sa propre consigne.

**Ordre et rétrogradation des vidéos** : dans un mouvement, les vidéos dédiées
précèdent les vidéos générales, chacune dans l'ordre du référentiel ; la
première vidéo dédiée est la **vidéo de référence** — celle qui est présentée
en premier sur la page du mouvement et badgeée en révision. Une vidéo dont le
propriétaire a désactivé l'intégration tierce (oEmbed 401) est **rétrogradée** :
elle passe en fin de liste dès que le mouvement propose plusieurs vidéos, les
vidéos valides restant présentées en premier. Les vidéos privées ou supprimées
(403) ou absentes (404) sont retirées du référentiel (décision #11,
2027-01-01). Audit et rétrogradation : `scripts/verifier-videos.mjs` ;
traitement des vidéos indisponibles : ticket #11.

**Vidéo variante** : vidéo que le mouvement déclare explicitement comme variante
de sa vidéo de référence ; elle est présentée après celle-ci et badgeée
« Variante » sur la page du mouvement et en révision. Un mouvement peut porter
plusieurs vidéos variantes, mais une vidéo de référence (première vidéo dédiée)
ne peut jamais être déclarée variante. À ne pas confondre avec les **variantes
de forme** (omote/ura) nommées dans la source.

## Révision

**Révision ciblée** : session de révision restreinte à une sélection de mouvements,
portée par les paramètres d'URL de `/reviser/` ; **cinq dimensions** de filtrage —
**Progression**, **technique**, **attaque**, **situation de travail**, **source**.
La dimension source a une sémantique **vidéo stricte** : un mouvement n'est retenu
que s'il porte au moins une vidéo de la source (les références qui le citent ne
jouent aucun rôle). Par opposition à la **révision quotidienne** : seules les cartes
dont l'échéance est arrivée, triées par échéance. Spécification :
`docs/reviser/specification-revision-ciblee.md`.

**Filtre mémorisé** : dernière sélection de révision construite sur `/reviser/`,
mémorisée dans le navigateur du praticien et restaurée à la visite suivante sans
paramètre d'URL. « Tout le référentiel » n'est pas mémorisable : il signifie
« aucun filtre » et efface la mémoire ; tout retour explicite au quotidien
l'efface aussi. Il ne fait pas partie de la **base de révision** : ni son reset,
ni son export/import ne le touchent.

**Base de révision** : mémoire de révision détenue localement par le praticien — sans compte, sans synchronisation. Elle compose l'état de
chaque carte révisée et ses compteurs de révision ; les signalements forment un canal distinct et n'en font pas partie. Le **reset**
de la base efface l'ensemble de la mémoire : toutes les cartes redeviennent nouvelles.

## Sources

Vocabulaire et définitions : synthèse d'articles Wikipédia (licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr)),
consultés le 2026-12-28 :

- [Aikido techniques](https://en.wikipedia.org/wiki/Aikido_techniques) (anglaise) —
  cinq principes, attaques (uchi, tsuki) et saisies ;
- [Techniques d'aïkido](https://fr.wikipedia.org/wiki/Techniques_d%27a%C3%AFkido)
  (française) — saisies (dori, ushiro waza), cinq principes, postures ;
- [Atemi](https://fr.wikipedia.org/wiki/Atemi) (française) — yokomen uchi, tsuki
  (chudan, jodan).

Les définitions du présent glossaire sont reformulées ; les entrées proprement
référentielles (shomen uchi, coupe, tranchant, omote, haut du bras, coude) viennent
du travail de description des vidéos du club.
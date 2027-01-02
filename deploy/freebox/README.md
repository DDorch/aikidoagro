# Daemon freebox — publication du site free.fr

Carte [#82](https://github.com/DDorch/aikidoagro/issues/82), ticket
[#86](https://github.com/DDorch/aikidoagro/issues/86). Ce dossier contient le
daemon qui publie le site Astro sur free.fr (`ftpperso.free.fr`, FTPS) depuis
la VM freebox du mainteneur (IP française — l'offre free est réservée à la
France métropolitaine, d'où le daemon sur place plutôt qu'une GitHub Action).

## Fonctionnement

Boucle toutes les 5 minutes (réglable) :

1. `git fetch` du dépôt public, comparaison de la SHA de `main` ;
2. si la SHA a changé : `npm ci` (cache), construction avec
   `SITE_URL=https://aikidoagro.pages-perso.free.fr` et `SITE_BASE=/` ;
3. garde-fous rejoués : `npm test`, `npm run test:dom`, `npm run validate`,
   `npm run check:html` — un échec bloque la publication, réessai au cycle
   suivant ;
4. publication par mirror FTPS propre : `lftp mirror --reverse --delete`
   (FTPS explicite, certificat vérifié, mode passif — faits du check
   [#85](https://github.com/DDorch/aikidoagro/issues/85)).

Le fichier d'information Free (`000-LISEZ-MOI…`, non modifiable côté serveur)
est exclu du mirror.

> **Avertissement — premier cycle** : le premier passage remplace **tout** le
> webroot free.fr (l'ancien site SPIP est effacé par `--delete`). C'est la
> bascule voulue, mais gardez le relevé d'arborescence fait avant
> (`arborescence-racine-20270102-095934.txt`, sur la VM) comme filet.

## Mise sur la VM

Prérequis : Docker installé (la VM est en ARM64 — l'image `node:22-alpine`
est multi-arche), connexion Internet.

```bash
# 1. Récupérer le dépôt (le clone du site, lui, est fait par le daemon).
git clone https://github.com/DDorch/aikidoagro.git
cd aikidoagro/deploy/freebox

# 2. Poser les identifiants (hors dépôt, hors git, permissions 600).
#    Identifiant = adresse e-mail SANS @free.fr.
cp /home/freebox/aikidoagro-verif/.env .env   # ou : cp .env.example .env + remplir
chmod 600 .env

# 3. Lancer.
docker compose up -d --build
```

## Exploitation

```bash
docker logs -f aikidoagro-daemon-freebox   # suivi (polls, constructions, publications)
docker compose down                        # arrêter
docker compose pull && docker compose up -d --build   # mettre à jour le daemon
```

Les volumes `repo` (clone du site) et `npm-cache` survivent aux
redémarrages. Pour repartir de zéro : `docker compose down -v`.

## Vérification après bascule

- `https://aikidoagro.pages-perso.free.fr/` : le nouveau site (HTTPS natif) ;
- `http://aikidoagro.free.fr/` : renvoi 301 vers le site précédent en HTTPS
  (`.htaccess` du build — à confirmer honoré par l'hôte, faits du ticket #85) ;
- le RETR est autorisé depuis la VM (check #85) : une re-vérification par
  téléchargement du site déployé est possible.
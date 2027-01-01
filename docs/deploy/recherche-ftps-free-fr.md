# Free.fr FTPS : enquête pour le déploiement automatisé

Ticket : [#83](https://github.com/DDorch/aikidoagro/issues/83) (carte [#82](https://github.com/DDorch/aikidoagro/issues/82) ; aval : [#86](https://github.com/DDorch/aikidoagro/issues/86) implémentation, [#85](https://github.com/DDorch/aikidoagro/issues/85) secrets).
Date de l'enquête : 2027-01-01, sondes réalisées depuis le conteneur de travail (egress IPv4 publique).

Emplacement choisi : nouveau dossier `docs/deploy/` — le dépôt range ses notes par thème sous `docs/` (`docs/migration/`, `docs/agents/`, …) et aucune note de déploiement n'y existait encore.

Objectif : définir le protocole exact et les commandes pour qu'une GitHub Action pousse le site Astro construit vers le compte free.fr (`ftpperso.free.fr`), en remplacement intégral du webroot (mirror propre), puis trancher ce qui exige les vrais identifiants.

## Méthode

1. Sondes réseau **sans identifiants** contre `ftpperso.free.fr` (curl, socket brut Python, openssl) — relever les faits exacts : bannières, codes, capacités `FEAT`, certificat TLS.
2. Documentation **primaire officielle** : articles d'assistance Free (`assistance.free.fr`).
3. Documentation **tierce** : éditeur d'outils (TOWeb/lauyan, mise à jour décembre 2026), site communautaire d'entraide (LPPCF), retours d'expérience GitHub Actions (discussions/issues publiques), image runner Ubuntu officielle.

Chaque affirmation ci-dessous est étiquetée **[sonde]** (vérifiée par sonde/réponse primaire pendant l'enquête), **[officiel]** (documentation free.fr) ou **[tierce]** (documentation d'un tiers, à confirmer).

## 1. Faits vérifiés par sonde (sans identifiants)

### 1.1 Hôte et ports

- **[sonde]** `ftpperso.free.fr` résout en IPv4 uniquement : `212.27.63.3` (pas d'enregistrement AAAA).
- **[sonde]** Port 21 ouvert. Bannière exacte :
  `220 Serveur de mise a jour des pages perso de free.fr version[1.0/FTPS]`
- **[sonde]** Port 990 (FTPS implicite) : **connection refused**. Seul le FTPS **explicite** (AUTH TLS sur le port 21) est disponible.
- **[sonde]** `SYST` répond `215 UNIX Type: L8` ; `NOOP` répond `200 NOOP command successful`.

### 1.2 Capacités FTP (FEAT, relevé brut avant authentification)

`211-Features:` puis, en une colonne :

```
AUTH TLS
CCC
CLNT
CSID
EPRT
EPSV
HOST
LANG en-US.UTF-8*;en-US;fr-FR.UTF-8;fr-FR
MDTM
PBSZ
PROT
RANG STREAM
REST STREAM
SIZE
SSCN
UTF8
211 End
```

Lecture pour le déploiement :

- `AUTH TLS`, `PBSZ`, `PROT` : chiffrement du contrôle **et** des données possible.
- `UTF8` : noms de fichiers accentués supportés (sans objet ici : le site Astro émet des noms ASCII).
- `SIZE`, `MDTM` : comparaison fichier local/distante possible sans télécharger (utile à `mirror`).
- `REST STREAM` : reprise possible.
- `EPSV`/`EPRT` : mode passif **étendu** annoncé (`PASV`/`PORT` classiques ne sont pas listés au `FEAT`, mais sont presque toujours présents ; lftp préfère `EPSV` par défaut). La doc officielle recommande le mode passif (cf. § 2).
- **Pas de `MLSD`/`MLST`** : le client devra s'appuyer sur `LIST`/`NLST` pour énumérer (lftp le fait automatiquement).

### 1.3 Négociation TLS (sonde openssl + socket Python)

- `AUTH TLS` → `234 AUTH TLS successful` ; handshake réussi en **TLSv1.3, TLS_AES_256_GCM_SHA384**.
- Certificat présenté : `CN=ftpperso.free.fr`, émetteur `C=US, O=Let's Encrypt, CN=YE1`, validité **2026-12-09 → 2027-03-09**, clé EC secp384r1, SAN `DNS:ftpperso.free.fr`. Chaîne : YE1 → « Root YE » (ISRG) → ISRG Root X2 → ISRG Root X1. Certificat **valide et à jour** (Let's Encrypt).
- `PBSZ 0` → `200 PBSZ 0 successful` ; `PROT P` → `200 Protection set to Private` : le canal de données peut être chiffré.
- Avec `curl --ssl-reqd`, le serveur a aussi accepté `AUTH SSL` (`234 AUTH SSL successful`) : les deux variantes explicites passent ; la variante standard `AUTH TLS` suffit.
- Après `AUTH TLS`, toute commande en clair est rejetée : `421 TLS handshake failed` puis reset de la connexion. Le chiffrement est **imposé** une fois la négociation entamée.
- `QUIT` → `221 Goodbye.`

### 1.4 Authentification (sans identifiants)

- **[sonde]** `USER anonymous` → `530 Login incorrect.` (en clair comme après TLS). L'anonyme est refusé : un compte free.fr est requis. Le message exact est `530 Login incorrect.` — il ne dit pas si le compte doit être saisi avec ou sans le suffixe `@free.fr` (la doc officielle tranche : cf. § 2).

### 1.5 Interface web « simple de mise à jour »

- **[sonde]** `http://ftpperso.free.fr/` → `301` vers `https://ftpperso.free.fr/` (Apache).
- **[sonde]** `https://ftpperso.free.fr/` → `200`, page « Free Pages Personnelles: web ftp » : formulaire Login + Mot de passe, et la mention explicite « **Cette interface ne permet pas le téléchargement (download)** ». Cookies requis.

### 1.6 Les deux hôtes web de l'ancien site

- **[sonde]** `http://aikidoagro.free.fr/` → `200 OK`, `Server: Apache`, `X-Powered-By: PHP/5.6.40`, `Composed-By: SPIP 3.0.22 …` (site SPIP d'origine).
- **[sonde]** `https://aikidoagro.free.fr/` → **connection refused sur le port 443** (IPv6 comme IPv4) : cet hôte ne sert pas le HTTPS.
- **[sonde]** `https://aikidoagro.pages-perso.free.fr/` → `200 OK` (mêmes en-têtes SPIP).
- **[sonde]** `http://aikidoagro.pages-perso.free.fr/` → **`301 Moved Permanently` vers `https://aikidoagro.pages-perso.free.fr/`**, servi par Apache. **La redirection HTTP→HTTPS est déjà faite par l'infrastructure Free**, sans `.htaccess` (la redirection survit quel que soit le contenu déposé).
- **[sonde]** Certificat de l'hôte pages-perso : wildcard Let's Encrypt `*.pages-perso.free.fr` (+ `pages-perso.free.fr`), `CN=pages-perso.free.fr`, émetteur `Let's Encrypt YE1`, validité **2026-11-21 → 2027-02-19**. Le HTTPS de `aikidoagro.pages-perso.free.fr` est donc **automatique et géré par Free** ; le nouveau site y hébergé en bénéficiera sans rien faire.

## 2. D'après la documentation officielle Free (assistance.free.fr)

Articles consultés le 2027-01-01 :

- [Pages Perso : comment utiliser le FTP ? (article 631)](https://assistance.free.fr/articles/631)
- [Pages Perso : qu'est-ce que c'est ? (article 619)](https://assistance.free.fr/articles/619)
- [Pages Perso : comment les gérer ? (article 621)](https://assistance.free.fr/articles/621)
- [Pages Perso : réglementation et sécurité (article 624)](https://assistance.free.fr/articles/624)

Faits **[officiel]** :

- **Connexion FTP** : hôte `ftpperso.free.fr`, **port 21**, nom d'utilisateur = **l'adresse e-mail du compte sans le suffixe `@free.fr`**, mot de passe associé.
- Hôtes alternatifs : `login.free.fr` ou `login.online.fr` (où `login` est l'identifiant) ; `login.free.fr` « uniquement si le fournisseur d'accès … est Free ». Pour un runner GitHub, **rester sur `ftpperso.free.fr`**.
- **« le téléchargement depuis les serveurs FTP de Free n'est pas autorisé »** : le service est en dépôt (upload). Un mirror local→distant avec `--delete` n'a pas besoin de télécharger (il énumère via `LIST` et compare via `SIZE`/`MDTM`, tous deux présents au `FEAT` **[sonde]**).
- **« veillez à … utiliser le mode passif du client FTP »** : mode passif recommandé.
- **« L'offre étant réservée à la France métropolitaine, aucune connexion ne fonctionnera depuis un autre pays/une autre région »** (comptes ADSL/FreeTelecom exclus). C'est la contrainte la plus sérieuse pour GitHub Actions (cf. § 4.3 et § 5).
- **« Une session FTP ne peut excéder 2 heures »** ; **« La taille maximale par FTP est de 1 Go »**.
- **Quota** : « 10Go de stockage pour héberger un site web personnel » (article 619).
- **« Toute gestion des droits est désactivée chez Free. Tous les fichiers présents possèdent les droits suffisants »** : pas de `chmod`/`CHMOD` à prévoir (et de toute façon inutile).
- Accès FTP « par navigateur ou éditeur HTML » vivement déconseillé (non fiable en hébergement mutualisé) : écarter les actions tierces de type upload-browser, passer par lftp/curl.
- L'article 624 (officiel) recommande de protéger les répertoires sensibles par « un fichier de restriction d'accès de type **`.htaccess`** » : les `.htaccess` sont donc bien **utilisés** par les serveurs pages-perso.

## 3. D'après la documentation tierce

- **[tierce]** [TOWeb — Publier chez Free](https://www.lauyan.com/documentation/publier-votre-site/publier-chez-free/) (éditeur d'outils français, page mise à jour le 16 décembre 2026) :
  - connexion FTP, port 21, hôte `ftpperso.free.fr`, identifiant sans `@free.fr` — identique à la doc officielle ;
  - **« Laissez le Chemin distant vide : chez Free, le site se publie à la racine de votre compte »** → le **webroot est la racine du compte FTP** ; l'URL du site est `identifiant.pages-perso.free.fr` ;
  - limites relevées par l'outil : **1 Go par fichier et 10 Go d'espace** (conforme à [officiel]) ;
  - **« Free n'accepte la connexion FTP à vos Pages Perso que depuis la France métropolitaine »** (conforme à [officiel]) ;
  - **« Free refuse la plupart des réglages »** du `.htaccess` « et un seul réglage refusé met tout le site en erreur » ; TOWeb n'y écrit que la version de PHP et des lignes utilisateur ; le « passage automatique à la connexion sécurisée (https) » **ne fonctionne pas via `.htaccess` chez Free** — ce qui est sans impact ici puisque la redirection HTTP→HTTPS est déjà native **[sonde]** (§ 1.6).
- **[tierce]** [LPPCF — Le `.htaccess` des pages perso](https://les-pages-perso-chez.pages-perso.free.fr/le-htaccess-des-pages-perso.io) (site d'entraide non officiel, dernière modification 2015) : liste des directives permises — `Options ±` (Indexes, MultiViews, ExecCGI, Includes, FollowSymLinks…), directives `mod_autoindex`, `AddType`, `AddEncoding`, `AddHandler`, `AddCharset`, `AddLanguage`, `LanguagePriority`, `DefaultLanguage`, `AddDefaultCharset`, `Order`/`Deny`/`Satisfy`, un seul couple `<Files>`, `<IfModule>`, `<IfDefine Free>`, `ErrorDocument`, `RedirectMatch` (mod_alias). **`mod_rewrite` n'y figure pas** et l'article précise « les autres fonctions habituelles du `.htaccess` ne sont pas autorisées chez Free ». Source vieille (2015) et non officielle : à traiter comme indicatif, mais cohérente avec TOWeb (2026).
  - Même site : PHP 5.6 disponible sur la majorité des serveurs pages-perso (migrations PHP 5.6/8 annoncées), et `DirectoryIndex` par défaut désactivé à la demande de la CNIL (d'où le `Options -Indexes` recommandé dans un `.htaccess` minimal).
- **[tierce]** [curl/curl discussion #22103](https://github.com/curl/curl/discussions/22103) (2026) : avec FTPS, le mode actif (`-P -`) échoue quand la connexion de données entrante est filtrée ; le **mode passif** exige que le client puisse se connecter en sortie vers la plage de ports de données du serveur. Enseignement : ne jamais forcer le mode actif ; le passif est le bon choix ici (serveur en mode passif + runner en egress libre).
- **[tierce]** [ObjectVision/GeoDMS issue #1278](https://github.com/ObjectVision/GeoDMS/issues/1278) (2026) : déploiement FTPS nocturne depuis des runners GitHub vers un hébergeur tiers — le port 21 répond depuis les runners, mais **certaines adresses Azure partagées des runners sont régulièrement sur des listes de blocage côté hébergeur** (un autre client a abusé de l'adresse avant). Mitigation actée par l'hébergeur concerné : **relancer depuis un runner neuf (nouveau job)** ; un runner garde son adresse pendant tout le job. Enseignement pour nous : prévoir une politique de reprise (nouveau job / nouvelle IP) en cas de `ETIMEDOUT` sur le 21, et noter que le blocage éventuel viendrait du côté Free, pas de GitHub.
- **[tierce]** [Image runner Ubuntu 24.04 officielle (actions/runner-images)](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2404-Readme.md) (relevé du 2027-01-01) : `curl 8.5.0` préinstallé (build OpenSSL, donc FTPS disponible), client `ftp` (netkit) préinstallé, `Git-ftp 1.6.0` préinstallé ; **`lftp` n'est PAS préinstallé** (0 occurrence dans le readme) → à installer par `sudo apt-get install -y lftp` dans le workflow (les runners ubuntu ont sudo sans mot de passe).

## 4. Conclusions

### 4.1 Protocole exact à utiliser dans l'action

**FTPS explicite (AUTH TLS) sur `ftpperso.free.fr:21`, mode passif, `PROT P` pour le canal de données, upload uniquement** (le serveur refuse le téléchargement [officiel] et ne propose pas de 990 [sonde]). Authentification par identifiant/mot de passe du compte free.fr (identifiant sans `@free.fr` [officiel]), via secrets GitHub (`FTP_USER`, `FTP_PASSWORD` — ticket [#85](https://github.com/DDorch/aikidoagro/issues/85)). Pas de SSH chez free : FTPS est le seul canal d'administration de fichiers documenté.

### 4.2 Commandes types (à reprendre dans le ticket #86)

Outil recommandé : **lftp** (récursif, `mirror --delete` natif, reprise, mode passif et TLS paramétrables). Installation sur runner : `sudo apt-get install -y lftp`.

```sh
# Mirror propre : pousse ./dist vers la racine du compte et SUPPRIME
# les fichiers distants absents du build (remplacement intégral).
sudo apt-get update && sudo apt-get install -y lftp
lftp -u "${FTP_USER},${FTP_PASSWORD}" \
  -e "
    set ftp:ssl-force true;          # impose AUTH TLS
    set ftp:ssl-protect-data true;   # PROT P : données chiffrées
    set ftp:passive-mode true;       # passif (recommandé par free)
    set ssl:verify-certificate true; # cert LE valide [sonde] ; voir § 5 si échec
    set net:timeout 30;
    set net:reconnect-interval-base 5;
    mirror --reverse --delete --verbose ./dist / ;
    bye
  " ftpperso.free.fr
```

- `mirror --reverse` : local → distant ; `--delete` : supprime côté distant ce qui n'existe pas localement (mirror propre).
- **Prudence au premier déploiement** : `--delete` effacera le SPIP existant et tout fichier racine inattendu. Faire d'abord une session d'inspection (cf. § 5) et, le cas échéant, un premier `mirror --reverse` **sans** `--delete`, puis activer `--delete`.
- La comparaison local/distante s'appuie sur `SIZE`/`MDTM` (au `FEAT` [sonde]) : aucun téléchargement n'est nécessaire, conforme à l'interdiction de download [officiel].

Repli sans lftp (curl seul, en boucle — moins adapté, pas de suppression native) :

```sh
# Upload d'un fichier à la volée ; à boucler sur `find ./dist -type f`
# pour un site entier ; la suppression des obsolètes n'existe pas en curl pur.
curl --ssl-reqd --fail -T "./dist/$f" \
  -u "${FTP_USER}:${FTP_PASSWORD}" \
  "ftpperso.free.fr/dist-relative/${f}"
```

### 4.3 Faisabilité côté GitHub Actions

- **Egress** : aucune restriction officielle publiée par GitHub n'interdit le port 21 en sortie des runners hébergés ; les retours de terrain (GeoDMS #1278) montrent le 21 joignable depuis des runners, avec toutefois des adresses Azure partagées parfois bloquées **par l'hébergeur distant** → prévoir reprise sur nouveau job.
- **Le vrai point d'incertitude** est côté free : restriction « France métropolitaine uniquement » [officiel]. Si elle est appliquée techniquement (géofiltrage à la connexion), des runners hébergés hors de France pourraient être refusés. À valider par un premier workflow réel avec les identifiants (tickets #85/#86). Repli possible : runner auto-hébergé en France, ou publication GitHub Pages seule (l'architecture dev/main du ticket #86 garde cette porte de sortie).
- Outils présents sur runner : curl (FTPS), git-ftp ; lftp à installer (cf. § 3). Pas d'action tierce nécessaire.
- Limites free sans impact : session ≤ 2 h et 1 Go/fichier [officiel] — un site statique Astro pèse quelques Mo (plus gros média du dépôt : ~6,4 Mo), le mirror tiendra largement dans une session.

### 4.4 `.htaccess` et HTTPS

- La redirection HTTP→HTTPS de l'hôte `*.pages-perso.free.fr` est **native** [sonde § 1.6] et le certificat wildcard est **géré par Free** [sonde § 1.6] : le nouveau site n'a **pas** besoin d'un `.htaccess` pour le HTTPS.
- Les `.htaccess` personnalisés sont partiellement honorés [officiel art. 624 + tierce TOWeb/LPPCF] : directives limitées (Options, AddType/Charset, restrictions d'accès, ErrorDocument, RedirectMatch…) ; `mod_rewrite` probablement refusé [tierce]. Si un `.htaccess` minimal est déposé (ex. `Options -Indexes`, charset), le garder court : un réglage refusé peut mettre le site en erreur 500 [tierce TOWeb]. À confirmer sur site réel pendant la bascule (#86).

## 5. Inconnues exigeant les vrais identifiants (tickets #85 puis #86)

1. **Login effective** : confirmer que l'identifiant est l'adresse sans `@free.fr` [officiel] et que le couple login/mot de passe passe (`230` après `USER`/`PASS`). Le `530 Login incorrect.` de l'anonyme [sonde] ne prouve rien d'autre.
2. **Racine FTP = webroot** : confirmer par `PWD`/`LIST` après login que la racine du compte sert bien le site à `https://aikidoagro.pages-perso.free.fr/` (affirmation [tierce TOWeb], non vérifiable sans compte). Noter aussi l'arborescence réelle (d'éventuels fichiers spéciaux à la racine que `mirror --delete` effacerait).
3. **Portées des ports de données en passif** : observer la réponse `PASV`/`EPSV` après login (plage de ports) — nécessaire pour comprendre un éventuel échec de canal de données derrière le free.fr.
4. **Download techniquement bloqué ?** L'interdiction est documentée [officiel] et l'interface web le confirme [sonde] ; vérifier si un `RETR` échoue réellement (impact : seule la vérification par re-téléchargement serait impossible, pas le déploiement).
5. **Comportement depuis un runner GitHub hébergé** : la restriction « France métropolitaine » [officiel + tierce] est-elle appliquée techniquement ? Test réel requis (premier workflow #86 avec secrets). En cas de blocage : runner auto-hébergé en France ou repli GitHub Pages.
6. **Vérification du certificat TLS depuis les runners** : le bundle CA des images Ubuntu 24.04 fait-il la chaîne Let's Encrypt observée [sonde § 1.3] ? Si `verify-certificate` échoue, options : mettre à jour `ca-certificates`, ou (dernier recours, à éviter) `set ssl:verify-certificate false`.
7. **Tolérance aux connexions répétées** : le serveur tolerate-t-il un grand nombre de connexions séquentielles (rate limiting type GeoDMS) ? Un mirror en une seule session l'évite largement ; à surveiller en cas de déploiements fréquents.

## Sources

Sondes (réalisées le 2027-01-01, sans identifiants) : `curl` 8.14.1, OpenSSL 3.5.7, sockets Python — cibles `ftpperso.free.fr:21`, `ftpperso.free.fr:990`, `aikidoagro.free.fr`, `aikidoagro.pages-perso.free.fr`, `ftpperso.free.fr` (HTTPS).

Documentation officielle Free :
- <https://assistance.free.fr/articles/631> — Pages Perso : comment utiliser le FTP ?
- <https://assistance.free.fr/articles/619> — Pages Perso : qu'est-ce que c'est ?
- <https://assistance.free.fr/articles/621> — Pages Perso : comment les gérer ?
- <https://assistance.free.fr/articles/624> — Pages Perso : réglementation et sécurité

Documentation tierce :
- <https://www.lauyan.com/documentation/publier-votre-site/publier-chez-free/> — TOWeb, « Publier chez Free » (déc. 2026)
- <https://les-pages-perso-chez.pages-perso.free.fr/le-htaccess-des-pages-perso.io> — LPPCF, « Le .htaccess des pages perso » (2015, non officiel)
- <https://github.com/curl/curl/discussions/22103> — curl, FTPS depuis un runner, modes actif/passif
- <https://github.com/ObjectVision/GeoDMS/issues/1278> — GeoDMS, FTPS depuis GitHub Actions et blocage d'adresses Azure
- <https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2404-Readme.md> — image runner Ubuntu 24.04 (outils préinstallés)
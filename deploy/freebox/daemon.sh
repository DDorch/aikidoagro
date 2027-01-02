#!/usr/bin/env bash
# Daemon de publication free.fr (carte #82, ticket #86).
#
# Boucle : poll `git fetch` toutes les POLL_INTERVAL secondes ; si la SHA de
# `main` a changé, construit le site (npm ci + build cible free.fr), rejoue
# les garde-fous (suites de tests + validation + espaces HTML), puis publie
# par mirror FTPS propre (`lftp mirror --reverse --delete`).
#
# Identifiants : FTP_USER / FTP_PASSWORD en variables d'environnement
# (fichier .env hors dépôt, monté par le compose — voir README.md).
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/DDorch/aikidoagro.git}"
REPO_BRANCH="${REPO_BRANCH:-main}"
POLL_INTERVAL="${POLL_INTERVAL:-300}"
SITE_URL="${SITE_URL:-https://aikidoagro.pages-perso.free.fr}"
SITE_BASE="${SITE_BASE:-/}"
FTP_HOST="${FTP_HOST:-ftpperso.free.fr}"
: "${FTP_USER:?FTP_USER manquant — remplir le .env (identifiant SANS @free.fr)}"
: "${FTP_PASSWORD:?FTP_PASSWORD manquant — remplir le .env}"

REPO_DIR=/repo
LOCK_HASH_FILE=/npm-cache/package-lock.sha256

horodatage() { date -Is; }

# Construit puis publie. Retourne non-zéro en cas d'échec (tests, build ou
# transfert) : la SHA courante n'est alors pas marquée comme publiée, et le
# prochain cycle réessaie.
publier() {
  local sha="$1"
  echo "[$(horodatage)] nouveau SHA $sha — construction"
  cd "$REPO_DIR"

  # npm ci seulement si package-lock.json a changé (volume de cache).
  local lock_hash
  lock_hash=$(sha256sum package-lock.json | cut -d' ' -f1)
  if [[ ! -d node_modules || "$lock_hash" != "$(cat "$LOCK_HASH_FILE" 2>/dev/null || true)" ]]; then
    npm ci --no-audit --no-fund
    echo "$lock_hash" > "$LOCK_HASH_FILE"
  fi

  # Garde-fous : les suites du dépôt, comme dans la CI Pages.
  npm test
  npm run test:dom
  npm run validate
  SITE_URL="$SITE_URL" SITE_BASE="$SITE_BASE" npm run build
  npm run check:html

  # Mirror FTPS propre (FTPS explicite, vérifié, passif — faits du check #85) :
  # tout fichier distant absent de dist/ est effacé. Le fichier d'information
  # Free (« 000-LISEZ-MOI… », non modifiable côté serveur) est exclu.
  # `cmd:fail-exit` est indispensable : sans lui lftp sort en 0 même quand
  # `mirror` échoue (« Not connected », authentification refusée…) et le
  # daemon annoncerait à tort une publication réussie.
  # Invocation mono-ligne à réglages minimaux : le `-e` multi-lignes et les
  # réglages `ftp:ssl-protect-data` / `xfer:clobber` étaient les seules
  # différences avec le test manuel réussi (check #85) — écartés d'un coup
  # (clobber est le défaut de lftp ; PROT P n'est pas requis par ftpperso).
  lftp -u "$FTP_USER,$FTP_PASSWORD" -e "set cmd:fail-exit true; set ftp:ssl-force true; set ftp:passive-mode true; set ssl:verify-certificate true; mirror --reverse --delete --exclude-glob '000-LISEZ-MOI*' $REPO_DIR/dist /; bye" "$FTP_HOST"

  echo "[$(horodatage)] publié sur $FTP_HOST (SHA $sha)"
}

if [[ ! -d "$REPO_DIR/.git" ]]; then
  echo "[$(horodatage)] clone initial : $REPO_URL ($REPO_BRANCH)"
  git clone --branch "$REPO_BRANCH" "$REPO_URL" "$REPO_DIR"
fi

cd "$REPO_DIR"
dernier=""
while true; do
  git fetch origin "$REPO_BRANCH" --quiet
  sha=$(git rev-parse "origin/$REPO_BRANCH")
  if [[ "$sha" != "$dernier" ]]; then
    git checkout --quiet "$REPO_BRANCH" 2>/dev/null || true
    git reset --hard --quiet "origin/$REPO_BRANCH"
    if publier "$sha"; then
      dernier="$sha"
    else
      echo "[$(horodatage)] ÉCHEC (tests, build ou publication) — nouvel essai au prochain cycle" >&2
    fi
  fi
  sleep "$POLL_INTERVAL"
done
# Daemon de publication free.fr (carte #82, ticket #86).
# Image ARM64 : la VM freebox est en aarch64.
FROM node:22-alpine

# git : poll du dépôt ; lftp : mirror FTPS ; bash : script de surveillance.
# Le bundle CA de l'image (ca-certificates-mobile + alpine) vérifie le
# certificat ftpperso.free.fr (check #85 : vérification activée, aucun
# repli `verify-certificate false` nécessaire).
RUN apk add --no-cache bash git lftp

WORKDIR /daemon
COPY daemon.sh /daemon/daemon.sh
RUN chmod +x /daemon/daemon.sh

# /repo : clone du site (persistant entre redémarrages) ;
# /npm-cache : cache npm + empreinte de package-lock.json.
VOLUME ["/repo", "/npm-cache"]

# Cibles de build (décisions #84) : free.fr servi à la racine.
ENV REPO_URL=https://github.com/DDorch/aikidoagro.git \
    REPO_BRANCH=main \
    POLL_INTERVAL=300 \
    SITE_URL=https://aikidoagro.pages-perso.free.fr \
    SITE_BASE=/ \
    FTP_HOST=ftpperso.free.fr \
    NPM_CONFIG_CACHE=/npm-cache

CMD ["/bin/bash", "/daemon/daemon.sh"]
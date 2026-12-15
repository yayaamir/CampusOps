# CampusOps — projet fil rouge DevOps

Application pédagogique volontairement simple destinée à pratiquer Git, les builds, les tests, les pipelines GitHub Actions, Docker, Docker Compose, le déploiement et la supervision.

## Pré-requis

- Git récent
- Node.js 22 ou 24 et npm
- Docker Engine ou Docker Desktop avec le plugin Docker Compose v2
- Un compte GitHub pour les pratiques distantes
- Pour le déploiement distant : un serveur Ubuntu LTS, un accès SSH et un nom de domaine (facultatif pour le TP local)

## Exécution locale

```bash
npm ci
npm run test:coverage
npm run build
npm run smoke
npm run dev
```

Ouvrir http://localhost:3000. Routes utiles : `/health`, `/api/info`, `/metrics`.

## Conteneurs

```bash
npm run build
docker compose up -d --build
docker compose ps
docker compose logs -f app
```

- Application : http://localhost:3000
- Prometheus : http://localhost:9090

Arrêt : `docker compose down`. Les données Prometheus restent dans le volume nommé. Pour les supprimer aussi : `docker compose down -v`.

## CI et publication d'image

- `.github/workflows/ci.yml` lance les tests et le build sur les push vers `main`, les pull requests et à la demande.
- `.github/workflows/publish-image.yml` publie une image GHCR lorsqu'un tag `v*` est poussé.

Avant de pousser un tag, le dépôt doit contenir les workflows, le Dockerfile et tous les fichiers de l'application. Le nom du dépôt utilisé pour GHCR doit être en minuscules.

## Production via Docker Compose

Sur le serveur, définir `IMAGE_NAME` et `IMAGE_TAG` dans un fichier d'environnement protégé (non versionné), puis :

```bash
docker compose --env-file .env.prod -f compose.prod.yaml pull
docker compose --env-file .env.prod -f compose.prod.yaml up -d
docker compose --env-file .env.prod -f compose.prod.yaml ps
```

L'image doit être publique pour un pull anonyme, ou le serveur doit effectuer un `docker login ghcr.io` avec un jeton disposant uniquement de `read:packages`.

## Sécurité

Ne jamais enregistrer de secret dans Git. Utiliser des secrets GitHub ou un gestionnaire de secrets côté serveur. Exécuter le processus applicatif sans privilèges root. Pour une vraie production, ajouter TLS, reverse proxy, sauvegardes, alertes routées, scan d'image et stratégie de rollback testée.

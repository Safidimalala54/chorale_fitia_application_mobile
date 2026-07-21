# API FITIA Chorale

API Java 21 / Spring Boot 4.1 avec PostgreSQL, Flyway, Spring Security et OpenAPI.

## Lancement local

Une base PostgreSQL doit être accessible. Les valeurs par défaut correspondent au service Compose racine, exposé sur le port hôte `55432`.

```powershell
mvn spring-boot:run
```

Variables principales :

- `DB_URL`
- `DB_USERNAME`
- `DB_PASSWORD`
- `CORS_ALLOWED_ORIGINS`
- `STORAGE_LOCAL_ROOT`
- `STORAGE_MODE` (`local` ou `minio`)
- `JWT_SECRET` (32 octets minimum)
- `JWT_ISSUER`
- `ADMIN_BOOTSTRAP_EMAIL` et `ADMIN_BOOTSTRAP_PASSWORD` pour créer le premier super-admin
- `MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY` et `MINIO_BUCKET`

## Vérifications

```powershell
mvn test
mvn verify
mvn -DskipTests package
```

`mvn verify` exécute aussi les tests d'intégration PostgreSQL avec Testcontainers et génère le rapport JaCoCo dans `target/site/jacoco`.

La documentation OpenAPI est exposée sur `/swagger-ui.html`, le document JSON sur `/v3/api-docs` et la santé sur `/actuator/health`. Swagger est désactivé avec le profil `prod`. Chaque réponse expose un en-tête `X-Request-Id` réutilisable pour corréler les journaux.

## API publique de phase 2

- `GET /api/public/categories`
- `GET /api/public/songs` avec `search`, `categoryId`, `hasPdf`, `hasAudio`, `sort`, `page`, `size` et `updatedSince`
- `GET /api/public/songs/{id}`
- `GET /api/public/events` avec filtres de type et de période
- `GET /api/public/events/{id}`
- `GET /api/public/sync?cursor=0&limit=100`

Les réponses de liste utilisent un contrat paginé commun. Le flux de synchronisation renvoie les upserts par type, les tombstones et le prochain curseur. Les DTO publics d'assets n'exposent jamais la clé de stockage interne.

## Administration de phase 5

`POST /api/auth/login`, `/refresh` et `/logout` fournissent des jetons d’accès courts et des refresh tokens opaques, hachés en base, rotatifs et révocables. `GET /api/auth/me` permet de valider la session courante. Les routes `/api/admin/**` exigent le rôle `ADMIN` ou `SUPER_ADMIN`.

Le premier compte n’est jamais codé en dur : au démarrage, il est créé uniquement si `ADMIN_BOOTSTRAP_EMAIL` et `ADMIN_BOOTSTRAP_PASSWORD` sont définis. Retirer ces variables après sa création.

Les endpoints admin couvrent le dashboard, les chants, catégories, événements et médias. Une catégorie utilisée exige une catégorie de remplacement avant suppression. Les fichiers sont validés par signature, taille et type, puis stockés localement ou dans MinIO.

## Production

Le déploiement, les sauvegardes, la supervision et la procédure de restauration sont décrits dans [`../docs/PRODUCTION.md`](../docs/PRODUCTION.md). La recette finale se trouve dans [`../docs/RELEASE_CHECKLIST.md`](../docs/RELEASE_CHECKLIST.md).

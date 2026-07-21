# Guide de production

## 1. Préparer l’infrastructure

Prévoir au minimum :

- un hôte Docker maintenu et supervisé ;
- PostgreSQL avec volume persistant et sauvegardes hors de l’hôte ;
- un stockage MinIO/S3 persistant pour les médias, ou un volume local sauvegardé ;
- un reverse proxy TLS devant l’API ;
- un DNS public stable, par exemple `https://api.fitia.example` ;
- un gestionnaire de secrets distinct du dépôt.

PostgreSQL est lié à `127.0.0.1` dans Compose et ne doit pas être exposé publiquement. Seul le reverse proxy doit joindre le port API.

## 2. Configurer les secrets

Créer un `.env` de production hors Git à partir de `.env.example`, puis définir :

- `POSTGRES_PASSWORD` et `DB_PASSWORD` avec la même valeur forte ;
- `JWT_SECRET` aléatoire d’au moins 32 octets ;
- `CORS_ALLOWED_ORIGINS` avec les origines HTTPS exactes, sans `*` ;
- `SPRING_PROFILES_ACTIVE=prod` ;
- `STORAGE_MODE=minio` et les quatre variables `MINIO_*` si MinIO/S3 est utilisé ;
- `ADMIN_BOOTSTRAP_EMAIL` et `ADMIN_BOOTSTRAP_PASSWORD` uniquement lors du premier démarrage.

Exemple de génération du secret JWT sous PowerShell :

```powershell
$bytes = New-Object byte[] 48
[Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
[Convert]::ToBase64String($bytes)
```

Ne jamais transmettre le fichier `.env` par e-mail ou messagerie. Utiliser le gestionnaire de secrets de la plateforme.

## 3. Démarrer l’API

```powershell
docker compose build --pull
docker compose up -d
docker compose ps
```

Flyway applique les migrations avant l’ouverture de l’API. Si une migration échoue, ne pas utiliser `repair` automatiquement : diagnostiquer le SQL et restaurer une sauvegarde si nécessaire.

Après la création du premier super-administrateur :

1. vider `ADMIN_BOOTSTRAP_EMAIL` et `ADMIN_BOOTSTRAP_PASSWORD` ;
2. redéployer le service API ;
3. vérifier qu’aucun nouveau compte n’est créé au redémarrage.

## 4. Vérifier la santé et les logs

```powershell
Invoke-RestMethod https://api.fitia.example/actuator/health/readiness
Invoke-RestMethod https://api.fitia.example/actuator/health/liveness
docker compose logs --tail 200 api
```

Les logs contiennent `requestId=...`. Conserver également l’en-tête `X-Request-Id` au niveau du reverse proxy afin de corréler une erreur mobile, le proxy et l’API.

Alertes minimales recommandées :

- readiness en échec pendant plus de deux minutes ;
- redémarrages répétés du conteneur ;
- saturation disque PostgreSQL ou stockage média ;
- hausse durable des réponses 401, 429 ou 5xx ;
- échec de la dernière sauvegarde.

## 5. Sauvegarder et restaurer

Sauvegarde logique quotidienne :

```powershell
docker compose exec -T postgres pg_dump -U fitia -d fitia_choir -Fc > fitia_choir.dump
```

Sauvegarder dans le même cycle le bucket MinIO ou le volume `local_assets`. Une base restaurée sans les médias correspondants produit des métadonnées orphelines.

Tester la restauration régulièrement dans un environnement isolé :

```powershell
docker compose exec -T postgres pg_restore --clean --if-exists -U fitia -d fitia_choir < fitia_choir.dump
```

La restauration est destructive pour la base cible. Vérifier l’environnement et arrêter les écritures avant l’opération.

## 6. Construire le mobile

Avant une construction de production, définir `EXPO_PUBLIC_API_URL` dans l’environnement EAS avec une URL HTTPS publique. Le script suivant doit réussir :

```powershell
cd mobile
$env:EXPO_PUBLIC_API_URL = 'https://api.fitia.example'
npm run validate:production
```

Puis lancer les constructions distantes :

```powershell
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
```

La première exécution demande de rattacher le projet à un compte Expo et de configurer les certificats de signature. Ne jamais stocker les keystores ou certificats dans le dépôt.

Pour une recette interne installable :

```powershell
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform ios --profile preview
```

## 7. Déployer et revenir en arrière

Taguer chaque image API et chaque binaire mobile avec une version immuable. Pour l’API :

1. sauvegarder PostgreSQL et les médias ;
2. déployer la nouvelle image ;
3. vérifier readiness, login, synchronisation et lecture d’un média ;
4. surveiller les erreurs pendant la fenêtre de validation.

En cas d’échec applicatif, redéployer l’image précédente. Une migration Flyway n’est pas automatiquement annulée : le rollback de schéma doit être préparé et testé séparément, ou réalisé par restauration de la sauvegarde.

Pour le mobile, publier d’abord sur une piste interne, puis fermée, avant la production. Une version mobile déjà distribuée doit rester compatible avec l’API pendant toute sa période de support.

# Phase 6 — Durcissement et livraison

## Périmètre livré

La phase 6 transforme le produit fonctionnel des phases 1 à 5 en livraison vérifiable et exploitable. Elle ajoute des tests d’intégration PostgreSQL, des tests mobiles, une configuration de production, une chaîne CI, des contrôles de secrets, l’observabilité par identifiant de requête et les procédures de recette et d’exploitation.

## Backend

- Testcontainers 2.0.5 exécute l’API sur un vrai PostgreSQL 17 éphémère.
- Le scénario d’intégration couvre les migrations Flyway, les données de démonstration, le catalogue public, le flux de synchronisation, le refus anonyme des routes admin, le login JWT, `GET /api/auth/me`, le dashboard et un upload PDF relu par la route publique.
- Chaque réponse reçoit un en-tête `X-Request-Id`. Une valeur cliente sûre est conservée ; toute valeur absente ou malformée est remplacée. Le même identifiant est injecté dans les logs MDC.
- Les propriétés d’authentification, CORS et stockage sont validées au démarrage. Le mode MinIO refuse de démarrer si sa configuration est incomplète.
- Le profil `prod` désactive Swagger/OpenAPI, limite les détails de santé et active les journaux d’accès Tomcat.
- Les réponses compressibles sont compressées et les limites multipart sont alignées entre Spring et Tomcat.
- JaCoCo produit le rapport `backend/target/site/jacoco/index.html` lors de `mvn verify`.

## Mobile

- Jest utilise le preset `jest-expo` recommandé pour Expo SDK 57.
- Les tests couvrent les stores de synchronisation et téléchargement, les schémas Zod, les favoris SQLite, l’application transactionnelle d’une page de synchronisation, le moteur de synchronisation et un composant critique accessible.
- Le login admin utilise React Hook Form avec le resolver Zod, expose les erreurs par champ et permet d’afficher ou masquer le mot de passe.
- Les composants de formulaire partagés annoncent leurs labels, états désactivés et états de switch aux technologies d’assistance.
- `eas.json` fournit les profils `preview` et `production`. Une construction de production échoue si `EXPO_PUBLIC_API_URL` est absente, locale ou non HTTPS.
- Android utilise `versionCode` et iOS `buildNumber`, tous deux initialisés à 1.

## Livraison automatisée

Le workflow `.github/workflows/ci.yml` exécute quatre contrôles indépendants :

1. recherche de secrets et de fichiers sensibles suivis ;
2. `mvn verify` avec PostgreSQL Testcontainers ;
3. lint, TypeScript, couverture Jest et export Web ;
4. compilation de l’APK Android release.

Dependabot surveille chaque semaine Maven, npm et GitHub Actions.

## Commandes de validation

```powershell
cd backend
mvn verify

cd ..\mobile
npm ci
npm run check
npm run test:coverage
npm run export:web

cd ..
node scripts/check-secrets.mjs
docker compose config
```

Pour compiler Android localement :

```powershell
cd mobile\android
.\gradlew.bat app:assembleRelease -x lint -x test --no-daemon
```

## Limites de validation locale

La compilation et la signature iOS nécessitent macOS/Xcode ou EAS Build, ainsi qu’un compte Apple Developer. La soumission Google Play et App Store nécessite également les comptes et certificats du propriétaire de l’application. Ces opérations externes ne peuvent pas être réalisées à partir du poste Windows sans ces accès.

Les procédures complètes sont détaillées dans [PRODUCTION.md](PRODUCTION.md) et les critères de décision dans [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).

# FITIA Chorale

Application mobile offline-first destinée à la consultation et à l'administration du répertoire d'une chorale.

## État du projet

Les phases 1 à 6 fournissent un parcours public offline-first, une administration sécurisée et une chaîne de livraison vérifiable :

- application Expo/React Native TypeScript avec Expo Router, thème FITIA et navigation publique ;
- catalogue et calendrier lus depuis SQLite : recherche, catégories, disponibilité des médias, tri, pagination, rafraîchissement et détail ;
- synchronisation incrémentale par curseur avec transactions, tombstones, retry exponentiel, annulation et reprise au retour du réseau ;
- états en ligne/hors connexion, dernière synchronisation et conservation des données après arrêt de l'API ;
- favoris locaux utilisables sans compte et conservés hors connexion ;
- téléchargements PDF/MP3 suspendables et reprenables, contrôle taille/checksum et gestion de l’espace utilisé ;
- lecteur audio global mono-piste avec contrôles de progression et écran verrouillé ;
- lecteur PDF intégré, avec fichier local prioritaire et consultation hors connexion ;
- authentification admin JWT access/refresh avec rotation, révocation, SecureStore et limitation des tentatives ;
- tableau de bord et CRUD des chants, catégories et événements, avec uploads PDF/image/MP3 et aperçu ;
- stockage des médias local en développement ou MinIO/S3 compatible en production ;
- API Java 21 / Spring Boot sécurisée par défaut, avec catalogue public et flux de synchronisation incrémental ;
- schéma PostgreSQL versionné avec Flyway et données de démonstration reproductibles ;
- environnement Docker Compose pour PostgreSQL et l'API ;
- contrats de configuration sans secret réel.
- tests backend sur PostgreSQL Testcontainers et tests mobile Jest/jest-expo ;
- CI GitHub, contrôle des secrets, compilation Android release et profils EAS ;
- profil de production, corrélation des logs, sauvegarde, rollback et checklist de recette.

Le détail de l'audit, des décisions et des phases se trouve dans [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md).
La livraison offline-first est détaillée dans [docs/PHASE_3.md](docs/PHASE_3.md).
La livraison des médias et favoris est détaillée dans [docs/PHASE_4.md](docs/PHASE_4.md).
La livraison de l’administration est détaillée dans [docs/PHASE_5.md](docs/PHASE_5.md).
Le durcissement final est détaillé dans [docs/PHASE_6.md](docs/PHASE_6.md) et le déploiement dans [docs/PRODUCTION.md](docs/PRODUCTION.md).

## Prérequis

- Java 21
- Maven 3.9+
- Node.js 22.13+ (minimum officiel d'Expo SDK 57)
- npm 10+
- Docker Desktop ou Docker Engine avec Compose v2
- Android Studio et un SDK Android déclaré pour le development build natif

## Démarrage rapide

1. Copier `.env.example` vers `.env` et remplacer les valeurs locales. Définir notamment un `JWT_SECRET` aléatoire d’au moins 32 octets et les identifiants bootstrap du premier admin.
2. Démarrer PostgreSQL et l'API :

   ```powershell
   docker compose up --build
   ```

3. Dans un autre terminal, démarrer l'application :

   ```powershell
   cd mobile
   npm install
   npm start
   ```

4. Ouvrir Swagger sur `http://localhost:8080/swagger-ui.html` et la santé sur `http://localhost:8080/actuator/health`.

Le catalogue public est exposé sous `/api/public/categories`, `/api/public/songs`, `/api/public/events` et `/api/public/sync`.

Pour lancer l'API sans Docker, démarrer uniquement PostgreSQL puis exécuter :

```powershell
cd backend
$env:DB_URL = 'jdbc:postgresql://localhost:55432/fitia_choir'
$env:JWT_SECRET = 'replace-with-at-least-32-random-bytes'
mvn spring-boot:run
```

Le port PostgreSQL hôte par défaut est `55432` afin de ne pas entrer en conflit avec une installation PostgreSQL Windows sur `5432`. Le réseau Compose utilise toujours le port interne standard `5432`.

## Vérifications

```powershell
cd backend
mvn verify

cd ..\mobile
npm run check

cd ..
node scripts/check-secrets.mjs
```

Les instructions propres à chaque application sont disponibles dans [backend/README.md](backend/README.md) et [mobile/README.md](mobile/README.md).

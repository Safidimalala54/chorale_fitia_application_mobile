# Audit et plan d'implémentation

## État initial constaté

Le dossier `D:\Application_Fitia` était vide au démarrage : aucun dépôt Git, aucun code existant, aucune configuration et aucune convention projet à préserver. La phase 1 constitue donc l'initialisation du produit, pas une migration.

## Architecture cible

```text
Application_Fitia/
├── backend/               API Spring Boot par domaines
├── mobile/                application Expo Router
├── docs/                  décisions et documentation transverse
├── docker-compose.yml     PostgreSQL + API
└── .env.example           contrat de configuration local
```

Le backend adopte des packages par domaine (`auth`, `user`, `song`, `category`, `event`, `storage`, `sync`, `common`, `config`). Les contrôleurs exposeront uniquement des DTO. Le mobile sépare routes, présentation, services, base locale, synchronisation, stockage, stores et validation.

## Décisions techniques et conséquences

1. **Flyway est propriétaire du schéma.** Hibernate utilise `ddl-auto: validate`; les évolutions passent par des migrations revues et reproductibles.
2. **UUID pour les identifiants métier.** Ils évitent les collisions entre données distantes et futures données locales, au prix d'index légèrement plus volumineux.
3. **Tombstones dans les tables synchronisées.** `deleted_at`, `version` et `updated_at` permettront une synchronisation incrémentale sans perdre l'information de suppression.
4. **Journal de changements serveur.** `sync_changes` fournit un curseur monotone et évite les ambiguïtés des horodatages seuls. Les services métier l'alimenteront dans la même transaction en phase 2.
5. **Fichiers hors base.** PostgreSQL conserve uniquement métadonnées, checksum et clé de stockage. Le développement utilisera un volume local ; S3/MinIO sera branché derrière une interface de stockage.
6. **Sécurité fermée par défaut.** En phase 1, les routes publiques, la santé et OpenAPI sont autorisées ; toute autre route est refusée jusqu'à l'intégration JWT.
7. **Expo Router et providers à la racine.** Les données locales, l'état de synchronisation et la connectivité ont un point d'intégration unique. SQLite fait désormais partie du cycle de démarrage.
8. **Pas de téléchargement automatique des médias.** La synchronisation ne récupérera que les métadonnées ; les PDF/MP3 resteront des actions explicites et reprenables.

## Plan par phases

### Phase 1 — Socle (réalisée)

- monorepo, configuration et documentation initiale ;
- Expo SDK 57, TypeScript strict, thème et navigation publique/admin ;
- Spring Boot 4.1 / Java 21, sécurité de base, OpenAPI et Actuator ;
- Docker Compose, PostgreSQL, Flyway et migration initiale.

### Phase 2 — Catalogue public (réalisée)

- entités JPA, DTO, mappers, repositories et services par domaine ;
- catégories, chansons, assets et événements ;
- endpoints publics paginés, filtres et détails ;
- données de démonstration ;
- liste/détail des chansons connectés à TanStack Query.

La livraison inclut également le flux `/api/public/sync` à curseur monotone désormais consommé par la phase 3. Les médias de démonstration ne sont pas simulés : les cinq chansons seedées n'annoncent aucun PDF ou audio inexistant.

### Phase 3 — Offline-first (réalisée)

- migrations Expo SQLite et repositories locaux ;
- lecture locale immédiate puis synchronisation incrémentale par curseur ;
- transactions, tombstones, reprise, retry exponentiel et synchronisation manuelle ;
- indicateurs réseau et dernière synchronisation sans rupture d'interface.

Le catalogue et le calendrier sont désormais lus depuis SQLite. Le flux par curseur est appliqué page par page dans des transactions, avec tombstones, single-flight, retry exponentiel, annulation et réconciliation des métadonnées de fichiers. Voir [PHASE_3.md](PHASE_3.md).

### Phase 4 — Médias et favoris (réalisée)

- gestionnaire de téléchargements reprenables dans Expo FileSystem ;
- contrôle version/checksum/taille et réconciliation des fichiers obsolètes ;
- lecteur audio global mono-piste avec Expo Audio ;
- lecteur PDF, favoris locaux et écran d'occupation du stockage.

Les téléchargements sont explicites, suspendables et reprenables, avec progression SQLite/Zustand et validation taille/checksum. Un lecteur Expo Audio global garantit la mono-piste, tandis que les partitions utilisent `react-native-pdf` dans un development build. Les favoris et la gestion du stockage sont entièrement locaux. Voir [PHASE_4.md](PHASE_4.md).

### Phase 5 — Administration (réalisée)

- JWT access/refresh, rotation/révocation et Expo SecureStore ;
- limitation du login et audit des actions sensibles ;
- dashboard et CRUD chansons/catégories/événements ;
- uploads multipart validés, prévisualisation et abstraction local/S3-MinIO.

Les accès admin utilisent des JWT HS256 courts et des refresh tokens opaques stockés sous forme de hash, avec rotation à chaque renouvellement. L’application persiste la session uniquement avec l’option « se souvenir de moi ». Les mutations alimentent le journal d’audit et le flux de synchronisation dans la même transaction. Les fichiers sont contrôlés par signature et nettoyés selon le résultat de la transaction. Voir [PHASE_5.md](PHASE_5.md).

### Phase 6 — Durcissement et livraison (réalisée)

- tests unitaires, MVC, sécurité, upload, synchronisation et Testcontainers ;
- tests stores, SQLite, Zod, composants et téléchargements mobile ;
- accessibilité, observabilité, optimisation et documentation production ;
- builds Android/iOS, contrôle des secrets et critères de recette finale.

La livraison ajoute Testcontainers PostgreSQL, MockMvc, JaCoCo, Jest/jest-expo, des tests des stores, validations, repositories SQLite et synchronisation, ainsi qu’une CI GitHub complète. Le profil Spring `prod`, les identifiants `X-Request-Id`, les contrôles de configuration, EAS Build, le contrôle des secrets et les procédures de sauvegarde/rollback sont documentés dans [PHASE_6.md](PHASE_6.md), [PRODUCTION.md](PRODUCTION.md) et [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).

## Points de vigilance

- Expo SDK 57 exige officiellement Node 22.13+ ; l'environnement de développement et la CI doivent être alignés.
- Le moteur Docker doit être actif pour exécuter PostgreSQL/Testcontainers et valider Compose en conditions réelles.
- Le port PostgreSQL hôte par défaut est `55432` pour éviter les collisions fréquentes avec un service PostgreSQL local sur `5432`.
- L'audit npm du SDK courant remonte 11 alertes modérées transitives dans l'outillage Expo (`xcode`/`uuid`), sans alerte haute ou critique ni correctif compatible SDK 57 ; ne pas appliquer le downgrade automatique suggéré vers Expo 46.
- Les clés JWT, identifiants PostgreSQL et secrets S3 doivent provenir d'un gestionnaire de secrets hors dépôt en production.
- Les suppressions physiques de fichiers ne doivent intervenir qu'après propagation fiable du tombstone et expiration de la fenêtre de synchronisation.

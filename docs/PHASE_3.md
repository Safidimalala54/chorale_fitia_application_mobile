# Phase 3 — Socle offline-first

## Périmètre livré

Le catalogue public n'est plus lu directement depuis l'API. Au démarrage, `SQLiteProvider` initialise `fitia-choir.db`, applique la migration locale puis les hooks TanStack Query lisent exclusivement les repositories SQLite. Les chansons, catégories et événements déjà synchronisés sont donc disponibles immédiatement, même si l'API ou Internet ne le sont pas.

La base locale contient les tables `categories`, `songs`, `song_assets`, `choir_events`, `favorites`, `downloaded_files`, `sync_metadata` et `pending_actions`. La première migration active les clés étrangères, le journal WAL et versionne le schéma avec `PRAGMA user_version`.

## Synchronisation

Le coordinateur applicatif écoute NetInfo et déclenche une synchronisation au retour du réseau. Une action manuelle reste disponible dans les écrans Chansons, Détail et Calendrier.

Le moteur :

1. reprend le curseur durable de `sync_metadata` ;
2. lit `/api/public/sync` par pages de 250 changements ;
3. valide la progression du curseur ;
4. applique chaque page dans une transaction SQLite ;
5. upsert les entités uniquement si leur version distante est au moins aussi récente ;
6. applique les tombstones sans supprimer les favoris locaux ;
7. invalide les requêtes locales après la fin de la synchronisation.

Les erreurs réseau temporaires utilisent trois tentatives, avec délais exponentiels de 700 puis 1 400 ms. Une synchronisation en cours peut être annulée avec `AbortController`. Une garde single-flight empêche deux synchronisations concurrentes et des logs détaillés restent limités au mode développement.

## Réconciliation des médias

La phase 3 ne télécharge automatiquement aucun PDF ou MP3. Elle synchronise uniquement leurs métadonnées. Lorsqu'un asset connu change de version, checksum ou taille, son entrée `downloaded_files` passe à `OUTDATED`. Un tombstone de chanson ou d'asset marque également les fichiers concernés comme obsolètes avant de retirer les métadonnées du catalogue.

Le gestionnaire de téléchargement et la persistance physique des médias restent dans le périmètre de la phase 4.

## États utilisateur

- indicateur global `En ligne` ou `Hors connexion` ;
- dernière synchronisation réussie ;
- progression par page et action d'annulation ;
- erreur compréhensible sans masquer les données locales ;
- actualisation manuelle et pull-to-refresh ;
- recherche, filtres, tri, pagination et détail exécutés localement ;
- calendrier alimenté par les événements SQLite.

## Compatibilité web

Expo SQLite sur le web utilise un worker et WebAssembly. Metro inclut donc l'extension `wasm`, et Expo Router déclare les en-têtes `Cross-Origin-Opener-Policy: same-origin` et `Cross-Origin-Embedder-Policy: credentialless`. Ces en-têtes doivent aussi être conservés par l'hébergeur de l'export statique.

Le support web d'Expo SQLite est encore indiqué comme alpha dans la [documentation Expo 57](https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/). Android reste la plateforme prioritaire du produit.

## Validation effectuée

- `npm run check` : ESLint et TypeScript réussis ;
- `npm run export:web` : 25 routes et le worker SQLite exportés ;
- `mvn test` : 7 tests backend réussis ;
- synchronisation réelle du catalogue depuis PostgreSQL/Spring Boot vers SQLite web ;
- arrêt complet de l'API puis rechargement : les 5 chansons synchronisées restent visibles ;
- simulation de perte réseau : indicateur `Hors connexion` et données locales conservées ;
- recherche hors ligne de `Christ` : 1 chanson retournée depuis SQLite ;
- navigation de la liste vers un détail alimenté localement ;
- contrôle visuel à 430 px et correction du rendu tactile des cartes.

## Recette manuelle recommandée sur Android

1. Démarrer PostgreSQL et l'API, puis lancer `npm run android`.
2. Ouvrir Chansons et attendre l'indication de synchronisation réussie.
3. Activer le mode avion puis tuer et relancer l'application.
4. Vérifier la liste, la recherche, les filtres, le détail et le calendrier.
5. Réactiver le réseau, utiliser `Actualiser` et contrôler la date de dernière synchronisation.

# Phase 2 — Catalogue public

## Périmètre livré

Le backend expose les catégories, chansons, assets et événements à travers des DTO publics. Les listes sont paginées côté serveur et la recherche de chansons porte sur le titre, le compositeur et les notes. Les filtres `hasPdf` et `hasAudio` reposent sur l'existence réelle d'un asset non supprimé.

Le mobile consomme ce contrat avec TanStack Query : chargement initial, états vide/erreur, recherche temporisée, catégories, filtres médias, tri alphabétique ou récent, pagination infinie, rafraîchissement et écran de détail.

## Synchronisation préparée

`GET /api/public/sync` lit le journal `sync_changes` après un curseur monotone. Une page contient les versions courantes des entités modifiées, les tombstones, l'heure serveur et l'indicateur `hasMore`. Ce flux est désormais persisté dans Expo SQLite par la phase 3.

## Données de démonstration

La migration `V2__seed_demo_catalog.sql` insère quatre catégories, cinq chansons et quatre événements avec des UUID déterministes. Aucun asset PDF ou audio factice n'est déclaré : l'interface reflète donc honnêtement leur indisponibilité jusqu'à l'ajout de vrais fichiers.

## Validation effectuée

- `mvn test` : 7 tests réussis ;
- démarrage du JAR sur PostgreSQL 17 avec migrations Flyway V1 et V2 puis validation Hibernate ;
- appels réels des catégories, listes, recherche, filtre catégorie, détail, événements, filtre PDF vide, tri invalide en `400` et synchronisation ;
- `npm run check` : ESLint et TypeScript réussis ;
- `npm run export:web` : 25 routes Expo exportées, dont `/songs` et `/songs/[id]`.

Le navigateur automatisé n'était pas disponible dans l'environnement de cette exécution. La validation visuelle interactive sur émulateur ou navigateur reste donc une vérification manuelle, distincte des contrôles de compilation et de contrat déjà réussis.

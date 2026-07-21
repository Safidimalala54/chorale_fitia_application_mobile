# Phase 5 — Administration sécurisée

## Périmètre livré

La phase 5 ouvre l’espace d’administration sans modifier le parcours public offline-first : authentification, tableau de bord, CRUD des chants, catégories et événements, gestion des médias et stockage local ou MinIO.

## Authentification et sécurité

- JWT d’accès HS256 de 15 minutes par défaut, signé avec `JWT_SECRET` et validé avec l’issuer configuré ;
- refresh token opaque aléatoire de 256 bits, conservé uniquement sous forme de SHA-256 en base ;
- rotation atomique à chaque renouvellement et révocation à la déconnexion ;
- durée refresh de 7 jours, ou 30 jours avec « se souvenir de moi » ;
- rôles `ADMIN` et `SUPER_ADMIN` sur `/api/admin/**` ;
- limitation en mémoire par adresse IP et e-mail, 5 échecs sur 15 minutes par défaut ;
- journal `admin_audit_logs` pour les connexions et les mutations sensibles ;
- premier super-admin créé uniquement avec `ADMIN_BOOTSTRAP_EMAIL` et `ADMIN_BOOTSTRAP_PASSWORD`.

Sur Android/iOS, la session persistante utilise Expo SecureStore. Sur le web, elle utilise `localStorage` uniquement si l’utilisateur active « se souvenir de moi ». Le mot de passe n’est jamais persisté. Le client partage une seule requête de renouvellement entre les réponses 401 concurrentes.

## Administration métier

Le dashboard expose les volumes totaux et publiés. Les écrans admin fournissent :

- la liste, création, modification, publication et suppression des chants ;
- l’affectation à une catégorie active et le statut de téléchargement hors ligne ;
- la liste, création, ordre, activation et suppression des catégories ;
- le déplacement obligatoire des chants vers une catégorie de remplacement avant suppression d’une catégorie utilisée ;
- la liste, création, modification, publication et suppression des événements ;
- les aperçus locaux image, PDF et audio avant envoi.

Chaque mutation met à jour `sync_changes` après le flush JPA afin de publier la version réellement persistée. Les suppressions restent logiques pour permettre la propagation des tombstones.

## Médias et stockage

Les couvertures acceptent JPEG, PNG ou WebP, les partitions acceptent PDF et les pistes acceptent MP3. La validation ne se fie pas au seul type MIME envoyé : elle contrôle les octets de signature, la taille maximale et calcule un checksum SHA-256.

Le client utilise Expo DocumentPicker avec copie dans le cache pour permettre l’aperçu immédiat, puis XMLHttpRequest pour afficher la progression réelle du multipart. Un remplacement conserve l’ancien objet jusqu’au commit. En cas de rollback, le nouvel objet est nettoyé ; une suppression physique intervient seulement après commit.

`STORAGE_MODE=local` écrit sous `STORAGE_LOCAL_ROOT`. `STORAGE_MODE=minio` utilise le SDK MinIO et les variables `MINIO_*`. Les clés internes ne sont jamais exposées. `/api/public/assets/{id}/content` ne sert un média que si son chant est publié.

## Mise en route

1. Copier `.env.example` vers `.env`.
2. Générer un `JWT_SECRET` aléatoire d’au moins 32 octets.
3. Définir temporairement `ADMIN_BOOTSTRAP_EMAIL` et un `ADMIN_BOOTSTRAP_PASSWORD` d’au moins 12 caractères.
4. Démarrer PostgreSQL et l’API, se connecter sur `/admin`, puis retirer les deux variables bootstrap après création du compte.
5. Conserver `STORAGE_MODE=local` en développement ou renseigner les variables MinIO en environnement déployé.

## Validation effectuée

- backend : compilation propre de 92 sources et 14 tests Maven réussis ;
- tests ajoutés : limitation des tentatives, normalisation des slugs et validation des signatures PDF/MP3 ;
- mobile : `npm run check` réussi (ESLint puis TypeScript strict) ;
- web : `npm run export:web` réussi, avec 47 routes statiques dont toutes les routes admin ;
- dépendances : Expo DocumentPicker `~57.0.1`, MinIO Java `9.0.1` et variante Maven JVM d’OkHttp `5.3.2`.

Le contrôle visuel automatisé dans le navigateur intégré n’a pas pu être exécuté dans cette session, car sa connexion d’automatisation n’était pas disponible. Le bundle, les routes et les contrôles statiques ont néanmoins été validés.

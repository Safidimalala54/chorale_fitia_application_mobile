# Phase 4 — Médias, favoris et stockage local

## Périmètre livré

La phase 4 complète le parcours membre offline-first avec des favoris locaux, des téléchargements explicites de PDF/MP3, un lecteur audio unique dans toute l’application, un lecteur PDF intégré et un écran de gestion du stockage.

La synchronisation continue de ne récupérer que les métadonnées. Aucun média volumineux n’est téléchargé sans action de l’utilisateur.

## Téléchargements reprenables

`download-manager.ts` s’appuie sur les `DownloadTask` d’Expo FileSystem et stocke les fichiers dans le répertoire document privé de l’application :

```text
fitia-media/{songId}/{assetId}.{extension}
```

Chaque transfert :

1. enregistre son état dans `downloaded_files` ;
2. expose sa progression en temps réel dans un store Zustand ;
3. persiste périodiquement les octets reçus dans SQLite ;
4. peut être suspendu, sérialisé puis repris après un redémarrage ;
5. contrôle la taille et le checksum avant de passer à `DOWNLOADED` ;
6. conserve une erreur compréhensible et une action de relance en cas d’échec.

Le calcul de checksum natif est effectué par flux avec `react-native-blob-util`, sans charger un MP3 complet en base64 ni en mémoire JavaScript. La migration SQLite v2 ajoute le nom, le type MIME, la progression et les données de reprise. Au démarrage, les transferts interrompus et les fichiers physiques manquants sont réconciliés.

Un changement distant de version, checksum ou taille marque le fichier `OUTDATED`. L’utilisateur peut continuer à ouvrir l’ancienne version locale puis demander sa mise à jour ou sa suppression.

## Audio global

`AudioProvider` possède un seul `AudioPlayer` Expo Audio et reste monté au-dessus de la navigation. Il garantit qu’une seule piste joue dans l’application et fournit :

- lecture, pause et reprise ;
- temps écoulé, durée totale et barre de progression ;
- avance et retour de 15 secondes ;
- changement de piste contrôlé ;
- mini-lecteur persistant pendant la navigation ;
- métadonnées et commandes de l’écran verrouillé ;
- lecture du fichier local en priorité, puis streaming si le réseau est disponible.

Le plugin Expo Audio active le service de lecture de fond Android sans demander l’accès au microphone.

## Lecteur PDF

Les partitions disposent d’une route dédiée `songs/[id]/pdf/[assetId]`. Sur Android/iOS, `react-native-pdf` fournit le zoom tactile, la navigation et le nombre réel de pages. La source locale est prioritaire et reste consultable hors connexion. Sur le web, le lecteur PDF du navigateur est intégré dans un `iframe`.

`react-native-pdf` et `react-native-blob-util` nécessitent un development build : Expo Go ne contient pas ces modules natifs. Le plugin local `plugins/with-media-pdf.js` ajoute uniquement les bibliothèques natives à départager et le `BlobProvider` privé ; aucune permission de stockage partagé n’est demandée.

## Favoris et gestion du stockage

Les favoris sont enregistrés dans SQLite, sans compte utilisateur. Ils peuvent être ajoutés ou retirés depuis la liste et le détail, restent disponibles hors connexion et alimentent l’onglet Favoris.

Les cartes indiquent l’état `PARTIAL`, `COMPLETE` ou `OUTDATED`. Le détail permet de télécharger toute une chanson ou une ressource précise. L’écran Hors ligne affiche l’espace occupé, la progression, les erreurs et les actions suspendre, reprendre, relancer, mettre à jour, annuler ou supprimer.

Les téléchargements persistants sont volontairement limités à Android/iOS. Le web conserve la lecture en ligne, les favoris et le catalogue SQLite, avec un message explicite sur l’écran de stockage.

## Validation effectuée

- `npm run check` : ESLint et TypeScript réussis ;
- `npm run export:web` : 29 routes statiques, dont le lecteur PDF, exportées ;
- `npx expo config --type public` : configuration Expo et permissions attendues ;
- `npx expo prebuild --platform android --no-install --clean` : provider PDF et service audio générés correctement ;
- recette web/CDP : synchronisation de trois chants, ajout d’un favori, persistance dans l’onglet Favoris, stockage vide à `0 o` et indication Android/iOS ;
- contrôle visuel mobile à 390 × 844 : [capture Favoris](../.runtime/phase4-favorites.png).

L’assemblage Gradle a résolu sa distribution et les plugins, puis s’est arrêté avant compilation car aucun SDK Android n’est installé ou déclaré sur la machine (`ANDROID_HOME`/`sdk.dir`). Il s’agit d’un prérequis d’environnement, pas d’un diagnostic de compilation JavaScript ou de prébuild.

Les données de démonstration actuelles ne publient volontairement aucun faux PDF/MP3. Le transfert, le rendu PDF natif et la lecture d’un vrai fichier pourront être recettés de bout en bout après l’upload des premiers assets en phase 5.

## Recette Android recommandée

1. Installer Android Studio et le SDK Android, puis déclarer `ANDROID_HOME`.
2. Démarrer PostgreSQL et l’API.
3. Dans `mobile`, exécuter `npm install`, puis `npm run android` pour construire le development build.
4. Synchroniser le catalogue, puis publier un PDF et un MP3 depuis l’administration de phase 5.
5. Télécharger chaque ressource, suspendre/reprendre un transfert et contrôler l’espace utilisé.
6. Activer le mode avion, tuer l’application et vérifier le PDF, le MP3 et les favoris.
7. Remplacer un asset côté serveur, resynchroniser et vérifier l’état `À actualiser` puis le retéléchargement.

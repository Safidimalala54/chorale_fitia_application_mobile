# Application mobile FITIA Chorale

Application Expo SDK 57 / React Native en TypeScript strict, organisée avec Expo Router.

## Prérequis

- Node.js 22.13+ (minimum officiel du SDK 57)
- npm 10+
- Android Studio pour un émulateur Android, ou un development build Expo sur appareil

## Configuration

Créer un fichier `.env.local` non versionné :

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.10:8080
```

Sur un téléphone, `localhost` désigne le téléphone : utiliser l'adresse LAN du poste qui exécute l'API. Sur l'émulateur Android standard, utiliser `http://10.0.2.2:8080`.

## Commandes

```powershell
npm install
npm start
npm run android
npm run web
npm run check
npm run test:coverage
npm run export:web
```

Les lecteurs PDF natifs ne sont pas disponibles dans Expo Go. `npm run android` exécute donc `expo run:android` et construit un development build contenant `react-native-pdf` et `react-native-blob-util`. Android Studio, le SDK Android et `ANDROID_HOME` (ou `sdk.dir`) sont requis.

## Structure

- `src/app` : routes publiques et administration séparée ;
- `src/components` : composants de présentation réutilisables ;
- `src/hooks/songs` : requêtes TanStack Query du catalogue ;
- `src/services/api` : client HTTP typé et normalisation des erreurs ;
- `src/providers` : initialisation SQLite, TanStack Query, connectivité et coordination de la synchronisation ;
- `src/database` : migrations et version du schéma local ;
- `src/repositories` : lectures locales et application transactionnelle du flux distant ;
- `src/services/sync` : client du flux, retry exponentiel et annulation ;
- `src/services/downloads` : transferts reprenables et validation des fichiers ;
- `src/components/media` et `src/components/pdf` : actions audio/PDF et lecteurs ;
- `src/providers/audio-provider.tsx` : lecteur global mono-piste ;
- `src/stores` : états Zustand de connectivité, synchronisation et progression ;
- `src/validation` : schémas Zod partagés par les formulaires d’administration ;
- `src/theme` : couleurs, espacements et typographie ;

La phase 3 alimente la liste, le détail et le calendrier depuis SQLite, puis met ce cache à jour avec `/api/public/sync`. La phase 4 ajoute les favoris, les téléchargements physiques et les lecteurs média. Une erreur réseau n’efface ni le catalogue, ni les favoris, ni les fichiers validés.

## Synchronisation et mode hors ligne

- la première ouverture en ligne remplit SQLite ;
- les ouvertures suivantes affichent d'abord le cache local ;
- `Actualiser` déclenche une synchronisation manuelle ;
- le bouton devient `Annuler` pendant une synchronisation ;
- les PDF et MP3 ne sont jamais téléchargés automatiquement ;
- un changement de version, checksum ou taille marque un fichier local `OUTDATED`.

Pour une recette fiable, synchroniser une première fois, activer le mode avion, fermer complètement l'application puis la relancer.

## Médias hors ligne

- le téléchargement complet ou ressource par ressource reste une action explicite ;
- les transferts peuvent être suspendus, repris, annulés ou relancés ;
- la taille et le checksum sont validés avant disponibilité ;
- la lecture audio utilise d’abord le fichier local et une seule piste joue à la fois ;
- une partition locale reste disponible sans réseau et peut être supprimée ou mise à jour ;
- l’onglet Hors ligne affiche la progression, les erreurs et l’espace occupé.

Le stockage physique persistant cible Android/iOS. Sur le web, les favoris et SQLite fonctionnent, mais l’interface renvoie vers l’application mobile pour les téléchargements.

## Expo SQLite sur le web

Le support web repose sur WebAssembly et un worker. L'export attend les en-têtes suivants sur l'hébergement :

```text
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: credentialless
```

Ils sont déclarés dans `app.json` pour Expo Router. Le support web d'Expo SQLite reste alpha ; Android est la cible prioritaire.

## Tests et builds de livraison

`npm run check` exécute ESLint, TypeScript et Jest. `npm run test:coverage` produit le rapport de couverture dans `coverage`. Avant un build EAS de production, `npm run validate:production` refuse une URL API absente, locale ou non HTTPS.

```powershell
npx eas-cli build --platform android --profile production
npx eas-cli build --platform ios --profile production
```

Les profils sont définis dans `eas.json`. Voir [`../docs/PRODUCTION.md`](../docs/PRODUCTION.md) pour les prérequis de signature et de publication.

# Chorale Mobile

Application mobile Expo (React Native + TypeScript) pour le projet de chorale.

## 1) Installation

```bash
cd mobile-app
npm install
```

## 2) Configuration API

Copier `.env.example` vers `.env` puis adapter l'URL:

```bash
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8090
```

- Emulateur Android: `10.0.2.2`
- Emulateur iOS: `127.0.0.1` ou IP locale
- Telephone reel: IP locale de votre machine (ex: `http://192.168.1.20:8090`)

## 3) Lancement

```bash
npm run start
```

## Fonctionnalites

- Authentification JWT (`ADMIN` / `MEMBRE`)
- Admin:
  - Gestion de chants (titre, categorie, paroles)
  - Upload partition PDF
  - Upload playback audio
  - Gestion calendrier (selection des chants pour une date)
- Membre:
  - Liste des chants avec recherche + filtre categorie
  - Lecture PDF partition
  - Lecture audio playback
  - Calendrier des chants

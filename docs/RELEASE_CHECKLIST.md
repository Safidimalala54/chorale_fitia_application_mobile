# Checklist de recette finale

## Qualité automatique

- [ ] `node scripts/check-secrets.mjs` réussit.
- [ ] `mvn verify` réussit avec Docker actif et produit le rapport JaCoCo.
- [ ] `npm ci` puis `npm run check` réussissent.
- [ ] `npm run test:coverage` produit le rapport de couverture.
- [ ] `npm run export:web` réussit avec l’URL API prévue.
- [ ] `app:assembleRelease` réussit sur Android.
- [ ] La CI GitHub est verte sur la révision à livrer.

## API et sécurité

- [ ] Le profil Spring actif est `prod`.
- [ ] Swagger et `/v3/api-docs` ne sont pas exposés.
- [ ] PostgreSQL n’est pas accessible depuis Internet.
- [ ] TLS est valide et HTTP redirige vers HTTPS.
- [ ] `JWT_SECRET`, mots de passe et clés MinIO proviennent du gestionnaire de secrets.
- [ ] Les variables bootstrap admin ont été retirées après création du compte.
- [ ] Une route `/api/admin/**` sans token retourne 401.
- [ ] Un token expiré est renouvelé une seule fois, puis la session est fermée si nécessaire.
- [ ] Le rate limiting retourne 429 et `Retry-After` après trop d’échecs.
- [ ] Les uploads refusent une extension ou signature invalide et un fichier trop volumineux.
- [ ] Les réponses et logs ne contiennent ni stack trace, ni hash, ni clé de stockage.

## Parcours membre

- [ ] Le catalogue, la recherche, les filtres et les tris fonctionnent.
- [ ] Le détail d’un chant affiche les paroles, médias et informations attendues.
- [ ] Les favoris persistent après redémarrage sans authentification.
- [ ] Le calendrier mensuel, la liste et le détail d’événement fonctionnent.
- [ ] Les chants associés à un événement ouvrent directement leur détail.
- [ ] Après une synchronisation, le catalogue et l’agenda restent visibles sans réseau.
- [ ] Un PDF téléchargé s’ouvre hors ligne avec zoom et pagination.
- [ ] Les pistes audio téléchargées se lisent hors ligne et une seule piste joue à la fois.
- [ ] Pause, reprise, annulation, échec et obsolescence des téléchargements sont visibles.
- [ ] La suppression locale libère l’espace annoncé.

## Parcours administrateur

- [ ] Le bouton Admin de la barre inférieure ouvre la connexion.
- [ ] Afficher/masquer le mot de passe et « se souvenir de moi » fonctionnent.
- [ ] Le dashboard présente des métriques cohérentes.
- [ ] Création, modification, publication et suppression d’un chant fonctionnent.
- [ ] Image, PDF, playback et musique complète peuvent être remplacés et prévisualisés.
- [ ] Les catégories peuvent être ordonnées, activées et remplacées avant suppression.
- [ ] Les événements peuvent être publiés avec leurs chants associés.
- [ ] La déconnexion révoque le refresh token et efface la session locale.

## Exploitation et magasins

- [ ] Une sauvegarde PostgreSQL et médias a été restaurée avec succès sur un environnement isolé.
- [ ] Les alertes readiness, erreurs 5xx, disque et sauvegardes sont actives.
- [ ] Le plan de rollback pointe vers une image API immuable connue.
- [ ] `EXPO_PUBLIC_API_URL` est HTTPS et cible l’API de production.
- [ ] Les numéros de version Android/iOS sont supérieurs à la version déjà publiée.
- [ ] Les APK/AAB et IPA sont signés avec les identités du propriétaire.
- [ ] Les politiques de confidentialité, captures et métadonnées des stores sont validées.
- [ ] La recette est effectuée au minimum sur un Android réel et un iPhone réel.

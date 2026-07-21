# Programme de chants dans l’agenda

## Fonctionnalité livrée

Un administrateur peut maintenant associer jusqu’à 100 chants publiés à un événement. L’ordre de sélection est conservé. Les membres ouvrent ensuite l’événement depuis le calendrier, consultent son programme et accèdent directement à la fiche de chaque chant et à ses ressources.

## Comportement hors ligne

La synchronisation publique transporte les identifiants des chants liés à chaque événement. La base SQLite locale conserve cette relation dans `choir_event_songs`, avec suppression en cascade lorsque l’événement ou le chant disparaît. Le détail de l’événement et ses liens restent donc disponibles sans connexion après une synchronisation réussie.

## Sécurité et cohérence

- seuls les chants publiés, non supprimés et rattachés à une catégorie active peuvent être sélectionnés ;
- un même chant ne peut pas être ajouté deux fois au même événement ;
- une modification du programme incrémente la version de l’événement et produit une nouvelle révision de synchronisation ;
- un chant dépublié ou une catégorie désactivée n’apparaît plus dans le programme public local.

## Validation effectuée

- migration PostgreSQL Flyway V3 appliquée sur l’environnement Docker local ;
- 14 tests Maven réussis ;
- scénario API réel validé : création temporaire, association d’un chant, lecture publique, présence dans la synchronisation, puis suppression ;
- lint Expo et TypeScript strict réussis ;
- export web réussi avec 51 routes statiques, dont `/calendar/[id]` ;
- conformité vérifiée avec la documentation Expo SDK 57 pour Expo Router et Expo SQLite.

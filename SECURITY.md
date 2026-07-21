# Politique de sécurité

## Versions prises en charge

Seule la dernière version publiée de l’API et de l’application mobile est maintenue. Les versions mobiles encore distribuées doivent rester compatibles avec l’API pendant leur fenêtre de migration.

## Signaler une vulnérabilité

Ne pas ouvrir de ticket public contenant des données sensibles. Transmettre le rapport au propriétaire technique par un canal privé convenu, avec :

- la version concernée ;
- les étapes de reproduction minimales ;
- l’impact observé ;
- les journaux expurgés de tout token, mot de passe ou donnée personnelle.

Le propriétaire accuse réception, qualifie la sévérité, prépare le correctif et coordonne la publication. Les secrets compromis doivent être révoqués immédiatement, sans attendre le correctif applicatif.

## Règles de dépôt

- aucun `.env`, token, certificat, keystore de production ou clé privée dans Git ;
- secrets injectés au déploiement depuis un gestionnaire dédié ;
- dépendances revues via Dependabot et la CI ;
- contrôle `node scripts/check-secrets.mjs` obligatoire avant livraison ;
- rotation périodique du secret JWT, des mots de passe PostgreSQL et des clés MinIO.

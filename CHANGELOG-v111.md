# Multisport — Plan d’entraînement · v111

## Restauration de la base stable

- Restaure les fichiers de l’application fournis comme base v108, sans le bilan/pointage matinal introduit dans les versions v109/v110.
- Les identifiants d’erreurs applicatives sont alignés sur v111. Le comportement d’erreur générique reste celui déjà présent.
- Aucune refonte, dépendance applicative, permission, modification CSP ou migration/suppression de données n’est ajoutée.
- Les clés et structures locales existantes restent celles de la base restaurée; les données locales ne sont pas modifiées par la mise à jour.

## Cache et limites de validation

- Cache du service worker : `plan-entrainement-v111`. Son installation précharge l’ensemble des chemins déclarés dans `FICHIERS_A_CACHER`, incluant les nouveaux `index.html`, `app.js` et `sw.js`; `skipWaiting`/`clients.claim` et le rechargement au changement de contrôleur restent actifs.
- Le test réel dans un navigateur n’a pas pu être exécuté dans cet environnement : le Chromium Playwright est présent, mais ne démarre car `libatk-1.0.so.0` manque; aucun autre navigateur ni émulateur DOM adapté n’est disponible. Cette version est donc une restauration prudente, pas un correctif v109/v110 dont le rendu aurait été validé.

# v104 — Enregistrement simplifié des tournois de badminton

- Pour chaque samedi et dimanche du plan hebdomadaire, l’utilisateur choisit une date et une option, puis confirme avec un seul bouton « Enregistrer ». Samedi : « Simple » ou « Forfait »; dimanche : « Double » ou « Forfait ». Aucun double le samedi ni simple le dimanche.
- Validation du jour et de la semaine en date locale conservée; toute date incompatible bloque l’enregistrement. Les choix restent locaux sur l’appareil.
- « Forfait » retire le tournoi et sa date, et laisse reprendre la séance ordinaire prévue. Le bouton « Annuler ce tournoi » dans Aujourd’hui passe par la même transformation. Les séances faites ou journalisées restent conservées.
- Durée par défaut d’un tournoi portée à 150 minutes; la durée réelle reste modifiable dans Aujourd’hui. La confirmation d’avertissement existante des séances intenses est conservée, sans nouvelle alerte bloquante.
- Version affichée, messages d’erreur applicatifs et cache du service worker mis à v104; ajout de `tests/regression-v104.js` et mise à jour des tests statiques touchés.
- Aucun framework, permission, service distant, synchronisation ni géolocalisation ajouté. Mode hors ligne et données locales conservés; CSP et `connect-src 'self'` inchangés. Aucun log de données de plan ou de santé ajouté.

## Validation locale

- `node --check` sur 16 fichiers JavaScript à la racine et 23 tests JavaScript : réussi.
- Suite `tests/*.js` : 23/23 réussis, dont le contrôle statique d’accessibilité; celui-ci peut signaler des contrôles sans nom accessible statiquement.
- `unzip -t` : à effectuer après création de l’archive.
- Comparaison CSP de `index.html` et `_headers` avec v103 : à effectuer après création de l’archive; `connect-src 'self'` attendu inchangé.

Limite : pas de test navigateur réel ni sur iPhone; aucune validation en production ou médicale.

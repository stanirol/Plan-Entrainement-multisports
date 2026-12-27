# v102 — Dates locales et annulation des tournois

- Corrige la validation des dates réelles de tournoi : les composants YYYY-MM-DD sont reconstruits en date locale, sans analyse ISO UTC décalée. Le bon jour de semaine et la semaine sélectionnée sont vérifiés; le message d’erreur précise le jour et la semaine attendus.
- Le choix « Séance planifiée » / « Aucun » annule le tournoi. La date enregistrée correspondante est retirée; au recalcul, la séance habituelle est rétablie. Les séances faites ou journalisées restent verrouillées/conservées suivant le comportement existant.
- Le tournoi double du samedi n’est pas ajouté : l’interface v102 conserve le simple samedi et le double dimanche.
- Version visible, erreurs applicatives et cache du service worker mis à v102. Ajout de `tests/regression-v102.js`; tests statiques hérités qui vérifient le marqueur de version/cache mis à jour.
- Aucun framework, permission, service distant ou nouvelle connexion n’est ajouté. Données toujours locales, CSP/`connect-src 'self'` inchangés; aucun logging de données de santé.

## Validation locale

- `node --check` : réussi sur les 39 fichiers JavaScript du projet (scripts, tests et fonction Netlify).
- Tests Node : tous les 22 scripts `tests/*.js` exécutés sans échec. Le contrôle d’accessibilité statique signale 72 contrôles sans nom accessible statiquement (heuristique, sans validation navigateur/AT).
- `unzip -t` : réussi, aucune erreur de compression. CSP statique vérifiée dans `index.html` et `_headers`; `connect-src 'self'` n’a pas changé.

Limites : pas de test navigateur réel ni iPhone; aucune validation médicale revendiquée.

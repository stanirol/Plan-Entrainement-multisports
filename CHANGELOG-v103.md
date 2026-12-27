# v103 — Annulation directe d’un tournoi depuis Aujourd’hui

- Ajoute sur la carte « Aujourd’hui » un bouton natif accessible « Annuler ce tournoi », uniquement lorsqu’un tournoi est affiché. Il applique la même logique d’annulation que « Aucun — séance planifiée » dans le sélecteur hebdomadaire.
- L’annulation retire le choix du tournoi et sa date réelle pour le jour correspondant. Le recalcul remet la séance ordinaire prévue; les séances déjà faites ou journalisées restent préservées par la logique existante.
- Confirme les sélecteurs hebdomadaires indépendants « Aucun — séance planifiée » du samedi et du dimanche. Le samedi reste limité au tournoi simple et le dimanche au tournoi double : aucun tournoi double n’est ajouté le samedi.
- Version affichée, messages d’erreur applicatifs et cache du service worker mis à v103. Ajout de `tests/regression-v103.js`; marqueurs de version/cache des tests statiques hérités actualisés.
- Données toujours locales; aucune nouvelle permission ni connexion distante. CSP et `connect-src 'self'` inchangés. Aucun log de données de santé ajouté.

## Validation locale

- `node --check` : réussi sur tous les fichiers JavaScript du projet.
- Suite complète des tests Node (`tests/*.js`) : réussie; le contrôle statique d’accessibilité, heuristique, signale 72 contrôles sans nom accessible statiquement.
- `unzip -t` : réussi; CSP statique comparée à v102 dans `index.html` et `_headers`, `connect-src 'self'` inchangé.

Limite : pas de test navigateur réel ni sur iPhone.

# v101 — Enregistrement explicite des dates de tournoi

- Tournois de badminton : ajout du bouton « Enregistrer » dans les réglages hebdomadaires. Les dates réelles restent provisoires tant qu’elles ne sont pas enregistrées. L’enregistrement valide le samedi pour le simple et le dimanche pour le double, et vérifie que la date appartient à la semaine affichée. Un retour de confirmation accessible est affiché; une modification ultérieure est signalée comme non enregistrée.
- Vue « Aujourd’hui » : pour les séances tournoi simple/double, le champ « Kilométrage réalisé (km) » et son bouton « Effacer » sont désactivés. La saisie de durée réelle reste disponible.
- Version affichée, messages d’erreur de l’application et cache du service worker mis à v101. Tests de régression hérités ajustés au nouveau marqueur, ajout de `tests/regression-v101.js`.
- Aucune permission, dépendance ou service distant ajouté. Les données restent locales; CSP et `connect-src 'self'` conservés. Aucun contenu de journal ou donnée de santé ajouté aux logs.

## Validation locale

Résultats : `node --check` réussi sur tous les scripts JavaScript de l’archive; 21/21 scripts de test Node terminés sans échec; `unzip -t` réussi; vérification statique de la CSP dans `index.html` et `_headers`, avec `connect-src 'self'` inchangé. Le test statique d’accessibilité rapporte 72 contrôles sans nom accessible statiquement (heuristique, sans évaluation navigateur/technologie d’assistance). Inspection de code et tests locaux uniquement, sans test sur iPhone, validation de production ou médicale.

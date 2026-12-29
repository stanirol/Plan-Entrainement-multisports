# Multisport — Plan d’entraînement · v108

## Correctif des échanges de séances

- Un statut « Séance non réalisée » et sa seule raison (par exemple « Manque de temps ») ne constituent pas une séance effectuée ni des données de journal : ils ne verrouillent donc plus la date à la régénération du plan.
- Un échange explicitement demandé passe au générateur, est enregistré dans le champ existant `echanges` des réglages, et reste appliqué après rechargement et recalcul. La raison de non-réalisation reste conservée dans le journal.
- Un échange portant sur une séance faite ou réellement journalisée est refusé avec une notification visible et la sélection est réinitialisée. Le refus ne modifie pas le plan ni les données.
- Le sélecteur « Échanger avec un autre jour » est produit dans les cartes de la vue semaine (`htmlJour`/`htmlSemaine`), pas dans le panneau de rendu « Aujourd’hui ». L’onglet Aujourd’hui est une section séparée; son bouton « Voir la semaine » active explicitement l’onglet semaine. Si le sélecteur apparaît avec Aujourd’hui actif, il s’agit donc d’un contenu de la vue semaine encore présent à l’écran, pas d’un contrôle produit par la carte Aujourd’hui.

## Version, compatibilité et validation

- Version visible v108, codes d’erreur `GEN-108`, `APP-108`, `ASYNC-108`, cache service worker `plan-entrainement-v108`.
- Le format local est inchangé : les échanges restent dans `cfg.echanges`; les raisons restent dans l’entrée de journal déjà existante. Aucune permission ou service ajouté, aucune donnée de santé journalisée par ce correctif.
- CSP inchangée.
- Test comportemental `tests/regression-v108.js` : exécute le gestionnaire d’événement réel de `app.js` dans `vm` et le vrai générateur `plan.js`; vérifie les échanges pour les dates éligibles, le cas avec/sans raison, la persistance/recalcul, le motif conservé et le refus visible pour les séances faites/journalisées.

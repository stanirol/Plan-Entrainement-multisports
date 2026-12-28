# Multisport – Plan d'entraînement v106

## Modifications

- Ajout d’un bouton natif **« Annuler ce tournoi »** dans la carte de chaque tournoi affichée en vue Semaine. Son libellé accessible reprend la date; la cible mesure au moins 44 × 44 px.
- L’annulation s’applique à la date de la carte, réutilise la suppression locale du tournoi, sauvegarde le choix, régénère le plan et actualise les vues Semaine et Aujourd’hui. Un tournoi déjà réalisé, verrouillé ou consigné reste intact et un message explicite l’indique.
- Masquage du champ de kilométrage réalisé sur les cartes tournoi dans les deux vues; les données de journal éventuellement déjà saisies ne sont ni supprimées ni modifiées.
- Version d’interface, messages d’erreur et cache du service worker portés à v106. La CSP et `connect-src 'self'` restent inchangés.

## Cause constatée

La vue Semaine rend ses cartes depuis `htmlJour`, qui ne possédait aucun bouton d’annulation. Le bouton v105 se trouvait seulement dans le rendu distinct de `afficherAujourdhui`, et son gestionnaire annulait la date du jour. Le kilométrage était passé à « désactivé » dans Aujourd’hui mais restait affiché dans `htmlJour`.

## Données et tests

Aucune donnée locale n’est envoyée à distance. Le format de migration hebdomadaire hérité v104 reste géré à l’initialisation. Voir `tests/regression-v106.js` pour les assertions ajoutées.

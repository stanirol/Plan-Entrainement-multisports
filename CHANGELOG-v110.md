# v110 — Rétablissement du Bilan

- Correction d’une erreur JavaScript dans le rendu « Aujourd’hui » : le HTML lisait les listes de natation/HIIT avant leur initialisation (`ReferenceError` / zone temporelle morte). Le traitement d’initialisation s’arrêtait avant la configuration des onglets, rendant « Bilan » inaccessible.
- Les listes et autres valeurs du jour sont initialisées avant la construction du HTML. Le check-in du matin, sa confirmation explicite d’allègement et la ligne compacte d’objectif sont conservés.
- Aucune migration destructive ni modification des données existantes. CSP et permissions inchangées.
- Cache service worker : `plan-entrainement-v110`.

Validation automatisée de syntaxe et de cohérence des ressources. Chromium a été téléchargé, mais le lancement headless est bloqué par une bibliothèque système manquante (`libatk-1.0.so.0`), non installable dans ce sandbox; test navigateur non abouti.

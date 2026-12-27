# v97 — Rendu défensif du catalogue HIIT

- Le défaut rapporté (45 séances dans le résumé, liste vide sur Safari iPhone) n’a pas pu être reproduit dans le sandbox : le catalogue v96 contient 45 séances universelles, et le filtrage réel par défaut comme Rameur donne 45 séances / 15 groupes. Aucune preuve dans le code ne permet d’attribuer le symptôme à une propriété d’équipement ou à la durée.
- Le rendu navigateur et les tests utilisent maintenant les mêmes fonctions de filtrage et de génération HTML. Le résultat vide n’est affiché que si la liste filtrée est vraiment vide; les séances locales mal formées sont ignorées et une erreur de cible de repère ne peut plus interrompre le rendu de la liste.
- Version visible et cache du service worker passés à v97. CSP, portée réseau, données locales, framework et logique hors ligne inchangés.
- Ajout de `tests/regression-catalogue-hiit.js` pour le rendu non vide en filtres Tous/Rameur et le véritable état vide.

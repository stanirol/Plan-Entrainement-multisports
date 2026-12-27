# v99 — Correction défensive des tournois du week-end

- Les choix sont désormais limités à la règle attendue : tournoi simple le samedi et tournoi double le dimanche. Les valeurs anciennes ou incompatibles sont ignorées à l’application et ne comptent pas comme tournoi dans le calcul des séances intenses.
- Les tests v81 valident les formats par jour; les tests v98 ne couvrent plus les combinaisons invalides et vérifient leur rejet défensif.
- Le test de rendu du catalogue HIIT a été renommé `tests/regression-catalogue-hiit.js`, nom correspondant à son contenu.
- Messages d’erreur mis à v99; les journaux d’erreurs runtime ne transmettent pas les objets d’erreur.
- Version affichée et cache du service worker mis à v99. La CSP et `connect-src 'self'` n’ont pas changé. Français, mode hors ligne et données sur l’appareil conservés; aucune nouvelle permission ou dépendance distante ajoutée.

## Validation locale

- Tests Node : 19/19 réussis.
- Comparaison CSP/index et `_headers` avec v98 : inchangée, dont `connect-src 'self'`.
- Archive : intégrité vérifiée; aucun doublon de nom ni ancienne archive incluse.

## Limites

Vérifications locales par Node et ZIP uniquement. Aucun test dans un navigateur réel ni sur iPhone; aucune validation de production ou médicale.

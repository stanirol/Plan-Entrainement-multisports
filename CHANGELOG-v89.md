# Multisport v89 — retrait du chrono récent et des allures calculées

## Changements
- Retrait du champ « Chrono récent » et de la distance de référence des réglages.
- Suppression des calculs d’allure (Riegel) dans la génération courante des plans et des messages d’avertissement sur chrono invalide. Un chrono ancien invalide n’empêche pas l’import ou l’ouverture d’une sauvegarde.
- Les clés chrono historiques ne sont pas supprimées des profils/sauvegardes; elles restent tolérées à l’import pour compatibilité.
- Pour un plan nommé ancien qui contient encore le plan et ses réglages, migration à l’ouverture des seuls repères qui y étaient affichés, puis présentation de ces valeurs archivées par date/type. Les nouveaux plans n’héritent pas de ces repères.
- L’onboarding et le parcours de première configuration n’ont pas été modifiés.
- Cache de service worker passé à v89.

## Vérifications
- Couverture ajoutée dans `tests/regression-v89.js` : retrait UI/calcul/avertissement, compatibilité chrono invalide, repères préservés des séances historiques et absence d’allure sur nouveau plan.

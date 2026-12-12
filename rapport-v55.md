# Rapport v55 — plan d’entraînement

**Résultat : terminé.**

## Modifications
- À chaque ouverture de `openLog()`, le sélecteur `#hiit-log-protocole` est reconstruit avec le catalogue et les protocoles personnalisés disponibles à cet instant, regroupés par sport, en conservant l’option « Séance libre / autre » en premier.
- Le protocole présélectionné transmis à `openLog(date, protocole)` est sélectionné et son changement est propagé; les parcours par clic transmettent le protocole choisi.
- Version du cache du service worker portée à `plan-entrainement-v55`.

## Validation
- `node --check` réussi sur les fichiers JavaScript du projet, y compris la fonction Netlify.
- Tests réussis : `test_v42.js`, `test_v44.js`, `test_v47.js`, `test_v48.js`, `test_v49.js`, `test_v50.js`, `test_v51.js`, `test_v52.js`, `test_v53.js`, `test_v54.js` et `test_v55.js`.
- Les entrées de précache déclarées dans `sw.js` ont été contrôlées sur disque.
- Archive créée et validée avec `unzip -t`.

## Limites
Aucun navigateur réel ni iPhone/Safari n’a été utilisé. Les tests automatisés et contrôles statiques ne valident pas le rendu visuel, les interactions ni l’installation/service worker sur un appareil réel.

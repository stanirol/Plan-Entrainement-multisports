# Rapport v57 — fiabilisation du catalogue HIIT

## Changements
- `hiit.js` : remplacé les deux accès `catalogue.at(-1)` par une variable issue de `catalogue[catalogue.length - 1]`, compatible avec les navigateurs sans `Array.prototype.at`.
- `hiit.js` : rendu immédiat des sélecteurs HIIT au chargement du module, tout en gardant l’initialisation DOM-ready et les mises à jour lors des filtres, du changement d’onglet et des événements de profil. Le sélecteur catalogue est maintenant alimenté même si son conteneur de liste est absent; les protocoles personnalisés du profil restent inclus.
- `sw.js` : cache actif versionné `plan-entrainement-v57`. Assertions de cache actualisées dans `test_v48.js`, `test_v49.js`, `test_v50.js`, `test_v52.js` à `test_v56.js`.
- `test_v57.js` : contrôle statique et simulation du module sans `Array.at`, avec vérification du sélecteur initial, des filtres, des événements profil, du cache et des contraintes CSP/IDs.

`openLog()` et sa fenêtre de journal n’ont pas été modifiés. Les options des 3 sports (45 protocoles catalogue) y restent intactes. Aucun script/style inline ni attribut `style` n’a été ajouté; les identifiants du sélecteur de catalogue restent distincts de `#hiit-log-protocole`.

## Validation
- `node --check` réussi pour tous les fichiers JavaScript, dont `hiit.js`, `sw.js` et `test_v57.js`.
- Tests disponibles réussis : v42, v44, v47 à v57 (sans navigateur).
- Aucun `.at(` dans `hiit.js` ni dans les scripts JavaScript de production. Les seules occurrences restantes sont dans `test_v47.js`, `test_v48.js` et `test_v50.js` (code de test Node, non livré/exécuté comme script de l’application).
- Archive v57 contrôlée avec `unzip -t`.

## Limite
Aucun test dans un navigateur réel ni sur iPhone/Safari réel n’a été effectué. La compatibilité sans `Array.prototype.at` et le rendu du sélecteur ont été vérifiés par test automatisé avec DOM simulé.

# Rapport v57 — plan d’entraînement

## Changements
- `hiit.js` : remplacé les accès `Array.prototype.at()` par indexation avec garde; conversion du plafond en minutes en secondes via `filtrerDuree`; l’initialisation s’exécute immédiatement si le DOM est déjà interactif/terminé, sinon attend `DOMContentLoaded`; le catalogue est relancé au clic sur l’onglet HIIT. Les événements de chargement/mise à jour du profil provoquent également le rendu. Le remplissage du select journal conserve les 45 séances + le choix libre.
- `sw.js` : cache nommé exactement `plan-entrainement-v57`; précache conservé et vérifié.
- Tests v48, v47 et v50 ajustés pour ne plus utiliser `.at()`; assertions de version v48-v52 acceptent v57. `test_v52.js` précise l’état `loading` du DOM dans son scénario qui appelle ensuite explicitement l’ouverture de dialogue. Ajout de `test_v57.js` couvrant l’absence d’usages interdits, le filtre à 90 minutes, le select et l’initialisation avec `readyState='complete'`.

## Tests et contrôles
- Réussis : `node --check` sur les 22 fichiers JavaScript.
- Réussis : `test_v42.js`, `test_v44.js`, `test_v47.js`, `test_v48.js`, `test_v49.js`, `test_v50.js`, `test_v51.js`, `test_v52.js` et `test_v57.js`.
- Test v57 : le filtre à 90 min conserve 45 séances; le select du journal contient 45 options catalogue plus « Séance libre / autre » (46 choix au total); l’initialisation en `readyState='complete'` rend la liste.
- Contrôles statiques : 212 IDs HTML uniques; références HTML locales valides; 20 chemins précachés présents et 12 scripts HTML précachés; pas de balise script/style inline ni d’attribut `style` inline; aucun `.at(` dans les fichiers JavaScript.
- Archive : `unzip -t` validé.

## Limites
Aucun test navigateur graphique, appareil iPhone/Safari, publication Netlify ou expérience hors ligne réelle n’a été effectué. Les tests HIIT UI utilisent un DOM minimal simulé, pas un navigateur complet.

# Rapport de livraison — plan-entrainement-v59

## Modifications
- Ajout de `silhouettes.js`, module IIFE sans dépendance, avec SVG vectoriels dessinés localement et lookup défensif. Huit postures sont associées aux identifiants d’étirement. Six exercices de zone `core` de `exercices.js` sont illustrés : planche, planche latérale, dead bug, bird dog, superman et crunch.
- Les illustrations s’affichent dans l’écran de guidage des étirements, la liste d’exercices de la séance et le minuteur. Les SVG portent `aria-hidden="true"`; le rendu reste omis si aucun lookup n’aboutit. Les styles sont définis uniquement dans `style.css`; les SVG n’ont ni attribut `style`, ni `<style>`, ni script ou référence externe.
- Script local ajouté dans `index.html`; précache du Service Worker incluant `silhouettes.js`; cache renommé `plan-entrainement-v59`. Les tests disponibles `test_v42.js`, `test_v44.js`, `test_v47.js` à `test_v59.js` sont fournis. Les assertions de version de cache ont été adaptées à v59. Le test v58 comparait `openLog` à une ancienne fixture v57 non équivalente; cette comparaison a été remplacée par des assertions sur le comportement conservé et le nombre de protocoles HIIT.
- `hiit.js` est resté byte-identique à la source v58. Pas de modification de catalogue/alias HIIT, de `#hiit-log-protocole` ou de `#auj-hiit-protocole`; ainsi que `openLog`.

## Vérifications effectuées
- `node --check` réussi sur tous les fichiers JavaScript du projet et tests.
- Réussis : v42, v44, v47, v48, v49, v50, v51, v52, v53, v54, v55, v56, v57, v58 et v59.
- Test v59 : 8 étirements et tous les exercices de zone `core` (6) résolvent vers une chaîne SVG non vide; absence de correspondance testée pour transition et exercice non concerné; module chargé et précaché; ids HTML uniques; aucune utilisation de `.at(` ou style/script inline.
- Vérification additionnelle : 14 SVG analysables en XML; 216 identifiants HTML tous uniques; aucune référence locale HTML manquante; 20 entrées de précache présentes; aucune utilisation de `.at(` dans les scripts. `unzip -t` et présence d’`index.html` à la racine validés pour l’archive.

## Non testé / limites
- Aucun test navigateur ou iPhone effectué. L’inspection visuelle du rendu réel n’est donc pas confirmée.

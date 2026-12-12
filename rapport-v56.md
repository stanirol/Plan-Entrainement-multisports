# Rapport v56 — catalogue HIIT

**Résultat : terminé.**

## Diagnostic et corrections
- Le module `#vue-hiit` était masqué tant que l’option de programmation HIIT n’était pas activée, bien que le catalogue soit conçu comme autonome; aucune navigation dédiée ne permettait non plus de l’ouvrir depuis les onglets. Le catalogue semblait ainsi absent pour les profils où HIIT était désactivé.
- `bind()` quittait toute initialisation lorsque `#hiit-liste` était absent, avant même le rendu des cartes d’accès autonomes. Les événements de chargement/mise à jour de profil ne rafraîchissaient les cartes que lorsque cette liste était présente.
- Le catalogue est désormais indépendant du réglage de programmation, une entrée HIIT est ajoutée à la navigation, l’initialisation des cartes précède le garde de la liste principale et les mises à jour de profil rafraîchissent les cartes systématiquement. Le changement d’onglet HIIT actualise également le rendu.
- `openLog()` utilise les personnalisations du profil actif comme source de vérité (et non une union de données potentiellement périmées d’autres profils), tout en gardant le catalogue local et la sélection préalable.
- Cache du service worker mis à `plan-entrainement-v56`; assertions de cache des tests v47–v55 actualisées. Ajout de `test_v56.js`.

## Validation
- `node --check` réussi sur tous les fichiers JavaScript, y compris `netlify/functions/calendrier.js`.
- Tests réussis : `test_v42.js`, `test_v44.js`, `test_v47.js`, `test_v48.js`, `test_v49.js`, `test_v50.js`, `test_v51.js`, `test_v52.js`, `test_v53.js`, `test_v54.js`, `test_v55.js` et `test_v56.js`.
- Contrôles : 214 IDs HTML uniques; références locales et 20 ressources de précache présentes; CSP `script-src 'self'` et absence de scripts/styles inline confirmées.
- Archive contrôlée avec `unzip -t`.

## Limites
Pas de navigateur réel ni de test iPhone/Safari. Les parcours initiaux, profil, onglet et modal sont vérifiés par tests automatisés/statique, sans validation visuelle ni test d’installation réelle du service worker.
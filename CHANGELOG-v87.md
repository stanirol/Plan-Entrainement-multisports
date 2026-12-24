# Multisport v87 — objectifs de course libres et progressifs

## Correctif de suivi (24 décembre 2026)
- Validation du D+ trail : maximum de 150 m/km (donc 1 500 m pour un 10 km). Le formulaire affiche un message explicite et rejette l’enregistrement au-delà de cette limite; les données historiques ne sont pas réécrites. Pour le calcul du plan uniquement, les données déjà présentes sont plafonnées sans modifier la configuration sauvegardée.
- Sorties longues des objectifs 1–10 km plafonnées à 7,5 minutes par kilomètre d’objectif, avec un plancher de 30 minutes pour les plus courtes; une forte valeur D+ ne transforme plus un objectif court en ultra.
- CSP stricte conservée; aucun changement de `openLog()`.

## Changements
- Distance de course réglable de 1 à 180 km (décimales incluses), type Route/Trail et D+ optionnel entier (0 à 30 000 m). Les anciens objectifs et réglages v86, dont l’expérience ultra, restent reconnus.
- Génération basée sur une échelle continue distance + D+/100 pour adapter le niveau de préparation conseillé et la progression des sorties longues. Le D+ n’est jamais estimé lorsqu’il manque.
- Spécificités Route (travail d’allure), Trail (côtes, puissance, marche en montée et descentes contrôlées), ravitaillement d’efforts longs, récupération et affûtage gradué selon l’objectif.
- Pour les objectifs >90 km : semaine de week-end fractionné, durée longue plafonnée, progression limitée par le volume de référence, avertissements lorsque délai/volume/expérience paraissent faibles. Les sorties enregistrées, protections douleur et consignes prudentes sont conservées.
- CSP stricte et mode local conservés; cache du service worker passé à v87. `openLog()` n’a pas été modifié.

## Validation
- Toutes les suites présentes dans l’archive exécutées : v76, v78, v80–v87, plus le contrôle statique d’accessibilité. Les fichiers de régression v77 et v79 ne sont pas fournis dans l’archive.
- Suite `tests/regression-v87.js` étendue : limite D+ par km, absence de mutation de l’entrée, sorties longues d’objectifs courts, CSP et cache. Tests de syntaxe JavaScript exécutés.
- Balayage distances 1, 5, 10, 21,1, 42,2, 80, 100 et 180 km; Route/Trail, D+ nul/12 000 m, calendriers courts et longs. Contrôles : valeurs finies, progression de durée, repos, affûtage, séances spécifiques et absence de D+ inventé.

## Limites
- Le ratio de 150 m/km est une validation de plausibilité simple, pas une mesure du terrain; courses exceptionnellement raides au-delà doivent être réduites pour l’usage de cet outil.
- Les volumes restent des propositions indicatives. La progression ultra historique v86 reste une heuristique dédiée; les volumes affichés reflètent les séances générées et ne constituent pas une prescription médicale.
- Pas de test navigateur/iPhone réalisé. Le plafond de D+ accepté dans le formulaire est fixé à 30 000 m.

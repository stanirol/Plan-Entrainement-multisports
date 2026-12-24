# Multisport v88 — réglages simplifiés et progression cohérente

## Changements
- Retrait de « Expérience ultra », « Plus longue course terminée » et « Volume récent moyen » des réglages. Les clés sauvegardées v87 restent acceptées mais sont ignorées; aucune donnée historique n'est réécrite. Le volume réel récent est estimé depuis le journal, et une sortie longue récente sert d'ancrage de progression.
- Le champ D+ reste disponible pour un trail et accepte 0 (plat); distance, type et date restent réglables.
- Suppression du chemin ultra séparé et de la dépendance aux cases d'expérience. Les plans suivent désormais le même calcul continu distance+D+, rampes, semaines allégées et affûtage; les séances réalisées avec saisies restent protégées.
- Progression des longues distances remaniée pour une hausse vers un niveau cible adapté à la distance, sans le plafond court antérieur. Aucune séance longue passée n'est écrasée.
- Cache de service worker passé à v88. CSP stricte conservée et `openLog()` inchangé.

## Champs supprimés exactement
1. Case « J’ai déjà terminé un ultra-trail (60 km ou plus) » (`ultraExperience`).
2. « Plus longue course terminée (km) » (`experienceKm`).
3. « Volume récent moyen (km/semaine) » (`weeklyKm`).

## Régressions / limites
- La migration/import de sauvegarde du 22 décembre est testée au niveau des structures et des séances journalisées dans `tests/regression-v88.js`; ce JSON n'est pas inclus dans l'archive.
- Le test Chromium Playwright n'a pas pu démarrer: la bibliothèque système `libatk-1.0.so.0` manque et l'installation des dépendances système exige des privilèges indisponibles. Par conséquent le bug d'interface save/edit ne peut pas être attribué à une cause observée avec certitude; ne pas présenter une hypothèse comme diagnostic établi.
- iPhone/Safari et service worker en production Netlify non testés.
- Le plan demeure indicatif. Sans déclarer l'expérience passée, l'app ne peut plus distinguer un finisher 90 km d'un débutant: niveau + journal et prudence sont les seuls signaux. Une longue récente mesure la durée, pas l'expérience ni le dénivelé réellement toléré.

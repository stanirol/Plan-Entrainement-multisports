# v92 — préparation trail longue distance

## Modifications
- Ajout d’un profil générique de progression trail, indexé sur la durée du cycle et la distance/D+ configurés (aucune date de course intégrée en dur). Quatre sorties course sont visées les semaines normales; les séances de badminton configurées sont une charge intense de 2 h 30 chacune. Des séances de côtes sont prescrites lorsque l’espacement avec le badminton le permet; marche active, descentes contrôlées et conseils de renforcement/croisé sont intégrés.
- Plafonds réglables : longue dominicale 240 min par défaut; footing de semaine 60 min, modifiable jusqu’à 90 min. La dernière semaine est allégée avant course. Référence d’entraînement présentée comme heuristique à adapter selon terrain, récupération et tolérance.
- Aperçu du recalcul avec raison et comparaison du temps de course, sortie longue et D+; accepter enregistre les réglages, refuser conserve le plan existant. Les séances terminées/saisies restent verrouillées; douleur ou séance manquée déclenche une proposition prudente sans rattrapage.
- Mise à jour des erreurs visibles, des tests de régression et du cache PWA vers v92. CSP stricte sans style inline.

## Écart entre le profil demandé et la génération mesurée
Essai réalisé avec la sauvegarde fournie, 80 km, 2 800 m D+, course le 20 mars 2027, début le 28 décembre 2026, 12 semaines, 4 courses demandées, plafond long 4 h et plafond semaine 60 min. Minutes: course hebdomadaire; longue; D+ total prévu par le moteur.

| Semaine (lundi) | Course | Longue | D+ | Repère d’allègement |
|---|---:|---:|---:|---|
| 28 déc. | 3 h 00 | 1 h 45 | 700 m | — |
| 4 janv. | 3 h 15 | 2 h 00 | 850 m | — |
| 11 janv. | 3 h 30 | 2 h 15 | 900 m | — |
| 18 janv. | 3 h 00 | 1 h 45 | 700 m | allégée |
| 25 janv. | 3 h 45 | 2 h 30 | 1 000 m | — |
| 1 févr. | 4 h 00 | 2 h 45 | 1 100 m | — |
| 8 févr. | 4 h 15 | 3 h 00 | 1 250 m | — |
| 15 févr. | 3 h 30 | 2 h 15 | 900 m | allégée |
| 22 févr. | 4 h 45 | 3 h 20 | 1 450 m | — |
| 1 mars | 4 h 00 | 2 h 30 | 1 150 m | affûtage |
| 8 mars | 2 h 45 | 1 h 30 | 700 m | affûtage |
| 15 mars | 1 h 00 | aucune | 0 m | semaine de course (course le vendredi 20) |

Les temps et longues correspondent aux valeurs demandées. Le D+ est un repère estimé: varie de la fourchette demandée certaines semaines (notamment 28 décembre, 11 janvier, 1 février, 8 février, 15 février et 1 mars), et monte volontairement à 1 450 m le 22 février. Les repères sont arrondis à 50 m. La dernière semaine réduit le D+ de course à zéro; le jour de course reste à la date configurée. Le profil de référence vise une montée prudente depuis 30 km/400 m par semaine et une longue récente de 17 km, mais la génération se fait en temps plutôt qu’en kilomètres et ne constitue pas une évaluation médicale.

## Vérifications / limites
- Le tableau ci-dessus est celui du moteur avec les choix badminton hebdomadaires non explicités dans la fixture des semaines à venir (donc badminton = aucun ces semaines). Quand le badminton est ajouté via le sélecteur hebdomadaire, il est compté comme 150 min; la séance intense de course proche est supprimée et le nombre réel de sorties peut tomber sous 4, ce qui est signalé par l’interface. Les côtes ne sont pas garanties dans les semaines où elles seraient trop rapprochées du badminton.
- Le test d’alimentation cible maintenant `plan.js` (prescription longue générée), et un test spécifique vérifie les 150 min de badminton.
- Tests Node automatisés inclus dans `tests/`; fixture basée sur le JSON de sauvegarde fourni, y compris journal et profils.
- Tests statiques de génération, limites, semaine dominicale, conservation des séances consignées, adaptation douleur/manquée et CSP.
- Non vérifié : exécution réelle dans navigateur/headless mobile (Playwright/Puppeteer non installés), parcours DOM bout-en-bout des boutons accepter/refuser, installation PWA hors ligne sur appareil. Ces deux actions sont contrôlées statiquement et par les fonctions de génération, pas par clics dans un navigateur.
- Le plan reste indicatif, particulièrement à 50 ans et pour un trail de 80 km; en cas de douleur, fatigue persistante ou doute médical, interrompre/adapter et consulter un professionnel.

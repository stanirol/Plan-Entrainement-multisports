# Changements — v91

## Correctifs et améliorations
- Génération sur mobile : la fermeture de « Réglages » ne masque plus le plan généré. Après le rendu, la page défile vers le plan via `requestAnimationFrame`; un message de succès reste affiché. Les erreurs exposent le code `GEN-91`, la version et le message, et l’état occupé du bouton est toujours réinitialisé.
- Fréquence de course 4 : une quatrième course facile peut utiliser un jour de repos sélectionné si aucun emplacement secondaire sûr n’est disponible, sans toucher aux séances verrouillées, ni créer de course accolée en semaine. Le samedi peut accueillir le footing avant la longue dominicale.
- Conservation : le journal et les séances déjà faites/consignées restent conservés à la régénération; l’adaptation à une douleur ou à une séance manquée réduit/assouplit les séances à venir plutôt que de déplacer les kilomètres manqués.
- Version visible v91 et cache du service worker `plan-entrainement-v91`.

## Vérification du plan de référence
Génération du 25 décembre 2026 depuis la sauvegarde fournie, objectif trail 80 km le 20 mars 2027, début 28 décembre (12 semaines), profil intermédiaire, 4 sorties demandées, badminton jeudi hebdomadaire, environ 30 km/semaine consignés. Le journal contient des séances verrouillées jusqu’au 20 décembre; le D+ non renseigné a été traité comme 0. Durées et volumes ci-dessous sont ceux du moteur, arrondis à la minute, pas des prescriptions médicales.

| Semaine (lundi) | Phase | Course | Longue dimanche | Volume course estimé |
|---|---|---:|---:|---:|
| 28 déc. 2026 | Charge | 4 | 1 h 41 | 179 min |
| 4 janv. 2027 | Charge | 4 | 1 h 52 | 189 min |
| 11 janv. 2027 | Charge | 4 | 2 h 06 | 206 min |
| 18 janv. 2027 | Allégée | 3 | 1 h 45 | 161 min |
| 25 janv. 2027 | Charge | 4 | 2 h 21 | 223 min |
| 1 févr. 2027 | Charge | 4 | 2 h 37 | 236 min |
| 8 févr. 2027 | Charge | 4 | 2 h 44 | 246 min |
| 15 févr. 2027 | Allégée | 3 | 2 h 02 | 178 min |
| 22 févr. 2027 | Charge | 4 | 2 h 44 | 246 min |
| 1 mars 2027 | Affûtage | 4 | 1 h 48 | 183 min |
| 8 mars 2027 | Affûtage | 4 | 11 min (endurance; longue réduite) | 65 min |
| 15 mars 2027 | Affûtage/course | 3 | 0 min (repos; course samedi 20 mars) | 24 min |

## Limites observées
- La demande de 4 courses s’applique aux semaines ordinaires : elle est réduite volontairement en semaines allégées, en affûtage/course, ou lorsqu’un calendrier déjà consigné verrouille les jours (ex. semaine du 7 décembre dans le journal). L’interface prévient lorsque la fréquence effective diverge.
- Le volume en minutes est dérivé par l’heuristique du générateur, pas converti depuis des kilomètres individuels exacts. « ~30 km/semaine » du journal est un historique indicatif, non un plafond de sécurité validé.
- Le générateur ne peut garantir l’aptitude à un ultra. Longues sorties, badminton et quatre courses peuvent être exigeants; douleur persistante, fatigue inhabituelle ou préparation courte justifient une réduction et un avis professionnel. Le test moteur ne remplace pas un essai réel sur iPhone.
- `confirm()` reste utilisé uniquement avant une séance intense et un export de calendrier; un refus interrompt explicitement l’action, aucun ne contrôle la génération du plan.

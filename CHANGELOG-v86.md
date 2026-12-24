# Multisport v86 — progression ultra facultative

## Changements
- Ajout d’une progression spécialisée facultative pour un trail de 80 km, réservée aux coureurs indiquant une expérience terminée d’au moins 60 km et leur plus longue distance réalisée.
- Réglages optionnels pour cette expérience et le volume hebdomadaire récent; à défaut, le volume récent est estimé à partir du journal sans inclure les séances futures.
- Adaptation des semaines de progression, allégées et d’affûtage, avec limite de hausse indicative de 10 % par semaine à partir du volume de référence. Les séances déjà effectuées/verrouillées restent préservées.
- Ajout de repères de randonnée en montée et de ravitaillement progressif (environ 30 g de glucides/h), sans inventer le D+ lorsque le dénivelé de course n’est pas renseigné.
- Interface sans attributs événementiels en ligne, CSP stricte conservée; cache du service worker versionné v86. Le flux `openLog()` n’est pas modifié.

## Validation
La simulation sur la sauvegarde privée (expérience ultra de 90 km) donne 37,5 km et une sortie longue de 1 h 30 la semaine du 8 mars 2027, puis 12,5 km la semaine du 15 mars. Les tests de régression et contrôles statiques sont exécutés; la sauvegarde privée elle-même n’est pas intégrée à l’archive.

## Limites connues
- Les volumes et durées proposés restent des repères indicatifs, à ajuster selon la récupération, la forme et les contraintes personnelles; ils ne remplacent pas un avis médical ou un encadrement d’entraînement.
- Le D+ et les conditions de terrain ne sont pas déduits lorsqu’ils ne sont pas renseignés; la qualité des estimations dépend des données d’entraînement disponibles.

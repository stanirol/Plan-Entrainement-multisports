# v109 — Check-in du matin et allègement ponctuel

- Le bloc « Aujourd’hui » reprend la question de forme existante sans doublon et regroupe trois choix de forme, le sommeil et la douleur. Les réponses du jour sont conservées localement dans le stockage existant, protégées par le coffre facultatif et incluses dans les profils/exports/sauvegardes locaux.
- Fatigue, mauvaise nuit ou douleur permettent de proposer un allègement ponctuel. Rien n’est modifié avant confirmation explicite. Une séance ordinaire est réduite en durée; un tournoi est remplacé par du repos ce jour-là. Le changement est annulable et motivé par un court texte. Les séances faites, non réalisées, journalisées ou verrouillées ne sont pas modifiées; le statut « Aucun » des autres jours et le journal restent intacts.
- Ajout de la ligne compacte « Mon objectif » lorsque la course du plan n’est pas déjà achevée/présente.
- Texte de prudence non diagnostique, styles mobile et sombre. Aucune permission ou connexion externe ajoutée; CSP `connect-src 'self'` inchangée.
- Cache service worker : `plan-entrainement-v109`.

Validation : syntaxe Node sur tous les fichiers JavaScript; contrôles statiques des flux, du stockage, du verrouillage, de la CSP, des références de cache et des styles. Aucun navigateur headless disponible dans le sandbox : pas de test navigateur interactif/hors ligne, ni de validation iPhone.

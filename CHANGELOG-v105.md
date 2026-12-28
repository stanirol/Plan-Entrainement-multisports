# v105 — Tournois de badminton à date libre

- Suppression du choix samedi/dimanche et des contraintes de calendrier associées. Chaque semaine permet d’enregistrer un tournoi à toute date valide, en **Simple** ou **Double**, avec une durée par défaut de **150 min** modifiable (15–600 min).
- Les tournois enregistrés sont indexés par date locale `YYYY-MM-DD` et remplacent la séance planifiée à cette date. La limite préexistante de charge intense est vérifiée pour la fenêtre glissante de 7 jours.
- Le bouton accessible « Annuler ce tournoi » supprime l’événement daté, puis la génération rétablit la séance prévue. Les séances déjà faites ou journalisées restent verrouillées et le journal n’est pas supprimé.
- Migration locale silencieuse des anciens choix v104 vers des événements par date, sans ajouter de stockage distant. Mode hors ligne, CSP, `connect-src 'self'`, permissions, comptes/synchronisation et journalisation restent inchangés.
- Correction du test hérité `regression-v98.js` et adaptation des tests statiques qui attendaient le modèle précédent; ajout de `regression-v105.js`.

## Validation locale

- `node --check` sur tous les JavaScript livrés : réussi.
- `tests/*.js` : 24/24 réussis.
- Comparaison CSP avec v104 dans `index.html` et `_headers` : identique dans les deux fichiers; `connect-src 'self'` présent.
- Archive créée; contrôle `unzip -t` réussi après assemblage.

Limites : tests statiques/moteur Node uniquement; pas de validation dans un navigateur réel, sur iPhone, en production ou médicale.

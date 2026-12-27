# v98 — Tournois de badminton le week-end

- Ajout d’options indépendantes par semaine : le samedi comme le dimanche, choix entre aucun tournoi, tournoi simple ou tournoi double. Chaque tournoi remplace la séance prévue du jour, y compris la sortie longue prévue le dimanche.
- Durée initiale de 90 minutes, modifiable à chaque jour de tournoi (15 à 600 minutes). Les choix et durées sont gardés localement et inclus dans les instantanés de profil.
- Les tournois sont classés comme séances très intenses. Lorsqu’un choix ferait dépasser deux séances intenses dans la fenêtre glissante de sept jours, l’application demande confirmation explicite avant de l’enregistrer; la limite n’est pas un blocage.
- Textes de santé recentrés sur l’adaptation de l’effort et le conseil d’un professionnel qualifié si des douleurs ou signes persistent, s’aggravent ou sont inhabituels. Aucun diagnostic ni bénéfice médical n’est affirmé.
- Version affichée et cache du service worker mis à v98. Français, fonctionnement hors ligne, stockage sur l’appareil et politique de sécurité existante conservés; aucune nouvelle permission ni service distant ajouté.

## Limites de validation

Non testé dans un navigateur réel ni sur iPhone. Non validé pour la production ni sur le plan médical. Les tests exécutés sont des vérifications JavaScript/Node et ZIP locales uniquement.

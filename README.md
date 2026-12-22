# Multisport – Plan d’entraînement (version 76)

Application web progressive locale, sans compte, dépendance npm ni serveur applicatif. Plans, profils, journaux et données de santé/douleur/performance sont stockés dans le `localStorage` du navigateur, en clair et séparément par profil. Aucun chiffrement au repos : évitez les appareils partagés/non verrouillés.

Les sauvegardes JSON et codes de partage sont en clair; utilisez l’export chiffré AES-GCM, choisissez un mot de passe unique et conservez-le séparément (il n’est pas récupérable). Effacer les données supprime toutes les clés `localStorage` de l’origine. Le calendrier est exporté en fichier `.ics` local; les abonnements URL contenant des données sont désactivés.

Le stockage peut être effacé par le navigateur, non synchronisé et non garanti durable. L’application n’est pas un dispositif médical et ne pose aucun diagnostic. Adaptez l’effort à votre santé; consultez un professionnel qualifié si une douleur persiste/s’aggrave ou en cas de signe inhabituel.

Déploiement statique possible sur Netlify (CSP dans `_headers`, `netlify/functions/calendrier.js` ferme les anciennes URLs). Tests sans dépendances : `node tests/regression-v76.js`.

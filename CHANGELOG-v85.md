# Multisport v85 — expérimental

**Statut : version expérimentale. Non testée dans un navigateur ni sur iPhone/iPad.**

## Changements
- Le badminton est désormais désactivé par défaut dans le formulaire et lors de la normalisation d’un réglage absent/invalide ; aucun badminton n’est hérité silencieusement.
- Les préférences d’interface et d’onboarding utilisent des helpers de stockage local qui gèrent les erreurs d’accès/écriture.
- Suppression de `remplirProtocolesHiitLog()`, inutilisée ; la construction du sélecteur et le comportement de `openLog()` restent inchangés.
- Ajout d’un avertissement visible demandant l’arrêt immédiat de l’exercice et une aide médicale urgente en cas de douleur thoracique, malaise/évanouissement, palpitations ou essoufflement anormal.
- Affûtage route : semi-marathon sur deux semaines et marathon sur trois semaines, avec réduction progressive des facteurs de volume (semi : 85 %, 70 % ; marathon : 85 %, 70 %, 55 % dans les semaines d’affûtage, par rapport au facteur prévu avant affûtage). Le taper trail conserve ses trois dernières semaines à 70 % ; les autres distances route conservent l’affûtage d’une semaine.
- Version de cache du service worker portée à v85. Aucun nouveau fichier applicatif n’a été ajouté à la liste de pré-cache.

## Validation locale
Le test `tests/regression-v85.js` couvre les régressions liées aux changements v85. Les tests de régression disponibles v76, v78, v80, v81, v82, v83 et v84 sont conservés.

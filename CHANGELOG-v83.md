# Multisport – Plan d'entraînement v83

## Corrections vérifiées

- Les écritures différées de `localStorage` ne sont plus perdues en cas d'échec partiel : l'écriture fautive et les suivantes restent en attente et peuvent être retentées; les écritures réussies avant l'échec ne sont pas répétées.
- La préférence de vue utilise `multisportVueSimplifieeV1` de façon cohérente avec l'interface. Une valeur booléenne existante de `multisportVueSimpleV1` est migrée si la nouvelle clé n'existe pas; la clé canonique prévaut si les deux existent. Les deux clés sont reconnues par sauvegarde, coffre et purge.
- La zone d'abonnement calendrier demeure cachée tant que l'endpoint n'annonce pas un service réellement disponible; le handler actuel répond 503 sans magasin de jetons configuré. L'export local `.ics` reste disponible.
- Cache de service worker versionné en `plan-entrainement-v83`.
- Test ciblé ajouté : `tests/regression-v83.js`.

## Limites et décisions laissées ouvertes

- Le réglage général badminton (nouveau profil) est distinct du choix hebdomadaire. La génération v82 n'applique actuellement que les choix hebdomadaires enregistrés et traite une semaine non renseignée comme « Aucun ». L'interface/docs ne disent pas clairement si le réglage général doit préremplir les semaines, amorcer un héritage, ou seulement servir de valeur initiale. Aucun changement de ce contrat n'est fait sans décision produit.
- Pas de modification des règles médicales, de douleur, d'adaptation ou HIIT. Pas de réarchitecture ni de chiffrement forcé.
- Les tests sont locaux et automatisés; aucun navigateur réel, déploiement Netlify ni lecteur d'écran n'a été testé.

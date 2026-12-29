# Multisport – Plan d’entraînement · v107

## Modifications

- **Dates locales** : les semaines et fenêtres de charge sérialisent désormais des dates civiles locales plutôt que des dates UTC. Le HIIT utilise aussi la date locale pour le lundi de semaine, l’ouverture de la saisie, l’enregistrement de séance et la comparaison de progression sur 28 jours civils.
- **Douleur** : la borne des deux jours précédents est formatée en date locale, sans inclure/exclure un jour par conversion UTC.
- **Sortie longue** : l’avertissement utilise une fenêtre de 30 jours civils et ignore les dates futures. Cette conversion de dates (midi local vers millisecondes absolues) pouvait faire sortir la date limite de la fenêtre lors des changements d’heure.
- **Tournois** : le libellé d’annulation reste « Annuler ce tournoi » dans la vue semaine; les garanties v106 d’annulation, de verrouillage des séances consignées et de conservation du journal sont conservées.
- **Calendrier** : formulation mise à jour pour signaler l’indisponibilité de l’abonnement distant et recommander l’export `.ics` local.
- Version affichée, codes d’erreur et cache service worker mis à jour en v107. Le précache comprend les scripts chargés dynamiquement par l’application et ses ressources statiques locales. Icônes v106 conservées.

## Compatibilité et limites

- Aucun framework, dépendance, permission ou service distant ajouté. Les données restent sur l’appareil; la CSP, dont `connect-src 'self'`, est inchangée.
- Les horodatages ISO des exports iCalendar, sauvegardes et métadonnées représentent des instants et restent UTC; ils ne sont pas des dates calendaires.
- Les icônes téléchargées diffèrent légèrement des icônes v106 (écarts pixelisés faibles, mêmes dimensions). Aucune nouvelle intention de marque n’étant évidente, les icônes v106 sont conservées.
- Les tests automatisés et vérifications statiques ne sont pas une validation dans un navigateur, sur iPhone/iPad ou en production. Les alertes sportives ne constituent pas un avis médical.

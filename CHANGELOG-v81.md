# Multisport – Plan d'entraînement v81

## Changements

- Correction de la résolution du choix badminton par semaine : un choix hebdomadaire explicite (y compris « Aucun ») est maintenant propagé aux semaines suivantes qui n'ont pas de choix enregistré. La génération du plan utilise ce même choix résolu que celui affiché dans le sélecteur.
- Le changement du sélecteur continue d'enregistrer explicitement sa valeur sous la clé du lundi affiché.
- Les séances terminées, manquées ou comportant des données de journal restent verrouillées pendant la régénération : changer le badminton ne convertit pas une séance déjà faite ou enregistrée.
- Cache du service worker versionné en `plan-entrainement-v81`.
- Ajout de `tests/regression-v81.js` pour le non-badminton du mardi après « Aucun », l'héritage, l'accord valeur affichée/valeur utilisée et la préservation d'une séance terminée.

## Règle d'héritage

Le plan est parcouru chronologiquement à partir de sa première semaine. Si un choix hebdomadaire valide est enregistré pour une date antérieure ou égale à la première semaine affichée, ce choix le plus récent amorce l'héritage. Sinon, la première semaine utilise le réglage général. À partir de là, toute semaine sans entrée reprend le dernier choix hebdomadaire explicite rencontré; un nouveau choix explicite remplace la valeur héritée pour les semaines qui suivent. Les semaines antérieures ne sont pas modifiées rétroactivement. Les valeurs valides sont `aucun`, `mardi`, `jeudi` et `deux`.

## Vérification manuelle (5 étapes)

1. Ouvrir une semaine à venir dont le mardi est prévu badminton, choisir « Aucun » et confirmer que le mardi ne montre plus badminton.
2. Naviguer à la semaine suivante sans choix sauvegardé et confirmer que le sélecteur affiche « Aucun » et que le plan n'y place pas badminton.
3. Choisir « Jeudi » dans cette semaine, puis naviguer à la suivante non renseignée : vérifier que « Jeudi » est affiché et que la planification suit ce choix.
4. Cocher comme faite (ou renseigner le journal d'une) séance badminton, changer ensuite le choix de la semaine et confirmer que la séance terminée/enregistrée conserve son sport et ses données.
5. Recharger la PWA et vérifier que les choix hebdomadaires demeurent enregistrés et que le service worker déclare le cache v81.

## Limites de validation

Les vérifications automatisées locales sont documentées dans le rapport d'exécution. Aucun test navigateur, iPhone, Netlify ou lecteur d'écran n'a été effectué.

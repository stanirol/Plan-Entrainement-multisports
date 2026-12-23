# Changements — v82

- Le choix du badminton hebdomadaire est piloté par une source unique.
- La valeur par défaut explicite est « Aucun » ; aucun choix n’est reporté d’une semaine à l’autre.
- Aucune substitution par les Côtes n’est appliquée.
- « Non réalisée » sert uniquement au marquage : pas de rapport automatique ni d’allongement du plan.
- Seules les séances réalisées ou journalisées sont figées.
- Le comportement de `openLog` reste inchangé.
- Cache du service worker : `plan-entrainement-v82`.
- Tests : vérification de syntaxe de tous les fichiers JavaScript, régressions v80/v81/v82, 45 options de protocole dans le catalogue utilisé par `openLog`, identifiants HTML uniques et absence d’attributs `style` ou gestionnaires d’événements en ligne.

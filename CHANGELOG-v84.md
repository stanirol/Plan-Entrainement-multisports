# Plan d’entraînement v84 — expérimental

Dérivé de la copie corrigée v83; ne remplace pas les archives source. Version non déployée, non validée médicalement, sans diagnostic, prescription individuelle ou promesse de prévention.

## Changements
- Fréquence course : auto par défaut (ancienne structure conservée), 2, 3 ou 4 demandées. Les ajouts remplacent des jours compatibles, sans accroître les minutes estimées de course. Une revue QC a révélé que l’ancienne règle pouvait placer une 4e sortie le lundi juste avant une sortie intense du mardi. La règle corrigée refuse les sorties ajoutées consécutives, exclut le lundi (la semaine précédente peut être hors périmètre), et préfère générer moins de sorties plutôt que forcer une adjacency; le plan indique le résultat inférieur à la demande. Le contrôle reste une règle produit conservatrice, non une validation physiologique.
- HIIT indisponible le jour même/la veille/le lendemain des courses intenses (fractionné, seuil, côtes), longue, badminton, natation, HIIT, enchaînement trail, pliométrie, corde et autres types intenses codés. Une vérification finale couvre aussi les jonctions de semaines présentes dans le plan; les séances verrouillées sont préservées.
- Alerte dès deux jours intenses consécutifs; avertissement sur douleur et séances verrouillées; message d’erreur stockage retiré après reprise; état indisponible de calendrier distant visible, avec export `.ics` local maintenu.
- Textes de limites multisport, charge partielle, ACWR et progression d’environ 10 % : descriptions heuristiques, jamais seuils de sécurité/garanties. Pas d’équivalent badminton arbitraire.
- Cache service worker `plan-entrainement-v84`.

## Décisions vie privée
- Âge non ajouté : aucun calcul justifié ici.
- Poids non ajouté : jamais utilisé pour charge, allure, calories ou risque.
- Pas de nouveau champ forme : l’app collecte déjà forme du jour (fatigue/normal/en forme), ressenti séance, RPE et douleur. RPE/forme n’établissent aucun diagnostic. Pas de donnée sensible ajoutée ni transmise.

Les règles sportives préexistantes, protocoles HIIT, contrat badminton, adaptation clinique originale et stockage local sont préservés autant que possible. Voir `rapport-corrections-v84.md` pour le périmètre complet, limites et tests. Commandes ciblées : `node tests/regression-v84.js` et `node tests/regression-v83.js`. Les requêtes 4 sorties peuvent volontairement retomber à 3 selon la structure hebdomadaire; l’application ne certifie ni sécurité ni adéquation individuelle.

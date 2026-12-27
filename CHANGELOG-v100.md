# v100 — Dates réelles des tournois et repères cardiaques locaux

- Tournois : champ de date réelle pour chaque tournoi de badminton. Le samedi reste réservé au simple, le dimanche au double; une date doit être valide, correspondre au jour de la semaine et rester dans la semaine concernée. Les choix et dates restent locaux. Une date invalide/ancienne est écartée au profit de la date prévue par défaut.
- Profil : champ facultatif de FC max mesurée (80–240 bpm), enregistré dans les réglages locaux du profil et repris dans ses données de profil. Aucune valeur n’est estimée.
- Séances : affichage repliable de cinq zones indicatives en pourcentage de la FC max saisie, avec bornes calculées et arrondies au bpm. Elles sont présentées comme des repères, non comme des objectifs ni un avis médical.
- Textes : adaptation de l’effort et conseil de consulter un professionnel qualifié si la douleur est persistante, aggravée ou inhabituelle.
- Version d’interface et cache du service worker mis à v100. Aucun framework, compte, synchronisation, permission ou service distant ajouté. CSP conservée, dont `connect-src 'self'`; aucune donnée de santé n’est ajoutée aux logs.
- Tests : assertion du rendu tournoi corrigée pour les libellés actuels; assertions de version des tests hérités ajustées à v100. Nouveau `tests/regression-v100.js` pour dates, FC max et zones.

## Validation locale

- 19 tests JavaScript existants et le nouveau test v100 exécutés : **20/20 réussis** (incluant le test statique d’accessibilité heuristique). Régressions de génération, profils, confidentialité, calendrier, tournois et catalogue HIIT passées.
- `node --check` : `app.js` et `plan.js` valides.
- CSP vérifiée dans `index.html` et `_headers`; `connect-src 'self'` présent et conservé.
- Archive contrôlée avec `unzip -t`; elle est constituée de la version de travail v100 et inclut les tests.

## Limites

Vérifications locales Node/ZIP et inspection statique uniquement. Pas de test dans un navigateur réel ou sur iPhone; aucune validation de production, clinique ou médicale. Les plages FC sont des calculs indicatifs en pourcentages, et non une prescription individuelle.

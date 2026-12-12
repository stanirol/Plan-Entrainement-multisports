# Rapport v53 — corrections HIIT et cohérence des profils

## Modifications
- Le minuteur annule un intervalle antérieur; une acquisition Wake Lock arrivée après fermeture/fin (ou après un nouveau lancement) est immédiatement libérée. Les bips partagent un `AudioContext` et l’URL de téléchargement est révoquée après 1 seconde.
- Validation d’import: blocs non vides, `id`/`protocol_id` non vides et durée totale positive; les collisions d’identifiants/protocoles avec le catalogue, les personnalisés existants et le même import sont refusées. Déclaration `allure` et handler de fermeture du dialogue éditeur dédupliqués.
- Limite HIIT calculée sur les dates calendaires normalisées des sept derniers jours, sans compter les dates futures.
- Événement `hiit-profile-loaded` émis après restauration du journal et des réglages hebdomadaires; acceptation de proposition HIIT notifiée pour persistance immédiate.
- Enregistrement initial d’un plan inclut `hiitData`, `hiitSem`, `hiitJoursSem`; la charge sur période inclut les entrées HIIT libres; les jours adjacents au badminton sont exclus de l’éligibilité HIIT.
- Cache Service Worker `plan-entrainement-v53`; test de non-régression `test_v53.js` ajouté.

## Validation
- Tests disponibles exécutés avec succès: v42, v44, v47, v48, v49, v50, v51, v52 et v53. Les archives précédentes ne contiennent pas de tests v43, v45 ou v46.
- `node --check` réussi pour tous les fichiers JavaScript de l’archive.
- 212 identifiants HTML uniques; 16 références locales HTML présentes; 19 entrées de précache présentes; CSP vérifiée (scripts/styles externes, aucune balise/attribut inline).
- Contrôle `unzip -t` de l’archive v53 effectué avec succès.

## Limites
Aucun test dans un navigateur réel ni sur iPhone/Safari n’a été effectué; les tests automatisés ne remplacent pas cette validation.

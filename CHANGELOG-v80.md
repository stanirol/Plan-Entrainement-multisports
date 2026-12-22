# Multisport – Plan d'entraînement v80

État établi par revue du diff v78/v79 et vérifications statiques locales. Les items sont considérés faits uniquement quand le code et les assertions locales le confirment.

## Portage v79 et recommandations

- **FAIT** — Function `netlify/functions/calendrier.js` : rejette les paramètres inconnus par HTTP 400, maintient le 410 pour `data`, 503 en l'absence de magasin de jetons, 405 hors GET et l'exigence HTTPS.
- **FAIT** — Adaptation au signalement de douleur : les séances intenses de course futures concernées sont converties en endurance; volume et durée sont réduits. Un signalement un jour réduit le facteur à 0,7 au plus; deux jours calendaires consécutifs réduisent à 0,5 au plus. Avertissement accessible dans les vues séance et aujourd'hui. Les données historiques `{date, zone, intensite, note}` demeurent compatibles.
- **FAIT** — Sauvegarde complète inclut `multisportBackupEverV1`, `planEntrainementHistoriqueSeancesV1`, `planEntrainementFaites`, `multisportVueSimpleV1`; purge du coffre et solution de repli enumerent les clés d'application et préfixes de modules connus.
- **FAIT** — Onboarding précise que le stockage du navigateur est en clair par défaut et recommande une sauvegarde chiffrée avec mot de passe.
- **FAIT** — Deuxième confirmation explicite avant téléchargement/partage de l'export clair, avant sauvegarde claire, et après mot de passe avant téléchargement chiffré.
- **FAIT** — Champ fichier caché `#backup-file` dispose d'un nom accessible par `aria-label`.
- **FAIT** — Tests `regression-v76.js`, `regression-v78.js`, `accessibility-static.js` restaurés et `regression-v80.js` ajouté.
- **FAIT** — Cache service worker nommé `plan-entrainement-v80`.
- **NON FAIT** — Bouton distinct « Sauvegarde chiffrée » avec assistant de restauration pour la sauvegarde complète. Non ajouté : le flux existant chiffre un export de profil, tandis que le format de sauvegarde locale n'a pas de chemin dédié testé en chiffrement/restauration; ajouter un flux distinct sans essais d'interface et d'intégrité élargirait le risque.

### Changements volontairement écartés de v79

- L'option « Course seule » et ses modifications de configuration / masquage d'autres sports n'ont pas été portée : hors éléments explicitement demandés.
- L'affichage forcé de l'abonnement calendrier, le retrait de la sonde distante et les changements des messages d'abonnement n'ont pas été copiés; le refus sécurisé déjà présent en v78 est conservé.
- La copie de l'historique des appels de génération ajustés aux douleurs est implémentée directement et explicitement dans v80.
- Aucun code HIIT, catalogue de séance, format de profil ni contenu des séances existantes n'a été modifié intentionnellement.

## Compte `innerHTML`

Comptage effectué avec `grep -o 'innerHTML'` dans les fichiers JavaScript racine : **23 occurrences** comptées dans les fichiers `*.js` du projet avec `grep -Roh 'innerHTML' --include='*.js' . | wc -l` (inclut le code des tests). Ce nombre est une mesure textuelle, pas une vérification de sécurité.

## Vérification manuelle en 5 étapes

1. Ouvrir l'application et vérifier le texte d'onboarding sur le stockage en clair et la recommandation de sauvegarde chiffrée.
2. Créer un plan, signaler une douleur sur une journée future comportant une séance intense : vérifier l'allègement, le remplacement et l'avertissement.
3. Ajouter un signalement le jour calendaire suivant : vérifier la réduction plus forte et l'avertissement de volume réduit; vérifier qu'une séance antérieure/finalisée ne change pas.
4. Tenter un export clair et un export chiffré : annuler à chacune des confirmations puis confirmer et vérifier que le fichier n'est fourni qu'après la dernière confirmation.
5. Restaurer une sauvegarde dans un profil de test, puis tester la Function avec GET sans paramètre, GET `data`, GET paramètre inconnu, POST et HTTP; contrôler respectivement 503, 410, 400, 405 et le refus HTTPS.

## Limites de validation

Les vérifications sont statiques et sous Node. Aucune validation dans un navigateur réel, sur iPhone, avec lecteur d'écran ou avec le déploiement Netlify n'a été effectuée.

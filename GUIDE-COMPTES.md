# Comptes et sauvegarde de tes plans

## 1. Créer un projet Supabase gratuit

1. Va sur [supabase.com](https://supabase.com/) et crée un compte puis un projet gratuit.
2. Dans le projet, ouvre **SQL Editor** → **New query**.
3. Copie tout le contenu du fichier `supabase.sql`, colle-le dans l'éditeur et clique sur **Run**.

## 2. Configurer l'application

1. Dans Supabase, ouvre **Project Settings** → **API** (ou **Data API** selon l'interface).
2. Copie l'URL du projet et la clé publique **anon** / **publishable** (jamais la clé `service_role`).
3. Ouvre `config.js` dans un éditeur de texte et remplace les deux chaînes vides :

```js
window.SUPABASE_URL = "https://TON-PROJET.supabase.co";
window.SUPABASE_ANON_KEY = "TA-CLE-PUBLIQUE-ANON";
```

4. Enregistre tous les fichiers, y compris `config.js`, puis dépose le contenu du dossier (ou l'archive décompressée) sur Netlify Drop.

## 3. Autoriser le retour depuis les e-mails

Dans le tableau Supabase, ouvre **Authentication** → **URL Configuration** :

- **Site URL** : l'adresse Netlify de l'application, par exemple `https://mon-plan.netlify.app`.
- **Redirect URLs** : ajoute aussi cette adresse (et, si nécessaire, `https://mon-plan.netlify.app/**`).

Enregistre. Les liens de confirmation et de réinitialisation peuvent alors revenir sur l'application.

## 4. Utiliser

Dans **Mon compte**, crée un compte avec ton adresse e-mail et un mot de passe, puis connecte-toi. Selon les réglages de confirmation d'e-mail de Supabase, il faudra confirmer l'adresse avant la première connexion. **Enregistrer ce plan** ajoute le plan et son journal à ton compte. Le dernier plan du compte se charge automatiquement après connexion.

Sans configuration Supabase ou sans réseau, l'application reste utilisable grâce aux profils locaux sur l'appareil. Ces profils n'ont pas de mot de passe et ne sont pas synchronisés : ils ne sont disponibles que dans le navigateur de cet appareil. Une sauvegarde locale n'est pas un compte en ligne.

La clé `anon`/`publishable` est prévue pour être visible côté navigateur ; la sécurité des lignes est assurée par les politiques RLS du fichier SQL. Ne publie jamais une clé `service_role`.

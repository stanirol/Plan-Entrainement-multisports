// Cache versionné pour forcer une installation complète et éviter les mélanges de versions.
const CACHE_NAME = "plan-entrainement-v124";
const PREFIX_CACHE = "plan-entrainement-";
const FICHIERS_A_CACHER = [
  "./", "./index.html", "./style.css", "./manifest.json", "./sw.js",
  "./erreurs.js", "./vault.js", "./app.js", "./hiit.js", "./hiit-builder.js", "./hiit-collapse.js", "./dashboard-week.js", "./calendar-export.js", "./crypto-partage.js", "./dashboard.js", "./comptes.js", "./exercices.js", "./etirements.js", "./plan.js", "./charge.js", "./meteo-remplacement.js",
  "./icone-180.png", "./icone-192.png", "./icone-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(FICHIERS_A_CACHER);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    // Cette suppression concerne exclusivement les anciens caches HTTP ; aucun stockage utilisateur n’est effacé.
    const noms = await caches.keys();
    await Promise.all(noms
      .filter(n => n.startsWith(PREFIX_CACHE) && n !== CACHE_NAME)
      .map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

// HTML et JavaScript : réseau d'abord, même hors ligne retour au cache.
// Les autres ressources sont servies du cache puis téléchargées si nécessaire.
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  const url = new URL(req.url);
  // L'abonnement est servi dynamiquement par Netlify Function : jamais le mettre en cache.
  if (url.pathname === "/calendrier.ics" || url.pathname.startsWith("/.netlify/functions/")) return;
  const fichier = url.pathname.split("/").pop();
  const dynamique = req.mode === "navigate" || /\.(?:html|js)$/.test(fichier);
  if (dynamique) {
    const reponse = (async () => {
      try {
        const rep = await fetch(req);
        if (rep && rep.ok) {
          const copie = rep.clone();
          await caches.open(CACHE_NAME).then(c => c.put(req, copie));
        }
        return rep;
      } catch {
        const cache = await caches.open(CACHE_NAME);
        const secours = await cache.match(req) || (req.mode === "navigate" ? await cache.match("./index.html") : null);
        return secours || new Response("Ressource indisponible hors ligne", { status: 503, statusText: "Service Unavailable" });
      }
    })();
    event.respondWith(reponse);
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const copie = await cache.match(req);
    if (copie) return copie;
    const rep = await fetch(req);
    if (rep && rep.ok) {
      const sauvegarde = rep.clone();
      await cache.put(req, sauvegarde);
    }
    return rep;
  })());
});

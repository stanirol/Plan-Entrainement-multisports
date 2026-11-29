// Change le numéro de version si tu ajoutes ou retires des fichiers
const CACHE_NAME = "plan-entrainement-v11";

const FICHIERS_A_CACHER = [
  "./", "./index.html", "./style.css", "./app.js", "./comptes.js", "./config.js", "./exercices.js", "./plan.js",
  "./manifest.json", "./icone-192.png", "./icone-512.png", "./supabase.sql", "./GUIDE-COMPTES.md"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(FICHIERS_A_CACHER)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(noms => Promise.all(
    noms.filter(n => n.startsWith("plan-entrainement-") && n !== CACHE_NAME).map(n => caches.delete(n)))));
  self.clients.claim();
});

// HTML et scripts : réseau d'abord, cache utilisé uniquement hors ligne.
self.addEventListener("fetch", event => {
  const req = event.request;
  // Les API Supabase sont toujours réseau uniquement : aucune réponse de compte n’est mise en cache.
  if (/\.supabase\.co(?:[:/]|$)/i.test(new URL(req.url).hostname + new URL(req.url).pathname)) return;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const url = new URL(req.url);
  const fichier = url.pathname.split("/").pop();
  const dynamique = req.mode === "navigate" || /\.(?:html|js)$/.test(fichier);
  if (dynamique) {
    event.respondWith(fetch(req).then(rep => {
      if (rep && rep.ok) {
        const copie = rep.clone();
        event.waitUntil(caches.open(CACHE_NAME).then(c => c.put(req, copie)));
      }
      return rep;
    }).catch(async () => {
      const cache = await caches.match(req) || (req.mode === "navigate" ? await caches.match("./index.html") : null);
      if (cache) return cache;
      return new Response("Ressource indisponible hors ligne", { status: 503, statusText: "Service Unavailable" });
    }));
    return;
  }
  event.respondWith(caches.match(req).then(cache => cache || fetch(req).then(rep => {
    if (rep && rep.ok) {
      const copie = rep.clone();
      event.waitUntil(caches.open(CACHE_NAME).then(c => c.put(req, copie)));
    }
    return rep;
  })));
});

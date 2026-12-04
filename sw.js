// Change le numéro de version si tu ajoutes ou retires des fichiers
const CACHE_NAME = "plan-entrainement-v21";

const FICHIERS_A_CACHER = [
  "./", "./index.html", "./style.css", "./manifest.json", "./sw.js",
  "./app.js", "./comptes.js", "./exercices.js", "./etirements.js", "./plan.js", "./icone-180.png", "./icone-192.png", "./icone-512.png"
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

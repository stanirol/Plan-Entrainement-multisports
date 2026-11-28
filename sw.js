// Change le numéro de version si tu ajoutes ou retires des fichiers
const CACHE_NAME = "plan-entrainement-v4";

const FICHIERS_A_CACHER = [
  "./", "./index.html", "./style.css", "./app.js", "./exercices.js", "./plan.js",
  "./manifest.json", "./icone-192.png", "./icone-512.png"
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

// Réseau d'abord (mises à jour visibles), cache si hors ligne
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    fetch(req).then(rep => {
      if (rep.ok) {
        const copie = rep.clone();
        event.waitUntil(caches.open(CACHE_NAME).then(c => c.put(req, copie)));
      }
      return rep;
    }).catch(async () =>
      (await caches.match(req)) ||
      (req.mode === "navigate" ? caches.match("./index.html") : Response.error()))
  );
});

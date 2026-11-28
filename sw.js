// Change le numéro de version si tu ajoutes ou retires des fichiers
const CACHE_NAME = "plan-entrainement-v8";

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

// Réseau d'abord (mises à jour visibles), cache si hors ligne ou réseau trop lent
const DELAI_MS = 3000;

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const reseau = fetch(req).then(async rep => {
    if (rep.ok) {
      const copie = rep.clone();
      await (await caches.open(CACHE_NAME)).put(req, copie);
    }
    return rep;
  });
  event.waitUntil(reseau.catch(() => {}));
  event.respondWith((async () => {
    const enCache = (await caches.match(req)) ||
      (req.mode === "navigate" ? await caches.match("./index.html") : undefined);
    if (!enCache) return reseau;
    const attente = new Promise(ok => setTimeout(() => ok(enCache), DELAI_MS));
    return Promise.race([reseau.then(r => r.ok ? r : enCache), attente]).catch(() => enCache);
  })());
});

const CACHE = "mathevo-runtime-v81";
const CORE = ["./", "./index.html", "./app.html", "./landing.html", "./style.css", "./app.js", "./style.css?v=20261201-notebook-tools2", "./app.js?v=20261201-notebook-tools2", "./account.js", "./config.js", "./data.js", "./curriculum.js", "./privacy.html", "./legal.html", "./manifest.webmanifest", "./assets/icon.svg"];

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)));
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  // Toujours vérifier la version publiée en ligne avant d'utiliser le cache.
  event.respondWith((async () => {
    try {
      const response = await fetch(request, { cache: "no-store" });
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy));
      }
      return response;
    } catch (error) {
      const cached = await caches.match(request, { ignoreSearch: true });
      if (cached) return cached;
      if (request.mode === "navigate") return caches.match("./index.html");
      throw error;
    }
  })());
});
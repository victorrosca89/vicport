// pagina „fără internet”
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open("vp-offline-11").then((c) => c.addAll(["offline.html", "assets/vicport.css?v=100"]))); });
self.addEventListener("activate", (e) => e.waitUntil(clients.claim()));
self.addEventListener("fetch", (e) => { if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match("offline.html"))); });
self.addEventListener("fetch", (e) => { if (e.request.url.includes("assets/vicport.css")) e.respondWith(fetch(e.request).catch(() => caches.match(e.request, { ignoreSearch: true }))); });

// pagina „fără internet”
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open("vp-offline-3").then((c) => c.add("offline.html"))); });
self.addEventListener("activate", (e) => e.waitUntil(clients.claim()));
self.addEventListener("fetch", (e) => { if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match("offline.html"))); });

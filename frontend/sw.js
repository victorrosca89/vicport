// pagina „fără internet” + notificări push (funcționează și cu site-ul închis)
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open("vp-offline-15").then((c) => c.addAll(["offline.html", "assets/vicport.css?v=103", "assets/design.css?v=112", "assets/logo-144.png"]))); });
self.addEventListener("activate", (e) => e.waitUntil(clients.claim()));
self.addEventListener("fetch", (e) => { if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match("offline.html"))); });
self.addEventListener("fetch", (e) => { if (/assets\/(vicport\.css|design\.css|logo-144\.png)/.test(e.request.url)) e.respondWith(fetch(e.request).catch(() => caches.match(e.request, { ignoreSearch: true }))); });

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: "VicPort", body: e.data ? e.data.text() : "" }; }
  const title = d.title || "VicPort";
  const body = d.body || "";
  const base = self.registration.scope;
  const url = d.url ? new URL(d.url, base).href : base;
  e.waitUntil(self.registration.showNotification(title, {
    body, icon: base + "assets/logo-180.png", badge: base + "assets/logo-96.png", tag: d.tag || "vicport",
    renotify: true, data: { url }, vibrate: [90, 40, 90],
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) { if (c.url === url && "focus" in c) return c.focus(); }
    for (const c of all) { if ("focus" in c) { c.navigate?.(url); return c.focus(); } }
    return clients.openWindow(url);
  })());
});

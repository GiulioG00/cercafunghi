const C = "cf-4", F = ["./", "leaflet.js", "leaflet.css", "style.css", "data.js", "model.js", "app.js", "manifest.webmanifest", "icon.svg"];
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// App: prima la rete, poi la copia salvata. Meteo e mappe non passano di qui.
self.addEventListener("fetch", e => { if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)) } return r }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./")))) });

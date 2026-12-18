const nameCache='sofra-2'
self.oninstall=e=>e.waitUntil(caches.open(nameCache).then(c=>c.addAll(['./','index.html','data.js','sofra.js','manifest.webmanifest','icon.png','sw.js'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(clients.claim())
self.onfetch=e=>{if(e.request.url.startsWith(registration.scope))e.respondWith(fetch(e.request).catch(()=>caches.open(nameCache).then(c=>c.match(e.request))))}

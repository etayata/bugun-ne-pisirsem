const nameCache='sofra-3'
self.oninstall=e=>e.waitUntil(caches.open(nameCache).then(c=>c.addAll(['./','index.html','data.js','sofra.js','manifest.webmanifest','icon.png','sw.js'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(Promise.all([clients.claim(),...['sofra-1','sofra-2'].map(k=>caches.delete(k))]))
self.onfetch=e=>{if(e.request.url.startsWith(registration.scope))e.respondWith(fetch(e.request).catch(()=>caches.open(nameCache).then(c=>c.match(e.request))))}

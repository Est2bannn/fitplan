const C="fitplan-cf-v2",F=["./","index.html","manifest.webmanifest","icon-v3-192.png","icon-v3-512.png","apple-touch-icon-v3.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname.startsWith("/api/"))return; // l'API n'est jamais mise en cache
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html"))))});

self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>{for(const c of l){if("focus" in c)return c.focus()}return clients.openWindow("./")}))});
self.addEventListener("push",e=>{e.waitUntil((async()=>{let t="Repos terminé 💪",b="Reviens sur FitPlan : série suivante à valider ✅";try{const c=await caches.open(C),r=await c.match("rest-info");if(r){const j=await r.json();t=j.t||t;b=j.b||b}}catch(x){}await self.registration.showNotification(t,{body:b,tag:"fp-rest",icon:"icon-v3-192.png",badge:"icon-v3-192.png",vibrate:[200,100,200],renotify:true})})())});

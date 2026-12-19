const C="fitplan-cf-v2",F=["./","index.html","manifest.webmanifest","icon-v3-192.png","icon-v3-512.png","apple-touch-icon-v3.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname.startsWith("/api/"))return; // l'API n'est jamais mise en cache
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html"))))});

self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>{for(const c of l){if("focus" in c)return c.focus()}return clients.openWindow("./")}))});
self.addEventListener("push",e=>{e.waitUntil((async()=>{const OLD=await self.registration.getNotifications().catch(()=>[]);const SN=async(t,o)=>{await self.registration.showNotification(t,o);OLD.forEach(n=>{try{n.close()}catch(x){}})};let t="Repos terminé 💪",b="Reviens sur FitPlan : série suivante à valider ✅",info={};try{const c=await caches.open(C),r=await c.match("rest-info");if(r){info=await r.json();t=info.t||t;b=info.b||b}}catch(x){}
const old=await self.registration.getNotifications(),clr=()=>old.forEach(n=>{try{n.close()}catch(e){}}),left=info.end?Math.round((info.end-Date.now())/1000):0,base={tag:"fp-rest",icon:"icon-v3-192.png",badge:"icon-v3-192.png"};
if(left>2){const m=Math.floor(left/60),s=String(left%60).padStart(2,"0");await SN("⏱️ "+(info.lb||"Repos")+" : "+m+":"+s+" restant",Object.assign({},base,{body:info.nb||"",silent:true,renotify:false,timestamp:info.end}));clr();
const vis=(await clients.matchAll({type:"window"})).some(w=>w.visibilityState==="visible");if(vis){await new Promise(r=>setTimeout(r,400));(await self.registration.getNotifications({tag:"fp-rest"})).forEach(n=>n.close())}return}
await SN(t,Object.assign({},base,{body:b,vibrate:[200,100,200],renotify:true}));clr()})())});

// Guarda o app no celular para abrir mesmo com sinal ruim. Internet primeiro, cópia guardada depois.
const C='quarta-12';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','site/firebase.js','site/config.js','manifest.webmanifest'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('quarta-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!(u.origin===location.origin||/^(www|fonts)\.gstatic\.com$|^fonts\.googleapis\.com$/.test(u.hostname)))return;
  const k=e.request.mode==='navigate'?'./':e.request;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(C).then(x=>x.put(k,c)))}return r}).catch(async()=>await caches.match(k)||Response.error()))});

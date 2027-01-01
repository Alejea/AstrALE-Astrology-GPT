const CACHE='astrale-offline-v11';
const PATHS = [
  "age-context.js",
  "app.js",
  "archive.js",
  "cities/1.json",
  "cities/10.json",
  "cities/11.json",
  "cities/12.json",
  "cities/13.json",
  "cities/14.json",
  "cities/15.json",
  "cities/16.json",
  "cities/17.json",
  "cities/18.json",
  "cities/19.json",
  "cities/2.json",
  "cities/20.json",
  "cities/21.json",
  "cities/22.json",
  "cities/23.json",
  "cities/24.json",
  "cities/25.json",
  "cities/26.json",
  "cities/27.json",
  "cities/3.json",
  "cities/30.json",
  "cities/31.json",
  "cities/4.json",
  "cities/5.json",
  "cities/6.json",
  "cities/7.json",
  "cities/8.json",
  "cities/9.json",
  "dispositors.js",
  "engine.js",
  "export-en.js",
  "export-it.js",
  "forecast-instructions.js",
  "forecast-ui.js",
  "forecast-worker.js",
  "forecast.js",
  "icons/astrale-192.png",
  "icons/astrale-512.png",
  "index.html",
  "manifest.webmanifest",
  "natal-instructions.js",
  "pwa.js",
  "report.js",
  "style.css",
  "vendor/LICENSE",
  "vendor/LICENSE-moment",
  "vendor/LICENSE-moment-timezone",
  "vendor/moment-timezone-with-data.min.js",
  "vendor/moment.min.js",
  "vendor/src/swisseph.js",
  "vendor/wasm/swisseph.data",
  "vendor/wasm/swisseph.js",
  "vendor/wasm/swisseph.wasm"
];
const urlFor=path=>new URL(path,self.registration.scope).href;
const urls=new Set(PATHS.map(urlFor));
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(PATHS.map(path=>new Request(urlFor(path),{cache:'reload'})))));
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('astrale-offline-')&&name!==CACHE)await caches.delete(name);
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==new URL(self.registration.scope).origin)return;
 const clean=new URL(request.url);clean.search='';clean.hash='';
 if(request.mode==='navigate'&&(clean.href===urlFor('')||clean.href===urlFor('index.html'))){
  event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(urlFor('index.html')))||fetch(request)));
 }else if(urls.has(clean.href)){
  event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(clean.href))||fetch(request)));
 }
});

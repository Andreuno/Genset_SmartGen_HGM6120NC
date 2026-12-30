/* Genset PWA — service worker панели генератора (V19.5.10).
   Оболочка (панель + иконки) живёт в кэше: приложение открывается без интернета,
   а MQTT-трафик (wss://) SW не трогает — телеметрия и команды работают как обычно.
   Обновление: stale-while-revalidate — при каждом открытии свежая версия подкачивается
   в фон и доступна со следующего запуска; смена версии файла/кэша (genset-pwa-vX) —
   принудительное обновление.
   V18.6.1: стартовая страница переименована в index.html — кириллическое имя
   «Панель_генератора.html» в start_url не открывалось на GitHub Pages (404:
   кодировка/нормализация Unicode кириллицы). ASCII-имя index.html — без сюрпризов.
   V18.6.2: манифест и сам sw.js исключены из кэширования — stale-while-revalidate
   отдавал Chrome при переустановке закэшированный СТАРЫЙ манифест (со старым
   start_url), и приложение снова открывалось 404. Теперь манифест при установке
   всегда приходит из сети; URL манифеста и sw.js на странице дополнены параметром
   ?v= (обход HTTP-кэша GitHub Pages, max-age=600). V19.0.0: версия кэша поднята вместе
   с выпуском (в панели — сноска «Версия интерфейса — 19.0.0»). */
var CACHE = 'genset-pwa-v19.5.10';
var ASSETS = [
  './index.html',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.startsWith('genset-pwa-v') && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url);
  if (u.origin !== location.origin) return;   // брокер и плата — мимо кэша
  // V18.6.2: манифест и сам SW — всегда из сети, никак не из кэша (иначе при
  // переустановке Chrome видит старый манифест со старым start_url — 404).
  if (u.pathname.endsWith('/manifest.webmanifest') || u.pathname.endsWith('/sw.js')) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(e.request).then(function (r) {
        if (r && r.ok) c.put(e.request, r.clone());
        return r;
      }).catch(function () { return hit; });   // офлайн — отдаём из кэша
      return hit || net;
    });
  }));
});

/* Ụlọ AI service worker — the installed app opens offline.
   Bump CACHE when app files change. */
var CACHE = 'ulo-ai-app-v19';
var SHELL = [
  './app.html', './manifest.webmanifest', './assets/css/app.css',
  './assets/js/config.js', './assets/js/parser.js', './assets/js/accounts.js',
  './assets/js/gestures.js', './assets/js/lamp-login.js',
  './assets/fonts/crimson-pro-latin-600-normal.woff2', './assets/fonts/crimson-pro-latin-ext-600-normal.woff2',
  './assets/fonts/crimson-pro-vietnamese-600-normal.woff2', './assets/js/routines.js',
  './assets/js/personal-assistant.js', './assets/js/local-hub.js', './assets/js/simple-app.js', './assets/js/brain.js', './assets/js/services.js', './assets/js/home-server.js', './assets/js/home3d.js',
  './assets/ulo-ai-logo.svg', './assets/ulo-mark.svg', './assets/ulo-ai-icon.svg',
  './assets/icons/icon-192.png', './assets/icons/icon-512.png'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
    .then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('ulo-ai-') === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* Network first, so updates arrive; cache when offline. Only our own,
   successful responses are kept. */
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.indexOf('/api/') !== -1) return;
  e.respondWith(
    fetch(e.request).then(function (res) {
      if (res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
        return hit || (e.request.mode === 'navigate' ? caches.match('./app.html') : Response.error());
      });
    })
  );
});

/* Ụlọ AI PWA service worker — caches the app shell so the installed app
   opens fast and offline. Bump CACHE when app files change. */
var CACHE = 'ulo-ai-app-v7';
var SHELL = [
  './app.html',
  './assets/css/app.css',
  './assets/js/parser.js',
  './assets/js/accounts.js',
  './assets/js/gestures.js',
  './assets/js/routines.js',
  './assets/js/personal-assistant.js',
  './assets/js/simple-app.js',
  './assets/ulo-ai-logo.svg',
  './assets/ulo-ai-icon.svg',
  './manifest.webmanifest'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
    .then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return res;
    }).catch(function () { return caches.match(e.request); })
  );
});

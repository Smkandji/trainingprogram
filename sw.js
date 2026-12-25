/* Hors connexion : réseau d’abord pour recevoir les mises à jour, cache sinon. */
importScripts('exercises.js');
const C = 'reprise-8', FILES = ['./', 'index.html', 'style.css', 'figure.js', 'exercises.js', 'program.js', 'hello.js', 'story.js', 'app.js', 'archivo.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'img/repos-1.webp', 'img/repos-anim.webp',
  ...Object.values(EX).flatMap(x => x.fixe ? [`img/${x.id}-${x.fixe}.webp`] : [`img/${x.id}-1.webp`, `img/${x.id}-2.webp`, ...(x.anim ? [`img/${x.id}-anim.webp`] : [])])];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('reprise-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

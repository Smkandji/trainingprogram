/* Hors connexion : réseau d’abord pour recevoir les mises à jour, cache sinon. */
/* Le cache « amis- » est distinct de celui de la version d’origine, servie sur le même site.
   app.js y ajoute ensuite les images du guide choisi. */
const C = 'amis-6', FILES = ['./', 'index.html', 'style.css', 'figure.js', 'exercises.js', 'program.js', 'quiz.js', 'hello.js', 'story.js', 'app.js', 'archivo.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'img-f/marche-1.webp', '../img/marche-1.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('amis-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  /* Fichier de rappel créé par l’app, jamais envoyé sur le site */
  if (e.request.url.endsWith('/rappel-defi.ics')) return e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error()));
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

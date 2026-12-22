/* Hält die App offline bereit. VERSION und DATEIEN setzt werkzeug/version.py. */
const VERSION = '3c6719ebfe';
const DATEIEN = ["./", "app.css", "fonts/anton.woff2", "fonts/archivo.woff2", "fonts/instrument-i.woff2", "fonts/playfair.woff2", "fonts/urbanist.woff2", "glas.css", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maske.png", "icon.png", "js/abgleich.js", "js/editor.js", "js/finanzen.js", "js/glas.js", "js/kern.js", "js/mehr.js", "js/mobil.js", "js/seiten.js", "js/speicher.js", "js/start.js", "js/zahlen.js", "manifest.webmanifest", "marke.css", "marke.json", "mobil.css", "zahlen.css"];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open('hinoko-' + VERSION);
  await c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('hinoko-') && k !== 'hinoko-' + VERSION) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open('hinoko-' + VERSION);
    return await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) || fetch(e.request);
  })());
});

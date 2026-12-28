/* Hält die App offline bereit. VERSION und DATEIEN setzt werkzeug/version.py. */
const VERSION = '481f9aacf6';
const DATEIEN = ["./", "balance.css", "fonts/playfair.woff2", "fonts/urbanist.woff2", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maske.png", "icon.png", "js/abgleich.js", "js/aufgaben.js", "js/balance.js", "js/buchung.js", "js/editor.js", "js/euer.js", "js/figuren.js", "js/finanzen.js", "js/kern.js", "js/mac.js", "js/mehr.js", "js/mobil.js", "js/pdflesen.js", "js/plan.js", "js/post.js", "js/projekte.js", "js/seiten.js", "js/speicher.js", "js/start.js", "js/strategie.js", "js/training.js", "js/welt.js", "js/zahlen.js", "js/zentrale.js", "manifest.webmanifest", "marke.json", "stil.css", "training.css", "zahlen.css", "zentrale.css"];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open('zentrale-' + VERSION);
  await c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (/^(hinoko|zentrale)-/.test(k) && k !== 'zentrale-' + VERSION) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open('zentrale-' + VERSION);
    const da = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    if (da) return da;
    if (!/\/(pdf|ocr)\//.test(u.pathname)) return fetch(e.request);
    // PDF-Leser und Texterkennung sind groß und werden erst beim ersten Gebrauch geholt, danach gehen sie auch offline
    const p = await caches.open(u.pathname.includes('/ocr/') ? 'ocr-7.0.0' : 'pdf-4.10.38'), alt = await p.match(e.request); if (alt) return alt;
    const r = await fetch(e.request); if (r.ok) p.put(e.request, r.clone()); return r;
  })());
});

// GAC Anbar — service worker: səhifə şəbəkədən (olmasa yaddaşdan), CDN kitabxanaları ilk istifadədən sonra yaddaşda
const C = 'gac-anbar-v17', CDN = 'gac-cdn-v7';
// supabase-js, html5-qrcode, jsPDF, qrcode-generator, SheetJS: hamısı jsDelivr-dən gəlir
const CDN_HOSTS = ['cdn.jsdelivr.net'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', './index.html', './manifest.webmanifest', './icon-192.png']))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== C && k !== CDN) await caches.delete(k);
  await self.clients.claim();
})()));
// səhifə ilk açılışda yüklənmiş CDN fayllarını (supabase-js və onun hissələri) saxlatdırır
self.addEventListener('message', e => {
  const d = e.data; if (!d || d.type !== 'warm' || !Array.isArray(d.urls)) return;
  e.waitUntil(caches.open(CDN).then(async c => { for (const u of d.urls) { try { const h = new URL(u).hostname; if (!CDN_HOSTS.includes(h) || await c.match(u)) continue; const r = await fetch(u, { mode: 'cors' }); if (r.ok) await c.put(u, r); } catch (er) { } } }));
});
const cdnFetch = e => e.respondWith(caches.open(CDN).then(async c => {
  const hit = await c.match(e.request);
  const net = fetch(e.request).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(e.request, r.clone()); return r; });
  if (hit) { e.waitUntil(net.catch(() => { })); return hit; }
  return net;
}));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (CDN_HOSTS.includes(u.hostname)) return cdnFetch(e);
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});

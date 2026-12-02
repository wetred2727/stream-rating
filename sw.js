// Service worker: оболонка PWA. Живі дані (SSE, API, аудіо) не кешуються.
const V = 'sr-v1';
const ICONS = ['/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];
const OFFLINE = '<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Немає зв’язку</title><style>html,body{height:100%;margin:0;background:#000;color:#b9b3cc;' +
  'font-family:system-ui,sans-serif}body{display:flex;align-items:center;justify-content:center;' +
  'text-align:center;padding:24px}button{margin-top:16px;font:inherit;color:#fff;background:#7a3cff;' +
  'border:0;border-radius:999px;padding:12px 22px}</style></head><body><div>' +
  '<p>Немає зв’язку із сервером.</p><button onclick="location.reload()">Спробувати знову</button>' +
  '</div></body></html>';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(ICONS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  // сторінки: завжди з мережі, офлайн-заглушка якщо мережі немає
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).catch(() => new Response(OFFLINE, {
      status: 503, headers: { 'content-type': 'text/html; charset=utf-8' }
    })));
    return;
  }
  // іконки: спершу кеш
  if (u.pathname.startsWith('/icons/')) {
    e.respondWith(caches.match(r).then(h => h || fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
      return res;
    })));
  }
  // решта (/r/*, /admin/api, manifest) іде напряму в мережу
});

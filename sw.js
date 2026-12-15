/* オフライン用 Service Worker
   アプリ本体（HTML・アイコンなど）を端末に保存し、電波がなくても起動できるようにする。
   メモや画像のデータはここではなく IndexedDB に保存されている。
   アプリを更新したら VERSION を上げる。 */
const VERSION = 'v10';
const CACHE = 'memo-app-' + VERSION;
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('memo-app-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* 保存済みのものをすぐ返し、裏で最新版を取りに行く（次回起動時に反映） */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const key = req.mode === 'navigate' ? './index.html' : req;
  e.respondWith(
    caches.open(CACHE).then(async c => {
      const hit = await c.match(key, { ignoreSearch: true });
      const net = fetch(req).then(r => {
        if (r && r.ok) c.put(key, r.clone());
        return r;
      }).catch(() => null);
      return hit || (await net) || new Response('オフラインです', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    })
  );
});

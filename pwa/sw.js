// ACGN Hub PWA Service Worker — 缓存静态资源与数据，支持离线打开
const CACHE = 'acgnhub-v1';
const ASSETS = [
  './', './index.html', './style.css', './app.js', './manifest.json',
  './icons/logo.png', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
  './data/featured_repos.json', './data/news.json'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // GitHub 搜索 API 走网络优先，不缓存
  if (url.hostname === 'api.github.com') {
    e.respondWith(fetch(req).catch(() => caches.match(req)));
    return;
  }
  // 同源资源：缓存优先，后台更新
  e.respondWith(
    caches.match(req).then(cached => {
      const net = fetch(req).then(resp => {
        if (resp && resp.status === 200) {
          const copy = resp.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return resp;
      }).catch(() => cached);
      return cached || net;
    })
  );
});

// 開口說：旅行英文每日練習 的 service worker（2026-12-20 加上，「混合型」，和購物清單相同）
// - 開啟頁面：先連網拿最新版並更新快取，沒網路才用快取，所以改版後下次打開就是新版。
// - 本工具自己的檔案（FILES 清單）：先讀快取，沒有才上網。
// - 其他請求（同網域的 /tools.json、/shared/nuw.js，以及 Google 字型、廣告等外部網址）一律不攔截、不存。
// 改了 index.html 或圖示後，把 VERSION 加一，使用者下次開啟時會換成新快取。
const VERSION = 'v3';
const PREFIX = 'kaikou-project-';
const CACHE = PREFIX + VERSION;
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];
const OWN = new Set(FILES.map(f => new URL(f, self.location).href));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // 外部網址（字型、廣告）不經手

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  const key = url.origin + url.pathname;
  if (!OWN.has(key)) return; // 不是本工具清單上的檔案，照一般方式連網
  e.respondWith(caches.match(key).then(hit => hit || fetch(req)));
});

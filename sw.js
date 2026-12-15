// 离线缓存：打开时先用这台设备上存着的页面（没网也能开），同时在后台取新版本，下次打开生效。
// 打卡记录不经过这里，它们存在浏览器的本地存储里。
const CACHE = 'ielts-checkin-shell-v1';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const key = req.mode === 'navigate' ? './' : req;   // 所有页面地址（包括带 ?today= 的预览）都是同一个文件
  const cached = caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true }));
  const fresh = fetch(key, { cache: 'no-cache' })
    .then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
      return res;
    })
    .catch(() => null);
  e.waitUntil(fresh);
  e.respondWith(cached.then(hit => hit || fresh.then(res => res || new Response(
    '现在没有网络，而且这台设备还没有缓存过页面。连上网再打开一次即可。',
    { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
  ))));
});

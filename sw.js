// Service worker: cho app chạy offline.
// Khi sửa code, tăng số VERSION để điện thoại tải bản mới.
const VERSION = 'v10';
const CORE = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest',
  'js/data.js', 'js/logic.js', 'js/plan.js', 'js/metrics.js', 'js/nutrition.js', 'js/chart.js', 'js/backup.js', 'js/remind.js',
  'js/store.js', 'js/timer.js', 'js/app.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', e => {
  // cache: 'reload' → lấy thẳng từ máy chủ, không dùng bản trình duyệt đang giữ tạm
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isFont = url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com';
  if (url.origin === location.origin) {
    // File của app: mạng trước (luôn lấy bản mới nhất), mất mạng thì dùng bản đã lưu
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
      const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
  } else if (isFont) {
    // Font: lưu lại lần đầu, sau đó dùng bản đã lưu
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res;
    })));
  }
});

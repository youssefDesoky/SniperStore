/* Minimal offline-first service worker for the PWA shell. */
const CACHE = 'gamezone-shell-v1';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg'];


self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)),
  );
  self.skipWaiting();
});


self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      ),
  );
  self.clients.claim();
});


// التعديل هنا: تحسين التعامل مع كليك المنبه
self.addEventListener('notificationclick', (event) => {
  event.notification.close();


  // لو حاطط رابط معين في داتا الإشعار يفتحه، وإلا يفتح الصفحة الرئيسية
  const targetUrl = event.notification.data?.url || '/';


  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // لو فيه تاب مفتوح للتطبيق نعمله Focus
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          return client.focus();
        }
      }
      // لو التطبيق مقفول تماماً يفتحه
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});


self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  // Never cache Firebase traffic — Firestore handles its own offline cache.
  if (/googleapis|firebase|firestore|gstatic/.test(request.url)) return;


  event.respondWith(
    fetch(request)
      .then((res) => {
        if (!res.ok || res.status === 206) return caches.match(request).then((cached) => cached || caches.match('/index.html'));
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
        return res;
      })
      .catch(() =>
        caches.match(request).then(
          (cached) => cached || caches.match('/index.html'),
        ),
      ),
  );
});

// Offline copy of Exam Nasad. Online, the newest upload is always used; the saved copy is for no or weak signal.
// Only this site's own files are kept. Google and AI requests are never touched.
const CACHE = 'exam-nasad-v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'privacy.html', 'terms.html'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
    .then(cache => Promise.allSettled(FILES.map(f => cache.add(f))))
    .then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('exam-nasad-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
    const url = new URL(e.request.url), home = new URL(self.registration.scope);
    if (e.request.method !== 'GET' || url.origin !== home.origin || !url.pathname.startsWith(home.pathname)) return;
    const key = url.origin + url.pathname.replace(/\/index\.html$/, '/');
    let kept = Promise.resolve();
    const fresh = fetch(e.request).then(res => {
        if (res.ok) {
            const copy = res.clone();
            kept = caches.open(CACHE).then(cache => cache.put(key, copy)).catch(() => {});
        }
        return res;
    });
    e.waitUntil(fresh.then(() => kept).catch(() => {}));
    e.respondWith(caches.match(key, { cacheName: CACHE }).then(saved => {
        if (!saved) return fresh;
        const slow = new Promise(done => setTimeout(done, 3000, saved));
        return Promise.race([fresh.then(res => res.ok ? res : saved, () => saved), slow]);
    }));
});

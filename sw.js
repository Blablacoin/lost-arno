// The offline worker of the Windows app (GitHub Pages, Microsoft Store). index.html, the 17 MB game, is served from the
// cache once it is there (play.html puts it there the first time, from the fast CDN), so the app opens at once and without
// the internet. A new build changes the CACHE name below (tools/winapp/make.cjs), which clears the old copy.
const CACHE = 'arno-50e554ec67';
const CORE = ['./play.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png'];
const GAME = new URL('index.html', self.registration.scope).href, ROOT = new URL('./', self.registration.scope).href;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url), bare = url.origin + url.pathname;
  if (url.origin === self.location.origin) {
    if (bare === GAME || bare === ROOT) {
      // the game: from the cache when it is there, else from the network (and kept)
      e.respondWith(caches.match(GAME).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(GAME, cp)); } return r; })));
      return;
    }
    // everything else of this site: fresh from the network when there is one, from the cache when there is not
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); } return r; })
      .catch(() => caches.match(req, { ignoreSearch: true })));
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    // the Kurdish fonts: kept once they have been fetched
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); return res; })));
  }
});

/* DayZento website offline cache (point 5, Ronak 12 Dec 2026; from the v8 mockup's sw.js, P2S9-4b).
   1. Always the newest site: every file is fetched from the network first, and the browser
      re-checks it with the server (cache: 'no-cache', a cheap "not modified" answer when
      nothing changed), so no visitor ever needs a hard refresh.
   2. Offline: the saved copy is used, so the site and the game open with no internet.
   3. A page that was never saved shows offline.html instead of a broken page.
   VERSION and CORE are written by tools/build.mjs: VERSION is a hash of every file the site serves,
   so it changes exactly when a file changes, and CORE lists those files; nobody edits either by hand.
   A new VERSION re-saves every file below and deletes the old saved copies. */
const VERSION = 'dz-9808484a501d';
const CORE = ["./", "css/legal.css", "css/page.css", "css/play.css", "css/site.css", "css/tw.css", "css/v8.css", "favicon.ico", "fonts/fonts.css", "fonts/inter-latin-ext.woff2", "fonts/inter-latin.woff2", "fonts/jakarta-latin-ext.woff2", "fonts/jakarta-latin.woff2", "img/apple-touch-icon.png", "img/favicon-32.png", "img/favicon-96.png", "img/favicon.ico", "img/favicon.svg", "img/og.png", "index.html", "js/play.js", "js/qrcode.js", "js/site.js", "js/v8.js", "offline.html", "play.html", "privacy.html", "terms.html"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  // Only this site's own files; anything else (the Play link) goes straight to the network.
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then(hit => hit || (req.mode === 'navigate' ? savedPage(req.url) : Response.error())))
  );
});

/** A page with no saved copy under its own address: a clean address (/play) is saved as its file
   (play.html), so try that, and only then the offline page. */
function savedPage(url) {
  return caches.match(new URL(url).pathname + '.html').then(page => page || caches.match('offline.html'));
}

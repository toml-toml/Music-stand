// Keeps the whole app on the device so it opens with no connection.
const V = 'music-stand-1', FILES = ['./', 'index.html', 'music.js', 'songs.js', 'app.js', 'manifest.json', 'icon.png', 'alphatab.js', 'bravura.js', 'soundfont.js', 'pdf.js', 'pdfworker.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET') return; e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(n => { if (/fonts\.g/.test(e.request.url)) { const c = n.clone(); caches.open(V).then(x => x.put(e.request, c)); } return n; }))); });

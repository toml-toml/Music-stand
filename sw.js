// Keeps the whole app on the device so it opens with no connection. Raise the number in V whenever any file changes.
const V = 'music-stand-53', FILES = ['./', 'index.html', 'font.css', 'alphatab.js', 'amp.js', 'match.js', 'intune.js', 'app.js', 'art.js', 'audio.js', 'bravura.js', 'cloud.js', 'grooves.js', 'drums.js', 'loops.js', 'kit.js', 'scan.js', 'gear.js', 'icon.png', 'icon-light.png', 'ink.js', 'learn.js', 'lessons.js', 'plays.js', 'music.js', 'pdf.js', 'pdfworker.js', 'samples.js', 'score.js', 'users.js', 'todo.js', 'soundfont.js', 'start.js', 'store.js', 'parts.js', 'clip.js', 'swipe.js', 'tab.js', 'tempo.js', 'style.css', 'theory.js', 'units.js', 'rec.js', 'notate.js', 'takes.js', 'phrases.js', 'inspo.js', 'tube.js', 'pen.js', 'recap.js', 'check.js', 'manifest.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x.startsWith('music-stand')).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const PIC = /(^|\.)(coverartarchive\.org|archive\.org|wikimedia\.org|scdn\.co|spotifycdn\.com|dzcdn\.net)$/;
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET') return;
  if (PIC.test(new URL(q.url).hostname)) { if (q.destination === 'image') e.respondWith(caches.open('ms-art').then(async c => await c.match(q.url) || fetch(q).then(r => { if ((r.ok || r.type === 'opaque') && !/front-250/.test(q.url)) c.put(q.url, r.clone()); return r; }))); return; }
  if (new URL(q.url).origin === location.origin) e.respondWith(caches.match(q, { ignoreSearch: true }).then(r => r || fetch(q)));
});

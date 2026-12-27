document.body.classList.toggle('plain', !ls.get('glass', true)); document.body.classList.toggle('dsm', ls.get('dsm', true));
// Start up, and keep the offline copy fresh.
setBpm(bpm); home();
(Store.ready = Store.boot()).then(() => { refresh(); welcome(); setTimeout(Clip.mend, 900); return Art.boot(); }).then(() => { dispatchEvent(new Event('artwork')); setTimeout(Art.sweep, 1500); setTimeout(Tempo.sweep, 6000); Cloud.start(); Gear.start(); setTimeout(prep, 400); });
// Work out every song's key, color and cover in short bursts while nothing else is happening, so lists open instantly
function prep() { const L = Store.songs(); let i = 0; (function go() { const t = performance.now(); while (i < L.length && performance.now() - t < 6) { const s = L[i++]; info(s); Art.print(s); img(s, 1); } if (i < L.length) setTimeout(go, 24); })(); }
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; if (!$('home').hidden && !picking && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) home(); else if (cur?.kind === 'score') scoreView.lay?.(); });
setTimeout(warm, 60);
if (!hosted && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  // On iPhone and iPad a Home Screen icon keeps the friend link only when there is no manifest, and the icon has storage of its own
  const friendly = /[?&]friend\b/.test(location.search) && (/iP(hone|ad|od)/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  for (const [r, h] of [...(friendly ? [] : [['manifest', 'manifest.json']]), ['apple-touch-icon', 'icon.png']]) { const l = document.createElement('link'); l.rel = r; l.href = h; document.head.append(l); }
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.storage?.persist?.();
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('A new version is ready.', 'Restart', () => location.reload()); });
}

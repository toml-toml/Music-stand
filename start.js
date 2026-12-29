document.body.classList.toggle('plain', !ls.get('glass', true)); document.body.classList.toggle('dsm', ls.get('dsm', true));
// The title bar of the installed app takes the page's own color, which changes with the song and with light and dark
{
  const m = document.createElement('meta'), c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); m.name = 'theme-color'; document.head.append(m); let t = 0;
  const tint = () => { c.fillStyle = getComputedStyle(document.body).backgroundColor; c.fillRect(0, 0, 1, 1); m.content = `rgb(${[...c.getImageData(0, 0, 1, 1).data].slice(0, 3).join(', ')})`; }, later = () => { clearTimeout(t); t = setTimeout(tint, 600); }; // once the color has finished fading
  tint(); new MutationObserver(later).observe(document.body, { attributes: true, attributeFilter: ['style'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', later);
}
// Start up, and keep the offline copy fresh.
// The first screen waits for the library, and up to a fifth of a second for its covers, so it opens on your songs and not on an empty Stand.
setBpm(bpm); let shown = false; const first = () => { if (shown) return refresh(); shown = true; home(); }; setTimeout(() => shown || first(), 4000); // storage is stuck: show the app anyway
(Store.ready = Store.boot()).then(async () => { loadProg(true); const art = Art.boot().catch(() => {}); await Promise.race([art, new Promise(r => setTimeout(r, 200))]); first(); welcome(); setTimeout(Clip.mend, 900); return art; }).then(() => { dispatchEvent(new Event('artwork')); setTimeout(Art.sweep, 1500); setTimeout(Tempo.sweep, 6000); Cloud.start(); Gear.start(); Amp.auto(); setTimeout(prep, 400); });
// Work out every song's key, color and cover in short bursts while nothing else is happening, so lists open instantly
function prep() { const L = Store.songs(); let i = 0; (function go() { const t = performance.now(); while (i < L.length && performance.now() - t < 6) { const s = L[i++]; info(s); Art.print(s); img(s, 1); } if (i < L.length) setTimeout(go, 24); })(); }
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; if (!$('home').hidden && !picking && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) home(); else if (cur?.kind === 'score') scoreView.lay?.(); });
// Updates. The new version downloads in the background; a restart switches to it. BUILD must match the number in sw.js, and only ever goes up: devices compare it. VERSION is what people see.
const BUILD = 53, VERSION = '0.' + BUILD, Update = (() => {
  const sw = 'serviceWorker' in navigator, can = !hosted && location.protocol !== 'file:', U = { ready: false, can }; let reg = null, at = 0, busy = false;
  const mark = () => { U.ready = true; document.body.classList.add('upd'); if ($('s9l')) $('s9l').textContent = 'Restart to Update'; };
  const latest = async () => +(/music-stand-(\d+)/.exec(await (await fetch('sw.js?at=' + Date.now(), { cache: 'no-store' })).text())?.[1] || 0);
  // With no service worker (MIDIWeb on the iPad) the browser keeps each file for a while on its own, so an update can arrive half old. This fetches every file again, so they always match, and notes the version that is whole. fresh.html does the same for a device too old to have this.
  const again = async () => { const t = await (await fetch('sw.js?at=' + Date.now(), { cache: 'no-store' })).text(), L = [...t.match(/FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]); await Promise.all(L.map(async f => { const r = await fetch(f, { cache: 'reload' }); if (!r.ok) throw new Error(f); await r.arrayBuffer(); })); ls.set('whole', +/music-stand-(\d+)/.exec(t)[1]); }, mixed = () => !sw && ls.get('whole') !== BUILD;
  const lookBare = async () => { if (U.ready || busy || document.hidden || navigator.onLine === false || Date.now() - at < 6e4 * 5) return; at = Date.now(); try { if (await latest() <= BUILD && !mixed()) return; await again(); mark(); toast('A new version is ready.', 'Restart', () => location.reload()); } catch {} };
  U.bare = () => { lookBare(); document.addEventListener('visibilitychange', lookBare); addEventListener('online', lookBare); setInterval(lookBare, 6e4 * 30); };
  const look = () => { if (U.ready || document.hidden || navigator.onLine === false || Date.now() - at < 6e4 * 5) return; at = Date.now(); reg?.update().catch(() => {}); }; // iPads keep the app open for days, so look again each time it comes back
  U.start = () => { const had = !!navigator.serviceWorker.controller; at = Date.now(); navigator.serviceWorker.register('sw.js').then(r => { reg = r; }).catch(() => {}); navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || busy) return; mark(); toast('A new version is ready.', 'Restart', () => location.reload()); }); document.addEventListener('visibilitychange', look); addEventListener('online', look); setInterval(look, 6e4 * 30); };
  U.now = async say => { // the button in Settings
    if (busy) return; if (U.ready) return location.reload(); if (navigator.onLine === false) return say('You’re offline. Connect and try again.'); busy = true; say('Checking'); let v = 0; try { v = await latest(); } catch {}
    if (!v) { busy = false; return say('Couldn’t check. Try again in a minute.'); } if (v <= BUILD && !mixed()) { busy = false; return say('You’re up to date'); } say('Getting the new version'); if (!sw) { try { await again(); return location.reload(); } catch { busy = false; return say('The download didn’t finish. Try again in a minute.'); } }
    const inNew = () => caches.has('music-stand-' + v).then(async h => h && !(await caches.has('music-stand-' + BUILD))), t0 = Date.now(); reg ||= await navigator.serviceWorker.getRegistration().catch(() => null); reg?.update().catch(() => {});
    while (Date.now() - t0 < 45e3) { await new Promise(r => setTimeout(r, 500)); if (await inNew().catch(() => false)) return location.reload(); }
    try { await latest(); await reg?.unregister(); for (const k of await caches.keys()) if (/^music-stand-/.test(k)) await caches.delete(k); location.reload(); } catch { busy = false; say('The download didn’t finish. Try again in a minute.'); } // stuck: fetch everything fresh. Songs are kept elsewhere and aren’t touched.
  };
  return U;
})();
setTimeout(warm, 60);
if (!hosted && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  // On iPhone and iPad a Home Screen icon keeps the friend link only when there is no manifest, and the icon has storage of its own
  const friendly = /[?&]friend\b/.test(location.search) && (/iP(hone|ad|od)/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  for (const [r, h] of [...(friendly ? [] : [['manifest', 'manifest.json']]), ['apple-touch-icon', 'icon-light.png']]) { const l = document.createElement('link'); l.rel = r; l.href = h; document.head.append(l); }
  navigator.storage?.persist?.(); Update.start();
} else if (Update.can) { navigator.storage?.persist?.(); Update.bare(); // no offline copy here, so load everything the app might need while there is a connection. Then it keeps working if that drops, as long as the page stays open.
  setTimeout(async () => { for (const f of ['samples.js', 'kit.js', 'alphatab.js', 'bravura.js', 'pdf.js', 'pdfworker.js', 'soundfont.js']) { await Snd.script(f).catch(() => {}); await new Promise(r => setTimeout(r, 400)); } }, 5000); }

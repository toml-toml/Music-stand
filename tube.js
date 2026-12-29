// Playing the open song from YouTube, in a small player over the page. The song keeps its video in `yt` ({ v: id, t: start in seconds, d: length, p: scroll pace }), so it syncs.
// Nothing is loaded from YouTube until the button is pressed. The video must stay visible: YouTube doesn't allow sound alone.
IC.tube = 'M6 5.500h12a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3M10.500 9.200v5.600l4.500-2.800z';
const Tube = (() => {
  const HOST = 'https://www.youtube-nocookie.com', RATES = [.5, .75, 1]; let box = null, on = '', f0 = '', rate = 1, now = 0;
  const root = s => rootOf(s) || s, of = s => s.yt || root(s).yt || null;
  function read(t) { // a pasted link, with the start time if it has one
    const x = Inspo.read(/^\s*(www\.|m\.|music\.)?youtu/i.test(t || '') ? 'https://' + t.trim() : t); if (x?.site !== 'YouTube') return null;
    const q = /[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?(?![\w])/.exec(t); return { v: x.url.slice(-11), t: q ? (+q[1] || 0) * 3600 + (+q[2] || 0) * 60 + (+q[3] || 0) : 0 };
  }
  const url = y => `https://www.youtube.com/watch?v=${y.v}${y.t ? `&t=${y.t}s` : ''}`, find = (s, x) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent([s.artist, s.title, x].filter(Boolean).join(' '));
  function keep(s, yt) { const r = Store.get(root(s).id) || s, n = { ...r, yt }; if (!yt) delete n.yt; if (cur?.id === r.id) { cur = { ...cur, yt }; if (!yt) delete cur.yt; Store.save(cur); } else Store.save(n); }
  function set(s, o) { const y = of(s); if (y) keep(s, { ...y, ...o }); }
  function play(s) { const y = of(s); if (!y) return pick(s); if (navigator.onLine === false) return toast('You’re offline'); open(s, y); }

  // ---- Choosing the video, or changing it to another version
  function pick(s) {
    const D = $('dlg'), y = of(s); D.oninput = null; D.onclose = null; D.innerHTML = `<div class="row"><h2 class="grow">${y ? 'Change Video' : 'Play from YouTube'}</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div><p class="mute" style="margin:4px 0 16px">${esc([s.title, s.artist].filter(Boolean).join(' · '))}</p><p class="mute fh" style="margin:0 0 8px">Find a version, then copy its link</p><div class="row ytf"><a class="sec gol" href="${esc(find(s))}" target="_blank" rel="noopener">Original</a><a class="sec gol" href="${esc(find(s, 'acoustic'))}" target="_blank" rel="noopener">Acoustic</a><a class="sec gol" href="${esc(find(s, 'live'))}" target="_blank" rel="noopener">Live</a></div><form id="ytg" class="row" style="flex-wrap:nowrap;margin-top:16px"><input class="inp grow" id="yti" style="margin:0" autocomplete="off" inputmode="url" value="${y ? esc(url(y)) : ''}" placeholder="YouTube link" aria-label="YouTube link"><button type="button" class="cta" id="ytp">Paste</button></form>${y ? '<button class="sec dng" id="ytx" style="margin-top:16px">Remove Video</button>' : ''}`;
    if (!D.open) D.showModal(); const shut = () => { D.close(); D.innerHTML = ''; }; $('ex').onclick = shut;
    const take = t => { const n = read(t); if (!n) { toast('That isn’t a YouTube video link'); return false; } keep(s, n); shut(); if (cur && root(cur).id === root(s).id) play(cur); else toast('Video saved'); return true; };
    $('ytg').onsubmit = e => { e.preventDefault(); take($('yti').value); }; $('yti').onfocus = e => e.target.select(); $('yti').onpaste = e => { const t = e.clipboardData?.getData('text') || ''; if (read(t)) { e.preventDefault(); take(t); } }; $('yti').oninput = () => { $('ytp').textContent = 'Save'; $('ytp').type = 'submit'; };
    $('ytp').onclick = async e => { if ($('ytp').type === 'submit') return; e.preventDefault(); let t = ''; try { t = await navigator.clipboard.readText(); } catch { $('yti').focus(); return toast('Paste the link in the box'); } take(t); };
    if ($('ytx')) $('ytx').onclick = () => { const id = s.id; keep(s, null); close(); shut(); toast('Video removed', 'Undo', () => { const n = Store.get(id); if (n) keep(cur?.id === id ? cur : n, y); }); };
  }

  // ---- The player
  const F = () => box?.querySelector('iframe'), say = o => F()?.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...o }), HOST), cmd = (func, ...args) => say({ event: 'command', func, args });
  function open(s, y) {
    const at = box && box.style.translate; close(); on = root(s).id; f0 = y.v; rate = 1; now = y.t; box = document.createElement('div'); box.id = 'yt'; box.className = 'glass'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'YouTube player');
    box.innerHTML = `<iframe src="${HOST}/embed/${y.v}?autoplay=1&playsinline=1&rel=0&enablejsapi=1${y.t ? '&start=' + y.t : ''}${location.origin.startsWith('http') ? '&origin=' + encodeURIComponent(location.origin) : ''}" title="YouTube video" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><p id="yte" hidden>This video can’t play here. <a href="${esc(url(y))}" target="_blank" rel="noopener">Open on YouTube</a></p><div class="ytb"><button id="ytr" aria-label="Back 5 seconds">−5 s</button><button id="yts" aria-label="Speed">100%</button><span class="grow"></span><button id="ytc">Change</button><button id="ytq" aria-label="Close player">${ic('x', 20)}</button></div>`;
    if (at) box.style.translate = at; document.body.append(box); const f = F(); f.onload = () => { say({ event: 'listening' }); cmd('addEventListener', 'onError'); };
    $('ytq').onclick = close; $('ytc').onclick = () => cur && pick(cur); $('ytr').onclick = () => { now = Math.max(0, now - 5); cmd('seekTo', now, true); };
    $('yts').onclick = () => { rate = RATES[(RATES.indexOf(rate) + RATES.length - 1) % RATES.length]; $('yts').textContent = rate * 100 + '%'; $('yts').classList.toggle('on', rate !== 1); cmd('setPlaybackRate', rate); };
    drag(box.querySelector('.ytb'));
  }
  function drag(bar) { // by the strip under the video, never off the screen or over the top buttons
    let p = null; const pos = () => (box.style.translate || '0px 0px').split(' ').map(parseFloat);
    bar.onpointerdown = e => { if (e.target.closest('button')) return; const [x, y = 0] = pos(), r = box.getBoundingClientRect(); p = { x: e.clientX - x, y: e.clientY - y, l: x - r.left + 6, r: x + innerWidth - r.right - 6, t: y - r.top + $('ta').getBoundingClientRect().bottom + 8, b: y + innerHeight - r.bottom - 6 }; bar.setPointerCapture(e.pointerId); };
    bar.onpointermove = e => { if (p) box.style.translate = `${Math.max(p.l, Math.min(p.r, e.clientX - p.x))}px ${Math.max(p.t, Math.min(p.b, e.clientY - p.y))}px`; }; bar.onpointerup = bar.onpointercancel = () => p = null;
  }
  addEventListener('blur', () => setTimeout(() => { if (box && document.activeElement === F() && box.matches(':hover') && !document.fullscreenElement) F().blur(); })); // a click on the video would otherwise take the pedal, space and + − keys away from the page
  addEventListener('resize', () => { if (box) box.style.translate = ''; });
  addEventListener('message', e => {
    if (!box || e.source !== F()?.contentWindow || e.origin !== HOST) return; let m; try { m = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
    if (typeof m?.info?.currentTime === 'number') now = m.info.currentTime; const d = Math.round(m?.info?.duration || 0), y = d > 0 && cur && of(cur); if (y && root(cur).id === on && f0 === y.v && Math.abs((y.d || 0) - d) > 1) { set(cur, { d }); paceShow(); } // the length sets how fast the page scrolls
    if (m?.event === 'onReady' && rate !== 1) cmd('setPlaybackRate', rate); if (m?.event === 'onError') $('yte').hidden = false;
  });
  function close() { box?.remove(); box = null; on = ''; }
  function song() { // called when a song opens: another part of the same song keeps playing
    if (box && root(cur).id !== on) close(); $('ytn')?.remove(); if (!$('mor') || hosted) return; const b = document.createElement('button'); b.id = 'ytn'; b.setAttribute('aria-label', 'Play from YouTube'); b.innerHTML = ic('tube'); b.onclick = () => box ? close() : play(cur); $('mor').before(b);
  }
  return { play, pick, read, of, set, song, close, get open() { return !!box; } };
})();

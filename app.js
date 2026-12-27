// Shell: sections, library, song view, metronome, adding and editing.
const Mu = window.Music, $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem('ms.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ms.' + k, JSON.stringify(v)); } catch {} } };
const hosted = /claude/.test(location.hostname) || !!window.claude;
const IC = {
  drum:'M3.500 9c0-2 3.800-3.500 8.500-3.500S20.500 7 20.500 9s-3.800 3.500-8.500 3.500S3.500 11 3.500 9zM3.500 9v7c0 2 3.800 3.500 8.500 3.500s8.500-1.500 8.500-3.500V9M14 8.500L20 2.500M12 12.500v7',
  scan:'M4 8V5.500A1.500 1.500 0 0 1 5.500 4H8M16 4h2.500A1.500 1.500 0 0 1 20 5.500V8M20 16v2.500a1.500 1.500 0 0 1-1.500 1.500H16M8 20H5.500A1.500 1.500 0 0 1 4 18.500V16M7.500 9.500h9M7.500 12h9M7.500 14.500h9',
  amp:'M4 6h16v13H4zM4 10.500h16M8 8.250h.01M12 8.250h.01M16 8.250h.01M9 14.750a3 3 0 1 0 6 0 3 3 0 0 0-6 0', minus:'M6 12h12', stop:'M7 7h10v10H7z', rec:'M12 6.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11', vol:'M4 9.500h4l5-4v13l-5-4H4zM16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11', mute:'M4 9.500h4l5-4v13l-5-4H4zM16.500 9.500l4.500 5M21 9.500l-4.500 5',
  eye:'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6', eyeoff:'M9.500 5.800A9 9 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a16 16 0 0 1-2.700 3.400M6.300 7.200A16 16 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4.500-1.200M10 10a3 3 0 0 0 4 4M4 4l16 16',
  hilite:'M4 20h7M8.500 16.500l-3-3L15 4l5 5-9.500 9.500zM12.500 6.500l5 5', rubber:'M9 19.500l-5-5a1.500 1.500 0 0 1 0-2L12.500 4a1.500 1.500 0 0 1 2 0l5 5a1.500 1.500 0 0 1 0 2L11 19.500zM8 8.500l7.500 7.500M9 19.500h11', undo:'M8.500 5L4 9.500 8.500 14M4 9.500h10a5.500 5.500 0 0 1 0 11h-3', redo:'M15.500 5L20 9.500 15.500 14M20 9.500H10a5.500 5.500 0 0 0 0 11h3', loop:'M17 3.500l3 3-3 3M4 11.500v-1a4 4 0 0 1 4-4h12M7 20.500l-3-3 3-3M20 12.500v1a4 4 0 0 1-4 4H4', ramp:'M4 19h4v-4h4v-5h4V5h4',
  sync:'M4.500 12a7.500 7.500 0 0 1 13-5l2 2M19.500 4.500V9H15M19.500 12a7.500 7.500 0 0 1-13 5l-2-2M4.500 19.500V15H9',
  side:'M4 5h16v14H4zM9.500 5v14', grip:'M5 9.500h14M5 14.500h14', sort:'M8 5v14M4.500 15.500L8 19l3.500-3.500M16 19V5M12.500 8.500L16 5l3.500 3.500', fwd:'M9 5l7 7-7 7', down:'M6 9.500l6 6 6-6',
  back:'M15 5l-7 7 7 7', more:'M5 12h.01M12 12h.01M19 12h.01', plus:'M12 5v14M5 12h14', star:'M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.600 9.700l5.8-.8z', songs:'M9 18V6l11-2.500v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 15.500a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', chords:'M5 4h14M5 4v16M9.700 4v16M14.300 4v16M19 4v16M5 9.300h14M5 14.600h14M5 20h14', tuner:'M4 17a8 8 0 0 1 16 0M12 17l4-7M12 17h.01', learn:'M12 6.500C10 4.500 7 4 3 4.500V19c4-.5 7 0 9 2 2-2 5-2.500 9-2V4.500c-4-.5-7 0-9 2zM12 6.500V21', keys:'M4 5h16v14H4zM9.300 5v14M14.700 5v14M9.300 5v8M14.700 5v8', play:'M8 5l11 7-11 7z', pause:'M8 5v14M16 5v14', ear:'M12 4a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3zM6 11.500a6 6 0 0 0 12 0M12 17.500V21', dn:'M12 5v13M6 12.500l6 6 6-6', edit:'M4 20l1-4L16.500 4.500l3 3L8 19z', trash:'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', move:'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4', x:'M6 6l12 12M18 6L6 18', rew:'M6 5v14M19 5L9 12l10 7z', metro:'M8.500 3.500h7l3.500 17H5zM6.200 14.500h11.600M12 14.500L17.500 5', deck:'M5 7.500l9-3 4.500 13.500-9 3zM9.500 4.500H19V16', home:'M4 11l8-7 8 7v8.500a1 1 0 0 1-1 1h-4.500V14h-5v6.500H5a1 1 0 0 1-1-1z', person:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6', grid:'M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z', list:'M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01', gear:'M4 7h9M19 7h1M4 17h1M11 17h9M16 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z', photo:'M4 5h16v14H4zM4 16l4.500-4.500L13 16l3-3 4 4M15.500 9.500h.01', folder:'M3 7.500V18a1.500 1.500 0 0 0 1.500 1.500h15A1.500 1.500 0 0 0 21 18V8.500A1.500 1.500 0 0 0 19.500 7H12L10 4.500H4.500A1.500 1.500 0 0 0 3 6z', sort:'M7 5v14M3.500 15.500L7 19l3.500-3.500M17 19V5M13.500 8.500L17 5l3.500 3.500', check:'M5 12.500l4.500 4.500L19 7.500', find:'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L20.500 20.500', chev:'M9 5l7 7-7 7', text:'M4 7V5h12v2M10 5v13M7.500 18h5M14 12v-1h7v1M17.500 11v7M16 18h3', save:'M12 4v11M7 10l5 5 5-5M5 20h14' };
const ic = (n, s = 22) => `<svg class="ico" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${n === 'more' ? 3 : 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const glide = seg => { if (!seg) return; if (seg.id === 'tbs') { const B = [...seg.querySelectorAll('button')], n = B.findIndex(b => b.classList.contains('on')), i = seg.firstElementChild; i.style.width = `calc((100% - 8px) / ${B.length})`; i.style.transform = `translateX(${Math.max(0, n) * 100}%)`; return; } const b = seg.querySelector('button.on'), i = seg.querySelector(':scope>i'); if (b && i) { i.style.width = b.offsetWidth + 'px'; i.style.transform = `translateX(${b.offsetLeft}px)`; if (seg.scrollWidth > seg.clientWidth) seg.scrollLeft = b.offsetLeft - (seg.clientWidth - b.offsetWidth) / 2; } };
const seg = (id, opts, cur, cls = '') => `<div class="seg ${cls}" id="${id}"><i></i>${opts.map(([v, l]) => `<button data-v="${esc(v)}" class="${v === cur ? 'on' : ''}">${l}</button>`).join('')}</div>`;
const onSeg = (id, fn, k = 'v') => {
  const s = $(id); if (!s) return; glide(s); const L = s.querySelector(':scope>i'), B = [...s.querySelectorAll('button')]; let x0 = null, drag = false, skip = false;
  s.onclick = e => { const b = e.target.closest('button'); if (!b || skip) { skip = false; return; } B.forEach(x => x.classList.toggle('on', x === b)); glide(s); fn(b.dataset[k]); };
  if (!s.classList.contains('glass')) return;
  const at = x => B.reduce((a, b) => { const q = b.getBoundingClientRect(), p = a.getBoundingClientRect(); return Math.abs(q.left + q.width / 2 - x) < Math.abs(p.left + p.width / 2 - x) ? b : a; });
  s.onpointerdown = e => { x0 = e.clientX; drag = false; skip = false; s.classList.add('lift'); };
  s.onpointermove = e => { if (x0 == null || (!drag && Math.abs(e.clientX - x0) < 7)) return; if (!drag) { drag = true; try { s.setPointerCapture(e.pointerId); } catch {} } const r = s.getBoundingClientRect(), w = L.offsetWidth; L.style.transform = `translateX(${Math.max(4, Math.min(r.width - w - 4, e.clientX - r.left - w / 2)) - (parseFloat(getComputedStyle(L).left) || 0)}px)`; };
  s.onpointerup = s.onpointercancel = e => { if (x0 == null) return; x0 = null; s.classList.remove('lift'); if (!drag) return; const b = at(e.clientX); drag = false; B.forEach(x => x.classList.toggle('on', x === b)); glide(s); fn(b.dataset[k]); skip = true; setTimeout(() => skip = false, 60); };
};

let sec = ls.get('sec', 'g'), tabOf = ls.get('tabs2', { g: 'home', p: 'home' }), folder = null, who = null, cur = null, leave = null;
const TABS = { g: [['home', 'Stand', 'deck'], ['songs', 'Songs', 'songs'], ['chords', 'Chords', 'chords'], ['tuner', 'Tuner', 'tuner'], ['gear', 'Gear', 'amp']], p: [['home', 'Stand', 'deck'], ['songs', 'Songs', 'songs'], ['chords', 'Chords', 'chords'], ['learn', 'Learn', 'learn'], ['gear', 'Gear', 'amp']] };

// ===== Popover, toast =====
let popFn = null;
function pop(anchor, html, mount, menu) {
  const p = $('pop'), r = anchor.getBoundingClientRect(); p.hidden = false; p.innerHTML = html; p.classList.toggle('menu', !!menu); p.style.animation = 'none'; p.offsetWidth; p.style.animation = '';
  const w = p.offsetWidth, h = p.offsetHeight, x = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)), up = r.top > innerHeight / 2;
  p.style.left = x + 'px'; p.style.top = up ? 'auto' : r.bottom + 10 + 'px'; p.style.bottom = up ? innerHeight - r.top + 10 + 'px' : 'auto';
  if (!up && r.bottom + 10 + h > innerHeight - 10) p.style.top = Math.max(10, innerHeight - h - 10) + 'px'; p._a = anchor; if (mount) mount(p);
}
const unpop = () => { $('pop').hidden = true; $('pop').innerHTML = ''; $('pop')._a = null; };
document.addEventListener('pointerdown', e => { const p = $('pop'); if (!p.hidden && !p.contains(e.target) && !(p._a && p._a.contains(e.target))) unpop(); }, true);
const tog = (id, l, on, hint = '') => `<button class="li ${on ? 'on' : ''}" id="${id}" role="switch" aria-checked="${!!on}"><span class="grow">${l}${hint ? `<br><small class="mute" style="font-weight:500">${hint}</small>` : ''}</span><span class="sw"></span></button>`;
const onTog = (id, fn) => { const b = $(id); if (b) b.onclick = () => { const on = b.classList.toggle('on'); b.setAttribute('aria-checked', on); fn(on); }; };
let tt; function toast(t, act, fn) { const el = $('toast'); if (!t.trim()) return; ($('ask').open ? $('ask') : $('dlg').open ? $('dlg') : document.body).append(el); el.innerHTML = `<span class="grow">${esc(t)}</span>`; if (act) { const b = document.createElement('button'); b.className = 'ib'; b.textContent = act; b.onclick = () => { el.hidden = true; fn(); }; el.append(b); } el.hidden = false; clearTimeout(tt); tt = setTimeout(() => el.hidden = true, 7000); }

// ===== Keyboard =====
const BLK = [1, 3, 6, 8, 10], isW = m => !BLK.includes(m % 12);
function kb(el, { lo, hi, h = 170, marks = {}, labels = {}, on, off, quietKeys }) {
  while (!isW(lo)) lo--; while (!isW(hi)) hi++;
  const wh = []; for (let m = lo; m <= hi; m++) if (isW(m)) wh.push(m); const w = 100 / wh.length;
  el.classList.add('kb'); el.style.height = h + 'px';
  el.innerHTML = wh.map(m => `<div class="kw ${marks[m] || ''}" data-k="${m}">${labels[m] ?? (m % 12 === 0 && !labels.none ? 'C' + (m / 12 - 1) : '')}</div>`).join('') + wh.map((m, i) => !isW(m + 1) && m + 1 <= hi ? `<div class="kk ${marks[m + 1] || ''}" data-k="${m + 1}" style="left:${(i + 1) * w - w * .3}%;width:${w * .6}%">${labels[m + 1] ?? ''}</div>` : '').join('');
  const held = new Map(), at = e => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && el.contains(t) ? t.closest('[data-k]') : null; }, keys = () => [...held.values()].filter(Boolean).map(k => +k.dataset.k);
  const down = (id, k) => { held.set(id, k); if (k) { k.classList.add('dn'); if (!quietKeys) Snd.play(+k.dataset.k); on && on(+k.dataset.k, k, keys()); } }, up = id => { const k = held.get(id); held.delete(id); if (k) { k.classList.remove('dn'); off && off(keys()); } };
  el.onpointerdown = e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} down(e.pointerId, at(e)); };
  el.onpointermove = e => { if (!held.has(e.pointerId)) return; const k = at(e); if (k !== held.get(e.pointerId)) { up(e.pointerId); down(e.pointerId, k); } };
  el.onpointerup = el.onpointercancel = e => up(e.pointerId);
  return { key: m => el.querySelector(`[data-k="${m}"]`), light(map) { el.querySelectorAll('.rh,.lh2').forEach(k => k.classList.remove('rh', 'lh2')); for (const m in map) el.querySelector(`[data-k="${m}"]`)?.classList.add(map[m]); } };
}

// ===== Guitar diagram: dots carry the interval or note name =====
let dots = ls.get('dots', 'lab');
function diagram(v, sym, cap = '') {
  const T = Mu.tones(sym), by = {}; T.forEach(t => by[t.pc] = t); const bassT = Mu.parse(sym)?.bass;
  const p = v.fr.filter(x => x > 0), lo = p.length ? Math.min(...p) : 1, hi = p.length ? Math.max(...p) : 1, base = hi <= 4 ? 1 : lo, X = i => 26 + i * 19, Y = f => 30 + (f - base) * 24; let s = '';
  const C = { r1: 'var(--r1)', r3: 'var(--r3)', r5: 'var(--r5)', r7: 'var(--r7)', r9: 'var(--r9)' };
  for (let f = 0; f < 5; f++) s += `<path d="M26 ${30 + f * 24}h95" stroke="currentColor" stroke-width="${!f && base === 1 ? 5 : 1.1}" opacity="${!f && base === 1 ? 1 : .45}"/>`;
  for (let i = 0; i < 6; i++) s += `<path d="M${X(i)} 30v96" stroke="currentColor" stroke-width="${2.3 - i * .24}" opacity=".6"/>`;
  if (base > 1) s += `<text x="17" y="${Y(base) + 17}" text-anchor="end" font-size="15" font-weight="700" fill="currentColor">${base}</text>`;
  if (v.barre) s += `<rect x="${X(v.barre[0])}" y="${Y(v.barre[2]) + 7}" width="${(v.barre[1] - v.barre[0]) * 19}" height="10" fill="currentColor" opacity=".32"/>`;
  v.fr.forEach((f, i) => {
    if (f < 0) { s += `<path d="M${X(i) - 4} 11l8 8m0-8l-8 8" stroke="currentColor" stroke-width="1.8" opacity=".6"/>`; return; }
    const pc = Mu.mod(Mu.TUNING[i] + f), t = by[pc], col = t ? C[t.role] : 'var(--mute)', tx = t ? (dots === 'lab' ? t.lab : t.note) : pc === bassT ? Mu.name(pc) : '', y = f ? Y(f) + 12 : 15;
    s += `<circle cx="${X(i)}" cy="${y}" r="${f ? 9.200 : 8}" fill="${f ? col : 'var(--bg)'}" stroke="${col}" stroke-width="1.8"/><text x="${X(i)}" y="${y + 4}" text-anchor="middle" font-size="${tx.length > 2 ? 8 : tx.length > 1 ? 10 : 12}" font-weight="750" fill="${f ? 'light-dark(#fff,#140f0d)' : col}">${tx}</text>`;
  });
  return `<button class="dg" data-fr="${v.fr.join()}" aria-label="${esc(sym)}: ${v.fr.map(f => f < 0 ? 'x' : f).join(' ')}"><svg viewBox="0 0 132 130">${s}</svg>${cap}</button>`;
}
document.addEventListener('click', e => { const d = e.target.closest('.dg'); if (d && d.dataset.fr) Snd.strum(d.dataset.fr.split(',').map(Number)); });

// ===== Navigation =====
function home(tab) {
  Ink.close();
  if (setNow && !tab) { sec = setNow.sec; folder = setNow.f; tab = 'songs'; } setNow = null; tab ||= tabOf[sec];
  const V = $('view'); V.style.animation = 'none'; V.offsetWidth; V.style.animation = '';
  if (leave) leave(); leave = null; cur = null; unpop(); endSelect(); document.body.classList.remove('quiet', 'st'); $('play').hidden = true; $('play').innerHTML = ''; $('sv').classList.add('off'); $('kbd').hidden = $('tools').hidden = $('toast').hidden = true; $('home').hidden = $('dock').hidden = $('sect').hidden = false; document.body.classList.remove('scrolled'); $('dock').append($('metro')); $('tl').innerHTML = $('ta').innerHTML = '';
  if (!TABS[sec].some(t => t[0] === tab) && !/^artists?$/.test(tab)) tab = 'home'; if (tab === 'artist' && !who) tab = 'artists'; tabOf[sec] = tab; ls.set('tabs2', tabOf); ls.set('sec', sec); document.body.dataset.s = sec;
  $('sect').querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.sec === sec); b.setAttribute('aria-selected', b.dataset.sec === sec); }); glide($('sect'));
  const on = /^artist/.test(tab) ? 'songs' : tab, key = TABS[sec].map(t => t[0]).join(); // keep the bar itself in place so the lens can slide
  if ($('tbs')?.dataset.key !== key) { $('tabs').innerHTML = seg('tbs', TABS[sec].map(([v, l, i]) => [v, ic(i, 23) + `<span>${l}</span>`]), on, 'glass'); $('tbs').dataset.key = key; onSeg('tbs', v => go(v)); } else { $('tbs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === on)); glide($('tbs')); }
  ({ home: front, artists: artistsPage, artist: artistPage, songs: library, chords: theoryPage, tuner: tunerPage, learn: learnPage, gear: Gear.page })[tab]();
}
const go = (tab, f = null) => { if (tab === 'artist') who = f; else folder = f; $('home').scrollTop = 0; home(tab); };
// Guitar and Piano share one bottom bar: switching keeps you on the same tab (Tuner and Learn share a slot).
function toSec(s) {
  if (s === sec) return; const t = tabOf[sec], i = TABS[sec].findIndex(x => x[0] === t), to = t === 'artists' || TABS[s].some(x => x[0] === t) ? t : t === 'artist' ? 'artists' : TABS[s][i]?.[0] || 'home';
  $('view').dataset.from = s === 'p' ? 'r' : 'l'; sec = s; if (folder !== '★') folder = null; $('home').scrollTop = 0; home(to);
}
onSeg('sect', toSec, 'sec');
const hue = h => document.body.style.setProperty('--h', h);
$('home').addEventListener('scroll', () => document.body.classList.toggle('scrolled', $('home').scrollTop > 24), { passive: true });
function stage(title) { // full-screen view with a back button
  Ink.close(); if (leave) leave(); leave = null; unpop(); endSelect(); document.body.classList.add('st'); $('home').hidden = $('dock').hidden = $('sect').hidden = $('toast').hidden = true; $('tr').append($('metro')); $('sv').classList.add('off'); $('play').hidden = false; $('play').scrollTop = 0; $('ta').innerHTML = '';
  $('tl').innerHTML = `<button class="glass ib" id="bk" style="padding:0 16px 0 8px">${ic('back')}<span style="overflow:hidden;text-overflow:ellipsis;max-width:30vw">${esc(title)}</span></button>`; $('bk').onclick = () => home();
}

// ===== Library =====
let sort = ls.get('sort2', { by: 'title', dir: 1 }), picking = null;
let gridV = ls.get('grid', false);
const subl = s => [s.artist, s.level ? 'Level ' + s.level : ''].filter(Boolean).join(' · '), img = (s, p) => `<img class="cv" src="${esc((p ? Art.cover(s) : Art.cover(s)).u)}" alt="" loading="lazy" decoding="async">`;
const card = s => `<button class="card" data-id="${esc(s.id)}">${img(s)}<b>${esc(s.title)}</b><span>${esc(subl(s)) || '&nbsp;'}</span></button>`;
const memo = new WeakMap(), info = s => { let m = memo.get(s); if (!m) { let key = ''; if (s.kind === 'chords') { const k = Mu.key(Mu.sheet(s.body || '').seq); if (k) key = Mu.rootName(k.root + (s.capo || 0) + (s.tr || 0), !!k.mode) + k.mode; } memo.set(s, m = { type: Store.typeOf(s), key, hay: [s.title, s.artist, s.body].join(' ').toLowerCase() }); } return m; };
const TY = { Score: 'Score', Sheet: 'Sheet Music' }, SORTS = [['title', 'Name'], ['artist', 'Artist'], ['added', 'Date Added'], ['type', 'Type']];
const setSort = by => { const o = srt(), n = { by, dir: by === 'set' ? 1 : o.by === by ? -o.dir : by === 'added' ? -1 : 1 }; if (real(folder)) { fsort[folder] = n; ls.set('fsort', fsort); } else { sort = n; ls.set('sort2', sort); } rows(); };
const real = f => !!f && !/^[★♪]/.test(f), wide = () => innerWidth >= 760;
let sideOn = ls.get('side', true), fsort = ls.get('fsort', {}), setNow = null, dragging = false;
const srt = () => real(folder) ? fsort[folder] || { by: 'set', dir: 1 } : sort;
// Everything that used to sit above the songs: a sidebar on iPad, a menu under the title on a phone.
function sideRows() {
  const A = mineNow(), t = tabOf[sec], on = f => t === 'songs' && (folder || '') === f, r = (f, i, l, n, h) => `<button class="sr ${on(f) ? 'on' : ''}" data-f="${esc(f)}" ${h == null ? '' : `style="--h:${h}"`}>${ic(i)}<span class="grow">${esc(l)}</span><span class="n">${n}</span></button>`;
  return `${r('', 'songs', 'All Songs', A.length)}${r('★', 'star', 'Favorites', A.filter(s => s.fav).length)}<button class="sr ${/^artist/.test(t) ? 'on' : ''}" data-ar="1">${ic('person')}<span class="grow">Artists</span><span class="n">${names2().length}</span></button><h3>Folders</h3>${Store.folders().map(f => { const L = Store.inFolder(f); return r(f, 'folder', f, L.length, L[0] ? Art.print(L[0]).hue : null).replace('class="sr', 'class="sr fo'); }).join('')}<button class="sr nw" data-nf="1">${ic('plus')}<span class="grow">New Folder</span></button>`;
}
const sideTap = e => { const b = e.target.closest('.sr'); if (!b) return; unpop(); if (b.dataset.nf) newFolder(f => go('songs', f)); else if (b.dataset.ar) go('artists'); else go('songs', b.dataset.f || null); };
const sideFill = () => { if ($('side')) $('side').innerHTML = sideRows(); };
function shell(html) { $('view').onclick = null; // sidebar beside the page, when there is room and it is switched on
  const had = !!$('side'), on = wide() && sideOn; if (had && on) $('view').style.animation = 'none';
  $('view').innerHTML = on ? `<div class="lib"><aside id="side" aria-label="Library">${sideRows()}</aside><div class="main ${had ? 'in' : ''}">${html}</div></div>` : `<div class="main">${html}</div>`; if (on) $('side').onclick = sideTap;
  const back = (folder || tabOf[sec] === 'artists') && !on; $('sect').hidden = back || (tabOf[sec] === 'songs' && real(folder));
  $('tl').innerHTML = (wide() ? `<button class="glass ib" id="sb" style="padding:0" aria-label="${on ? 'Hide' : 'Show'} sidebar" aria-expanded="${on}">${ic('side')}</button>` : '') + (back ? `<button class="glass ib" id="fb" style="padding:0" aria-label="Back">${ic('back')}</button>` : '');
  if ($('sb')) $('sb').onclick = () => { sideOn = !sideOn; ls.set('side', sideOn); home(); }; if ($('fb')) $('fb').onclick = () => go('songs');
}
function library() {
  if (real(folder) && !Store.folders().includes(folder)) folder = null; const R = real(folder), t = folder === '★' ? 'Favorites' : folder?.[0] === '♪' ? 'Key of ' + folder.slice(1) : folder || 'Songs';
  shell(`<div class="row ttl"><h1 class="grow">${wide() ? esc(t) : `<button id="tm" aria-haspopup="menu"><span>${esc(t)}</span>${ic('down', 24)}</button>`}</h1>${R ? `<button class="ib" id="fm" aria-label="Folder options" style="padding:0">${ic('more')}</button>` : ''}</div>${R ? `<div class="row fbar"><button class="cta" id="as">${ic('plus', 20)}Add Songs</button><button class="sec" id="so"></button></div>` : ''}<div class="find">${ic('find', 20)}<input type="search" id="q" placeholder="Search" aria-label="Search songs"></div>${R ? '' : `<div class="lh"><button data-o="title"></button><button data-o="type"></button><span>${sec === 'g' ? 'Key' : ''}</span><button data-o="added"></button></div>`}<div class="list" id="list"></div>`);
  $('ta').innerHTML = `<div class="glass row2"><button id="a1" aria-label="View options">${ic('more')}</button><button id="a3" aria-label="Add">${ic('plus', 24)}</button></div>`;
  if ($('tm')) $('tm').onclick = e => pop(e.currentTarget, `<div class="sm2">${sideRows()}</div>`, p => p.onclick = sideTap, 1);
  $('q').oninput = rows; const lh = $('view').querySelector('.lh'); if (lh) lh.onclick = e => { const b = e.target.closest('button'); if (b) setSort(b.dataset.o); };
  if (R) { const L = Store.inFolder(folder); if (L[0]) hue(Art.print(L[0]).hue); $('as').onclick = () => adder(folder); $('so').onclick = e => sortMenu(e.currentTarget);
    $('fm').onclick = e => pop(e.currentTarget, `<button class="li" id="f1">${ic('edit')}Rename</button><button class="li dng" id="f2">${ic('trash')}Delete Folder</button>`, () => {
      $('f1').onclick = () => { unpop(); ask('Rename Folder', folder, n => { if (n === folder) return; Store.renameFolder(folder, n); if (fsort[folder]) { fsort[n] = fsort[folder]; delete fsort[folder]; ls.set('fsort', fsort); } go('songs', n); }); };
      $('f2').onclick = () => { const f = folder; unpop(); const undo = Store.deleteFolder(f); go('songs'); toast(`Deleted ${f}. Its songs are still in Songs.`, 'Undo', () => { undo(); go('songs', f); }); }; }, 1); }
  $('a1').onclick = e => sortMenu(e.currentTarget); $('a3').onclick = () => R ? adder(folder) : editor(null);
  $('list').onclick = e => { if (e.target.closest('.hdl')) return; const el = e.target.closest('[data-id]'); if (!el) return; const id = el.dataset.id; if (picking) { picking.has(id) ? picking.delete(id) : picking.add(id); el.classList.toggle('sel', picking.has(id)); pickBar(); } else if (e.target.closest('.mo')) songMenu(e.target.closest('.mo'), Store.get(id)); else openFrom(id, el, mkSet()); };
  $('list').onpointerdown = e => { const h = e.target.closest('.hdl'); if (h) dragRow(e, h.closest('.s')); };
  $('list').onkeydown = e => { const h = e.target.closest('.hdl'), d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (h && d) { e.preventDefault(); const B = [...$('list').children], i = B.indexOf(h.closest('.s')); if (B[i + d]) { reorder(i, i + d); $('list').children[i + d].querySelector('.hdl').focus(); } } else if (!h && e.key === 'Enter') e.target.click(); };
  rows();
}
const mkSet = () => real(folder) ? { f: folder, sec, ids: listed().map(s => s.id) } : null;
function reorder(a, b) { const I = listed().map(s => s.id); I.splice(b, 0, I.splice(a, 1)[0]); Store.order(folder, I); rows(); }
function dragRow(e, el) { // lift a row by its handle; the others make room, and the page scrolls near the edges
  if (dragging) return; e.preventDefault(); const H = $('home'), B = [...$('list').children], from = B.indexOf(el), h = el.offsetHeight, y0 = e.clientY, s0 = H.scrollTop, id = e.pointerId; let y = y0, to = from, raf = 0; dragging = true; el.classList.add('lift2');
  const step = () => { const v = y < 130 ? -(130 - y) / 9 : y > innerHeight - 130 ? (y - innerHeight + 130) / 9 : 0; if (v) H.scrollTop += v; const d = Math.max(-from * h, Math.min((B.length - 1 - from) * h, y - y0 + H.scrollTop - s0)); el.style.transform = `translateY(${d}px) scale(1.015)`; const n = from + Math.round(d / h); if (n !== to) { to = n; B.forEach((b, i) => { if (b !== el) b.style.transform = i > from && i <= to ? `translateY(${-h}px)` : i < from && i >= to ? `translateY(${h}px)` : ''; }); } raf = requestAnimationFrame(step); };
  const mv = e => { if (e.pointerId === id) y = e.clientY; }, up = e => { if (e.pointerId !== id) return; cancelAnimationFrame(raf); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); dragging = false; if (e.type === 'pointerup' && to !== from) reorder(from, to); else rows(); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); raf = requestAnimationFrame(step);
}
// Pick songs for a folder from the whole library, both instruments
function adder(f) {
  unpop(); const D = $('dlg'); let w = 'all'; D.oninput = null; D.innerHTML = `<div class="row"><h2 class="grow">Add to ${esc(f)}</h2><button class="cta" id="ex">Done</button></div><div class="find" style="margin:14px 0 10px">${ic('find', 20)}<input type="search" id="adq" placeholder="Search all songs" aria-label="Search all songs"></div><div class="row" style="margin-bottom:8px;flex-wrap:nowrap">${seg('adw', [['all', 'All'], ['g', 'Guitar'], ['p', 'Piano']], w, 'flat')}<span class="grow"></span><button class="txt" id="adn" style="white-space:nowrap">New Song</button></div><div class="adl" id="adl"></div>`; if (!D.open) D.showModal();
  const cmp = (a, b) => (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base', numeric: true }), draw = () => { const q = $('adq').value.trim().toLowerCase(), I = new Set(Store.inFolder(f).map(s => s.id)), L = Store.songs().filter(s => (w === 'all' || Store.secOf(s) === w) && (!q || info(s).hay.includes(q))).sort(cmp); $('adl').innerHTML = L.map(s => `<button class="ad ${I.has(s.id) ? 'sel' : ''}" data-id="${esc(s.id)}" aria-pressed="${I.has(s.id)}">${img(s)}<span class="grow"><b>${esc(s.title)}</b><span>${esc([inst(s), s.artist].filter(Boolean).join(' · '))}</span></span><i class="ck">${ic('check', 16)}</i></button>`).join('') || '<p class="mute" style="padding:18px 4px">No results</p>'; };
  draw(); onSeg('adw', v => { w = v; draw(); }); $('adq').oninput = draw; $('ex').onclick = () => D.close(); $('adn').onclick = () => editor(null); D.onclose = () => { D.onclose = null; if (!cur && folder === f) home(); };
  $('adl').onclick = e => { const b = e.target.closest('.ad'); if (!b) return; const on = b.classList.toggle('sel'); b.setAttribute('aria-pressed', on); (on ? Store.addTo : Store.takeOut)(f, [b.dataset.id]); };
}
const inst = s => Store.secOf(s) === 'g' ? 'Guitar' : 'Piano';
function sortMenu(a) { const sort = srt(); pop(a, `<button class="li" id="v1">${ic('check', 20)}Select</button><button class="li" id="v2">${ic(gridV ? 'list' : 'grid', 20)}${gridV ? 'Show as List' : 'Show as Covers'}</button><hr>` + [...(real(folder) ? [['set', 'My Order']] : []), ...SORTS].map(([v, l]) => `<button class="li" data-o="${v}"><span style="width:20px;display:flex;color:var(--ac)">${sort.by === v ? ic('check', 20) : ''}</span><span class="grow">${l}</span>${sort.by === v && v !== 'set' ? `<span class="mute sm">${v === 'added' ? (sort.dir > 0 ? 'Oldest first' : 'Newest first') : sort.dir > 0 ? 'A to Z' : 'Z to A'}</span>` : ''}</button>`).join(''), p => { $('v1').onclick = () => { unpop(); startSelect(); }; $('v2').onclick = () => { unpop(); gridV = !gridV; ls.set('grid', gridV); home('songs'); }; p.onclick = e => { const b = e.target.closest('[data-o]'); if (b) { setSort(b.dataset.o); sortMenu(a); } }; }, 1); }
const day = t => t ? new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
function listed(q = '') { // the songs on this page, in the order shown
  const sort = srt(), L = real(folder) ? Store.inFolder(folder) : mineNow().filter(s => !folder || (folder === '★' ? s.fav : Art.print(s).key === folder.slice(1))), f = q ? L.filter(s => info(s).hay.includes(q)) : L; if (sort.by === 'set') return f;
  const val = { title: s => s.title || '', artist: s => s.artist || '\uffff', type: s => TY[info(s).type] || info(s).type }[sort.by], cmp = (a, b) => (a || '').localeCompare(b || '', undefined, { sensitivity: 'base', numeric: true });
  return f.sort((a, b) => sort.dir * (sort.by === 'added' ? Store.addedOf(a) - Store.addedOf(b) : cmp(val(a), val(b))) || cmp(a.title, b.title));
}
function rows() {
  if (!$('list')) return; const q = $('q').value.trim().toLowerCase(), sort = srt(), R = real(folder), r = listed(q), set = R && sort.by === 'set', grip = set && !q && !picking && r.length > 1, mix = R && new Set(r.map(Store.secOf)).size > 1;
  $('view').querySelectorAll('.lh button').forEach(b => { const on = b.dataset.o === sort.by, l = { title: 'Name', type: 'Type', added: 'Date Added' }[b.dataset.o]; b.classList.toggle('on', on); b.textContent = l + (on ? (sort.dir > 0 ? ' ↑' : ' ↓') : ''); });
  if ($('so')) $('so').innerHTML = ic('sort', 20) + (set ? 'My Order' : SORTS.find(x => x[0] === sort.by)[1]);
  $('list').className = (gridV && r.length ? 'grid' : 'list pl') + (set ? ' set' : '') + (R ? ' inf' : ''); const lh = $('view').querySelector('.lh'); if (lh) lh.hidden = gridV;
  if (gridV && r.length) { $('list').innerHTML = r.map(s => card(s).replace('class="card"', `class="card ${picking?.has(s.id) ? 'sel' : ''}"`).replace('</button>', (picking ? `<i class="ck">${ic('check', 16)}</i>` : '') + '</button>')).join(''); return; }
  const row = (s, i) => { const m = info(s); return `<div class="s ${picking?.has(s.id) ? 'sel' : ''}" role="button" tabindex="0" data-id="${esc(s.id)}">${set ? `<span class="no">${i + 1}</span>` : ''}<div class="nm">${img(s, 1)}<div><b>${esc(s.title)}${s.fav ? ' <span class="fv">★</span>' : ''}</b><span class="ar">${esc([mix ? inst(s) : '', subl(s)].filter(Boolean).join(' · '))}${mix ? '' : `<span class="ty3">${subl(s) ? ' · ' : ''}${TY[m.type] || m.type}</span>`}</span></div></div><span class="ty2">${TY[m.type] || m.type}</span><span class="k">${keyDot(s)}</span>${R ? '' : `<span class="dt">${day(Store.addedOf(s))}</span>`}${picking ? `<span class="mo"><span class="ck">${ic('check', 16)}</span></span>` : `<button class="mo" aria-label="Options for ${esc(s.title)}">${ic('more', 20)}</button>`}${grip ? `<button class="hdl" aria-label="Move ${esc(s.title)}. Drag, or use the arrow keys.">${ic('grip', 22)}</button>` : ''}</div>`; }, N = !set && $('home').scrollTop < 5 ? 40 : 1e9, L = $('list'), my = rows.n = (rows.n || 0) + 1; // long lists: what fits on screen first, the rest right after
  if (r.length > N) { let k = N; const more = () => { if (my !== rows.n || $('list') !== L) return; const h = document.createElement('template'); h.innerHTML = r.slice(k, k + 50).map((s, i) => row(s, i + k)).join(''); L.append(h.content); if ((k += 50) < r.length) setTimeout(more, 12); }; setTimeout(more, 60); }
  $('list').innerHTML = r.slice(0, N).map(row).join('') || (q ? '<p class="mute" style="padding:18px 2px">No results</p>' : R ? '<p class="mute" style="padding:18px 2px">Nothing in this folder yet. Tap Add Songs to pick from your guitar and piano music.</p>' : `<p class="mute" style="padding:18px 2px">${folder ? 'No songs' : 'No songs yet. Tap + to add one.'}</p>`);
}
const keyDot = s => { const p = Art.print(s); return p.key ? `<i class="kd" style="--h:${p.hue}"></i>${esc(p.key)}` : ''; };
let later = 0; const refresh = () => { if (tabOf[sec] === 'home' && !$('home').hidden && Date.now() < deckTouch + 700) { clearTimeout(later); later = setTimeout(refresh, 800); return; } if ($('home').hidden || picking || dragging || $('dlg').open || $('ask').open || !$('pop').hidden || document.activeElement === $('q')) return; const y = $('home').scrollTop, t = tabOf[sec], X = [...document.querySelectorAll('.shelf')].map(e => e.scrollLeft); if (t === 'songs') { sideFill(); rows(); } else if (t === 'home') front(); else if (t === 'artists') artistsPage(); else if (t === 'artist') artistPage(); document.querySelectorAll('.shelf').forEach((e, i) => e.scrollLeft = X[i] || 0); $('home').scrollTop = y; };
addEventListener('library', refresh); let rt; addEventListener('artwork', () => { clearTimeout(rt); rt = setTimeout(() => { refresh(); if (cur) { const h = document.querySelector('.hd'); if (h) h.outerHTML = head(cur, headMeta.replace(/<span>Tempo <b>.*?<\/b><\/span>/, '') + (cur.tempo ? `<span>Tempo <b>${esc(cur.tempo)}</b></span>` : '')); } }, 250); });

// ===== Home, artists =====
const mineNow = () => Store.songs().filter(s => Store.secOf(s) === sec), byAdded = l => l.filter(Store.addedOf).sort((a, b) => Store.addedOf(b) - Store.addedOf(a));
const names2 = () => { const m = new Map(); mineNow().forEach(s => { if (Art.real(s.artist)) { const k = Art.norm(s.artist); m.has(k) || m.set(k, s.artist); } }); return [...m.values()].sort((a, b) => a.localeCompare(b)); };
const facePic = a => { const f = Art.face(a), d = Art.drawn({ id: 'a', title: a }); return f ? `<img class="fc" src="${esc(f.u)}" alt="" loading="lazy">` : `<div class="fc" style="background:linear-gradient(160deg,color-mix(in srgb,${d.c} 70%,#fff),${d.c})">${esc([...a][0] || '')}</div>`; };
const arCard = a => `<button class="card ar" data-a="${esc(a)}">${facePic(a)}<b>${esc(a)}</b></button>`;
const shelf = (t, h, to = '') => h ? `<div class="sh">${to ? `<button data-to="${to}">${t}${ic('chev', 18)}</button>` : `<h2>${t}</h2>`}</div><div class="shelf">${h}</div>` : '';
function leafBody(s) { // a peek at the real page: first chords and words, or the opening notes on a staff
  if (s.kind === 'chords') { const L = []; for (const b of Mu.sheet(s.body || '').blocks) { if (L.length > 13) break; if (b.type === 'tab') b.lines.forEach(l => L.push(`<div>${esc(l)}</div>`)); else if (b.type === 'line') { if (b.chords.length) { let t = '', n = (s.capo || 0) + (s.tr || 0) - (s.capoNow ?? s.capo ?? 0); b.chords.forEach(c => { t = t.padEnd(Math.max(t.length ? t.length + 1 : 0, c.at)) + (c.c ? Mu.shift(c.c, n) : c.t); }); L.push(`<div class="lc">${esc(t)}</div>`); } if (b.lyric.trim()) L.push(`<div>${esc(b.lyric)}</div>`); } else if (b.type === 'gap') L.push('<div>&nbsp;</div>'); } return `<div class="pv">${L.slice(0, 14).join('')}</div>`; }
  const N = Art.print(s).notes; if (!N?.length) return `<div class="pv nt">${Art.symbol(s)}</div>`; const st = m => Math.floor(m / 12) * 7 + [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][m % 12]; let g = '';
  for (let r = 0; r < 3; r++) { const y0 = 52 + r * 66, R = N.slice(r * 12, r * 12 + 12); for (let i = 0; i < 5; i++) g += `<path d="M6 ${y0 - i * 8}H294" opacity=".35"/>`; const lo = R.length && Math.min(...R) < 57 && sec === 'p' ? 43 : 64; R.forEach((m, i) => { let k = st(m) - st(lo); while (k > 11) k -= 7; while (k < -4) k += 7; const y = y0 - k * 4, x = 22 + i * 23; g += `<ellipse cx="${x}" cy="${y}" rx="4.800" ry="3.500" transform="rotate(-18 ${x} ${y})" fill="currentColor"/><path d="M${k < 4 ? x + 4.500 : x - 4.500} ${y}v${k < 4 ? -23 : 23}" stroke-width="1.3"/>`; }); }
  return `<div class="pv nt"><svg viewBox="0 0 300 200" fill="none" stroke="currentColor">${g}</svg></div>`;
}
const leaf = s => { const p = Art.print(s), c = Art.own(s); return `<button class="leaf" data-id="${esc(s.id)}" data-h="${p.hue}" style="--h:${p.hue}"><div class="lt2"><div><h2>${esc(s.title)}</h2><p>${esc(subl(s))}</p></div>${c ? `<img class="cv" src="${esc(c.u)}" alt="">` : Art.symbol(s)}</div>${leafBody(s)}<div class="lf"><span>${keyDot(s)}</span><span>${{ Score: 'Score', Sheet: 'Sheet music' }[info(s).type] || info(s).type}</span></div></button>`; };
let deckAt = {};
function front() {
  const L = mineNow(), rec = ls.get('recent', []).map(Store.get).filter(s => s && Store.secOf(s) === sec), add = byAdded(L), D = [...new Set([...rec.slice(0, 5), ...add.slice(0, 5), ...L.filter(s => s.fav), ...L.filter(s => s.id.startsWith('st-')).sort((a, b) => (a.level || 0) - (b.level || 0))])], F = Store.folders(), nx = sec === 'p' && nextL(), K = new Map(); L.forEach(s => { const p = Art.print(s); if (p.key) { const k = K.get(p.key) || { n: 0, h: p.hue, i: p.i }; k.n++; K.set(p.key, k); } });
  $('ta').innerHTML = `<div class="glass row2"><button id="a5" aria-label="Settings">${ic('gear')}</button><button id="a3" aria-label="Add">${ic('plus', 24)}</button></div>`; $('a3').onclick = () => editor(null); $('a5').onclick = e => settings(e.currentTarget);
  const html = `<h1 class="vh">Stand</h1><div class="deck" id="deck">${arranged(D).map(leaf).join('') || `<button class="leaf new" id="nw">${ic('plus', 40)}<h2>Add a song</h2></button>`}</div>` + (nx ? `<button class="lessn" data-to="learn1"><span class="pie" style="--p:${(prog[nx.id] || 0) / GOAL * 100}%"></span><span class="grow"><b>${nx.t}</b><br><span class="mute sm">${nx.d}</span></span>${ic('chev', 18)}</button>` : '') +
    (K.size ? `<div class="sh"><h2>Keys</h2></div><div class="shelf keys">${[...K].sort((a, b) => a[1].i - b[1].i || a[0].localeCompare(b[0])).map(([k, v]) => `<button data-fo="♪${esc(k)}" style="--h:${v.h}"><b>${esc(k)}</b><span>${v.n}</span></button>`).join('')}</div>` : '') + shelf('Folders', F.map(folderTab).join('')) + shelf('Artists', names2().map(arCard).join(''), 'artists') + shelf('New', add.slice(0, 14).map(card).join(''), 'added');
  if (front.last === html && $('deck')) return; front.last = html; $('view').innerHTML = html; // nothing new: leave the page alone
  $('view').onclick = pageTap; if ($('nw')) $('nw').onclick = () => editor(null); deck();
}
const folderTab = f => { const L = Store.inFolder(f); return `<button class="ftab" data-fo="${esc(f)}" style="--h:${L[0] ? Art.print(L[0]).hue : 250}"><span class="fan">${L.slice(0, 3).map(s => `<img src="${esc(Art.cover(s).u)}" alt="">`).join('')}</span><b>${esc(f)}</b><span>${L.length} ${L.length === 1 ? 'song' : 'songs'}</span></button>`; };
// The order you drag the sheets into is kept, and synced like everything else. Songs added later go in front.
const deckIds = () => Store.own.get('gear-deck-' + sec), arranged = D => { const o = deckIds(); if (!o?.ids?.length) return D.slice(0, 12); const M = new Map(mineNow().map(s => [s.id, s])), I = new Set(o.ids), rest = D.filter(s => !I.has(s.id)); return [...rest.filter(s => Store.addedOf(s) > o.at), ...o.ids.map(i => M.get(i)).filter(Boolean), ...rest.filter(s => !(Store.addedOf(s) > o.at))].slice(0, Math.max(12, o.ids.length + 4)); };
let deckTouch = 0; const deckUsed = {}; // until you move it, the deck opens on the first sheet
function deck() { // sheets turn slightly as they pass; the page takes the color of the one in front
  const d = $('deck'); let C = [...d.children]; if (!C.length) return; const still = matchMedia('(prefers-reduced-motion:reduce)').matches; let raf = 0, last = null, up = null;
  const run = () => { raf = 0; if (!d.isConnected || !d.clientWidth) return; const m = d.scrollLeft + d.clientWidth / 2; let best = null, bd = 1e9; const G = C.map(c => (c.offsetLeft + c.offsetWidth / 2 - m) / c.offsetWidth); C.forEach((c, i) => { const g = G[i], a = Math.abs(g); if (a < bd) { bd = a; best = c; } if (c === up?.el) return; if (!still && a < 3) { const t = Math.max(-1.6, Math.min(1.6, g)); c.style.transform = `translateX(${(-t * 15).toFixed(2)}%) translateY(${(Math.min(1.5, a) * 14).toFixed(1)}px) rotate(${(t * 3.200).toFixed(2)}deg) scale(${(1 - Math.min(1.5, a) * .07).toFixed(3)})`; c.style.zIndex = 20 - Math.round(a * 4); } }); if (!up && best && best !== last) { last = best; if (best.dataset.h) hue(best.dataset.h); if (deckUsed[sec]) deckAt[sec] = best.dataset.id; } };
  d.onwheel = () => { deckUsed[sec] = 1; }; d.onscroll = () => { deckTouch = Date.now(); raf ||= requestAnimationFrame(run); }; const k = C.find(c => c.dataset.id === deckAt[sec]); if (k) d.scrollLeft = k.offsetLeft + k.offsetWidth / 2 - d.clientWidth / 2; run();
  // Hold a sheet, or drag it with a mouse, to move it
  const keepOrder = () => { Store.save({ id: 'gear-deck-' + sec, kind: 'gear', at: Date.now(), ids: C.map(c => c.dataset.id) }); };
  const lift = (el, e) => { const r = el.getBoundingClientRect(); up = { el, id: e.pointerId, x: e.clientX, y: e.clientY, gx: e.clientX - r.left - r.width / 2, moved: false }; dragging = true; d.classList.add('mv'); el.classList.add('held'); try { navigator.vibrate?.(8); } catch {} follow(); };
  const follow = () => { if (!up) return; const { el } = up, W = el.offsetWidth, edge = Math.min(90, d.clientWidth * .16), v = up.x < edge ? up.x - edge : up.x > d.clientWidth - edge ? up.x - d.clientWidth + edge : 0; if (v) d.scrollLeft += v * .16; const cx = up.x - up.gx + d.scrollLeft, i = C.indexOf(el), to = Math.max(0, Math.min(C.length - 1, Math.floor((cx - C[0].offsetLeft) / W))); if (to !== i) { up.moved = true; d.insertBefore(el, to > i ? C[to].nextSibling : C[to]); C = [...d.children]; } el.style.zIndex = 60; el.style.transform = `translate(${(cx - el.offsetLeft - W / 2).toFixed(1)}px,${Math.max(-6, Math.min(16, (up.y - up.y0 || 0) * .3)) - 4}px) scale(1.03) rotate(-1.2deg)`; run(); up.raf = requestAnimationFrame(follow); };
  const drop = ok => { if (!up) return; const { el, moved } = up; cancelAnimationFrame(up.raf); up = null; dragging = false; deckTouch = Date.now(); el.classList.remove('held'); d.classList.remove('mv'); d.dataset.quiet = Date.now(); if (ok && moved) { keepOrder(); d.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - d.clientWidth / 2, behavior: still ? 'auto' : 'smooth' }); } run(); };
  let hold = 0, p0 = null; d.onpointerdown = e => { deckUsed[sec] = 1; deckTouch = Date.now() + 6e4; const el = e.target.closest('.leaf[data-id]'); if (!el || e.button || C.length < 2 || up) return; p0 = { el, x: e.clientX, y: e.clientY, id: e.pointerId, mouse: e.pointerType === 'mouse' }; clearTimeout(hold); if (!p0.mouse) hold = setTimeout(() => { if (p0) { lift(p0.el, { pointerId: p0.id, clientX: p0.x, clientY: p0.y }); up.y0 = p0.y; } }, 380); };
  const mv = e => { if (up && e.pointerId === up.id) { up.x = e.clientX; up.y = e.clientY; } else if (p0 && e.pointerId === p0.id && Math.hypot(e.clientX - p0.x, e.clientY - p0.y) > (p0.mouse ? 6 : 9)) { clearTimeout(hold); if (p0.mouse) { lift(p0.el, { pointerId: p0.id, clientX: p0.x, clientY: p0.y }); up.y0 = p0.y; up.x = e.clientX; } p0 = null; } }, end = e => { deckTouch = Date.now(); clearTimeout(hold); p0 = null; if (up && e.pointerId === up.id) drop(e.type === 'pointerup'); if (!d.isConnected) off(); }, off = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); };
  deck.off?.(); deck.off = off; addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end); d.addEventListener('touchmove', e => { if (up) e.preventDefault(); }, { passive: false }); d.oncontextmenu = d.ondragstart = e => e.preventDefault();
  d.onkeydown = e => { const el = e.target.closest('.leaf[data-id]'), k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!el || !k) return; const i = C.indexOf(el), to = i + k; if (to < 0 || to >= C.length) return; e.preventDefault(); if (e.altKey) { d.insertBefore(el, k > 0 ? C[to].nextSibling : C[to]); C = [...d.children]; keepOrder(); el.focus(); run(); } else C[to].focus(); };
}
function pageTap(e) {
  const t = e.target.closest('[data-id],[data-a],[data-fo],[data-to]'); if (!t || t.closest('#side') || !/^(home|artists?)$/.test(tabOf[sec])) return; const d = t.dataset;
  if (e.target.closest('.mo')) return songMenu(e.target.closest('.mo'), Store.get(d.id)); if (d.id) { const D = t.closest('.deck'); if (D) { if (Date.now() - (D.dataset.quiet || 0) < 350) return; deckAt[sec] = d.id; } openFrom(d.id, t); } else if (d.a) go('artist', d.a); else if (d.fo) go('songs', d.fo);
  else if (d.to === 'added') { sort = { by: 'added', dir: -1 }; ls.set('sort2', sort); go('songs'); } else if (d.to === 'learn1') lesson(nextL()); else go(d.to);
}
function artistsPage() { const A = names2(); shell(`<h1 style="margin-bottom:16px">Artists</h1>${A.length ? `<div class="grid">${A.map(arCard).join('')}</div>` : '<p class="mute">No artists yet</p>'}`); $('view').onclick = pageTap; }
function artistPage() {
  const f = Art.face(who), L = mineNow().filter(s => Art.norm(s.artist) === Art.norm(who)), c = f?.c || '#333338'; if (L[0]) hue(Art.print(L[0]).hue);
  $('tl').innerHTML = `<button class="glass ib" id="fb" style="padding:0" aria-label="Back">${ic('back')}</button>`; $('fb').onclick = () => go('artists'); $('sect').hidden = true; $('view').dataset.from = '';
  $('view').innerHTML = `<div class="hd ah" style="--c:${c}"><img class="ph ${f ? '' : 'bl'}" src="${esc(f ? f.u : L[0] ? Art.cover(L[0]).u : '')}" alt=""><h1>${esc(who)}</h1></div><h2 class="on" style="margin-bottom:14px">Songs</h2><div class="grid">${L.map(card).join('')}</div>${f?.link ? `<p class="cr">Photo: <a href="${esc(f.link)}" target="_blank" rel="noopener">${esc(f.by || 'Wikimedia Commons')}</a>${f.lic ? ', ' + esc(f.lic) : ''}, cropped</p>` : ''}`; $('view').onclick = pageTap;
}
function settings(a) { pop(a, `${tog('s0', 'Liquid Glass', ls.get('glass', true))}${tog('s6', 'Dark Sheet Music', ls.get('dsm', true))}${tog('s5', 'Pencil Always Draws', Ink.auto)}${deckIds()?.ids?.length ? `<button class="li" id="s7">${ic('undo')}Reset Stand Order</button>` : ''}${hosted ? '<hr>' : tog('s1', 'Download Artwork', ls.get('art', true)) + `<button class="li" id="s2">${ic('photo')}Find Missing Artwork</button><hr>`}${hosted ? '' : `<button class="li" id="s4">${ic('sync')}<span class="grow">Sync Devices</span><span class="mute sm">${Cloud.on() ? 'On' : 'Off'}</span></button>`}<button class="li" id="s3">${ic('save')}Back Up Library</button>`, () => { onTog('s0', v => { ls.set('glass', v); document.body.classList.toggle('plain', !v); }); onTog('s5', v => { Ink.auto = v; }); if ($('s7')) $('s7').onclick = () => { Store.save({ id: 'gear-deck-' + sec, kind: 'gear', at: 0, ids: [] }); unpop(); if (!cur) home(); }; onTog('s6', v => { ls.set('dsm', v); document.body.classList.toggle('dsm', v); }); onTog('s1', v => { ls.set('art', v); if (v) Art.sweep(); }); if ($('s2')) $('s2').onclick = () => { unpop(); if (navigator.onLine === false) return toast('You’re offline'); Store.songs().filter(s => s.art?.none).forEach(s => { const n = { ...s }; delete n.art; Store.save(n); }); ls.set('art', true); Art.sweep(); toast('Looking for artwork'); }; $('s3').onclick = () => { unpop(); backup(); }; if ($('s4')) $('s4').onclick = () => Cloud.panel(); }, 1); }

// Song header, shared by chord sheets and scores
let headMeta = ''; function head(s, meta) { headMeta = meta; const p = Art.print(s), c = Art.own(s), A = c && s.art; return `<div class="hd" style="--h:${p.hue}">${c ? `<div class="bw"><img class="bk" src="${esc(c.u)}" alt=""></div>` : '<div class="bw"></div>'}${Art.symbol(s, 'big2')}<div class="hi">${c ? `<img class="cv" src="${esc(c.u)}" alt="">` : ''}<div class="grow"><h1>${esc(s.title)}</h1>${s.artist ? `<button class="by" data-by="1">${esc(s.artist)}</button>` : ''}<div class="meta">${setNow ? `<span>${setNow.at}</span>` : ''}${p.key && s.kind !== 'chords' ? `<span>Key <b>${esc(p.key)}</b></span>` : ''}${s.kind === 'score' ? meta : meta.replace(/<span>Tempo <b>(.*?)<\/b><\/span>/, '<button class="tpo" aria-label="Change the tempo, now $1">Tempo <b>$1</b></button>')}${s.tone ? `<span>Tone <b>${esc(s.tone.name || s.tone.slot)}</b></span>` : ''}${A?.alb ? `<span>${esc(A.alb)}${A.y ? ', ' + esc(A.y) : ''}</span>` : ''}</div></div></div></div>`; }
document.addEventListener('click', e => { if (e.target.closest('[data-by]') && cur && Art.real(cur.artist)) go('artist', cur.artist); });
function openFrom(id, el, set = null) { // the cover glides from the list into the header
  const i = el?.querySelector('.cv,.sy'); if (!i || !document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) return openSong(id, set);
  i.style.viewTransitionName = 'cover'; document.startViewTransition(() => { i.style.viewTransitionName = ''; openSong(id, set); const c = (document.querySelector('.hd .cv') || document.querySelector('.hd .sy')); if (c) c.style.viewTransitionName = 'cover'; }).finished.catch(() => {}).then(() => { const c = (document.querySelector('.hd .cv') || document.querySelector('.hd .sy')); if (c) c.style.viewTransitionName = ''; });
}
function artPick(s) {
  const D = $('dlg'); D.oninput = null; D.innerHTML = `<div class="row"><h2 class="grow">Artwork</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div>${hosted ? '' : `<form id="af" class="find" style="margin:12px 0 0">${ic('find', 20)}<input type="search" id="aq" aria-label="Search albums" style="background:var(--cell)" value="${esc([Art.real(s.artist) ? s.artist : '', Art.tidyT(s.title)].filter(Boolean).join(' '))}"></form><div class="pk" id="ar"></div>`}<div class="row" style="margin-top:16px"><button class="sec" id="ap">${ic('photo', 18)} Choose Photo</button>${s.art && !s.art.none ? '<button class="sec dng" id="an2">Remove</button>' : ''}</div>`; if (!D.open) D.showModal();
  const done = () => { D.close(); const n = Store.get(s.id); if (cur?.id === s.id) cur = n; dispatchEvent(new Event('artwork')); }; $('ex').onclick = () => D.close(); if ($('an2')) $('an2').onclick = () => { Store.save({ ...Store.get(s.id), art: { none: Date.now() + 1e13 } }); done(); };
  $('ap').onclick = () => { const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.onchange = () => f.files[0] && Art.photo(s, f.files[0]).then(done, () => toast('That photo could not be opened')); f.click(); };
  if (hosted) return; const run = async () => { const box = $('ar'); box.innerHTML = '<p class="mute">Searching</p>'; try { const R = await Art.search($('aq').value); if (!$('ar')) return; box.innerHTML = R.map((g, i) => `<button data-i="${i}"><img class="cv" src="https://coverartarchive.org/release-group/${esc(g.id)}/front-250" alt=""><span>${esc(g.t)}</span><span class="mute">${esc(g.a)}</span></button>`).join('') || '<p class="mute">No results</p>'; box.querySelectorAll('img').forEach(i => i.onerror = () => i.closest('button').remove()); box.onclick = async e => { const b = e.target.closest('[data-i]'); if (!b) return; b.style.opacity = .5; if (await Art.pick(s, R[+b.dataset.i])) done(); else { b.style.opacity = ''; toast('That cover could not be saved'); } }; } catch { if ($('ar')) box.innerHTML = '<p class="mute">Couldn’t reach the album database. Try again in a minute.</p>'; } };
  $('af').onsubmit = e => { e.preventDefault(); run(); }; run();
}

// Select several songs, then move or delete them
function startSelect() { picking = new Set(); rows(); pickBar(); }
function endSelect() { if (!picking) return; picking = null; $('tools').hidden = true; $('dock').hidden = false; if ($('a1')) { $('a1').innerHTML = ic('more'); $('a1').onclick = e => sortMenu(e.currentTarget); } }
function pickBar() {
  const n = picking.size; $('a1').textContent = 'Done'; $('a1').onclick = () => { endSelect(); rows(); }; $('dock').hidden = true; const t = $('tools'); t.hidden = false; t.className = 'glass'; t.style.bottom = '';
  t.innerHTML = `<span class="lbl" style="padding:0 12px">${n || 'None'} selected</span><button id="p1" ${n ? '' : 'disabled style="opacity:.4"'}>${ic('folder', 20)}Folders</button><button id="p2" class="dng" ${n ? '' : 'disabled style="opacity:.4"'}>${ic('trash', 20)}Delete</button>`;
  const ids = () => [...picking].map(Store.get).filter(Boolean); $('p1').onclick = e => folderMenu(e.currentTarget, ids()); $('p2').onclick = () => remove(ids());
}
function folderMenu(a, L) { // tick every folder these songs belong in
  const ids = L.map(s => s.id), all = f => { const I = new Set(Store.inFolder(f).map(s => s.id)); return ids.every(i => I.has(i)); }, put = f => { (all(f) ? Store.takeOut : Store.addTo)(f, ids); if (!cur) { sideFill(); if (tabOf[sec] === 'songs') rows(); } };
  const draw = () => pop(a, `<h2>Folders</h2>${Store.folders().map(f => `<button class="li" data-f="${esc(f)}" role="menuitemcheckbox" aria-checked="${all(f)}"><span style="width:20px;display:flex;color:var(--ac)">${all(f) ? ic('check', 20) : ''}</span><span class="grow">${esc(f)}</span></button>`).join('')}<hr><button class="li" id="nf3" style="color:var(--ac)">${ic('plus', 20)}New Folder</button>`, p => p.onclick = e => { const b = e.target.closest('[data-f]'); if (b) { put(b.dataset.f); draw(); } else if (e.target.closest('#nf3')) { unpop(); newFolder(f => { put(f); toast(`Added to ${f}`); }); } }, 1); draw();
}
function ask(title, val, cb) {
  const D = $('ask'); D.innerHTML = `<h2 style="text-align:center">${title}</h2><input class="inp" id="an" value="${esc(val)}" maxlength="60" aria-label="Name" style="margin:14px 0"><div class="row"><button class="sec grow" id="ax">Cancel</button><button class="cta grow" id="ao">Save</button></div>`; D.showModal(); $('an').focus(); $('an').select();
  $('ax').onclick = () => D.close(); $('ao').onclick = () => { const v = $('an').value.trim(); if (!v || /^[★♪]/.test(v)) return $('an').focus(); D.close(); cb(v); }; $('an').onkeydown = e => { if (e.key === 'Enter') $('ao').click(); };
}
const newFolder = cb => ask('New Folder', '', n => { Store.addFolder(n); cb(n); });
function songMenu(a, s) {
  const S = Store.secOf(s), open = cur && cur.id === s.id, upd = n => { if (open) cur = n; Store.save(n); };
  pop(a, `${open && !setNow ? '' : `<button class="li" id="m0">${ic('star')}${s.fav ? 'Remove from Favorites' : 'Add to Favorites'}</button>`}<button class="li" id="m1">${ic('folder')}Folders</button>${!open && tabOf[sec] === 'songs' && real(folder) ? `<button class="li" id="m6">${ic('x')}Take Out of Folder</button>` : ''}<button class="li" id="m2">${ic('text')}Edit</button>${open ? `<button class="li" id="m7">${ic('edit')}Mark Up</button>${Ink.any ? tog('m8', 'Show Markings', !Ink.off) : ''}` : ''}<button class="li" id="m5">${ic('photo')}Artwork</button><button class="li" id="m9">${ic('amp')}<span class="grow">Gear</span>${s.tone ? `<span class="mute sm">${esc(s.tone.name || 'Preset ' + s.tone.slot)}</span>` : ''}</button><button class="li" id="m3">${ic('move')}Move to ${S === 'g' ? 'Piano' : 'Guitar'}</button><hr><button class="li dng" id="m4">${ic('trash')}Delete</button>`, () => {
    if ($('m0')) $('m0').onclick = () => { upd({ ...s, fav: !s.fav }); unpop(); refresh(); if (open && $('fav')) { $('fav').style.color = cur.fav ? 'var(--ac)' : ''; $('fav').querySelector('path').setAttribute('fill', cur.fav ? 'currentColor' : 'none'); } }; onTog('m8', v => Ink.show(v)); if ($('m7')) $('m7').onclick = () => { unpop(); Ink.enter(); }; if ($('m6')) $('m6').onclick = () => { const f = folder, I = Store.inFolder(f).map(x => x.id); Store.takeOut(f, [s.id]); unpop(); refresh(); toast(`Took out ${s.title}`, 'Undo', () => { Store.order(f, I); refresh(); }); }; $('m1').onclick = () => folderMenu(a, [s]); $('m2').onclick = () => { unpop(); editor(s); }; $('m5').onclick = () => { unpop(); artPick(s); }; $('m9').onclick = () => { unpop(); Gear.songGear(s); };
    $('m3').onclick = () => { const n = { ...s, sec: S === 'g' ? 'p' : 'g' }; upd(n); unpop(); if (open) { sec = n.sec; openSong(n.id, setNow); } else refresh(); toast(`Moved to ${n.sec === 'g' ? 'Guitar' : 'Piano'}`); }; $('m4').onclick = () => { unpop(); remove([s]); };
  }, 1);
}
function remove(L) {
  L.forEach(s => Store.save({ ...s, deleted: true })); home();
  toast(L.length === 1 ? `Deleted ${L[0].title}` : `Deleted ${L.length} songs`, 'Undo', async () => { for (const s of L) { const f = { ...s }; delete f.deleted; const x = await Store.getLocal(s.id); if (x) Store.putFile(s.id, { ...x, synced: false }); Store.save(f, true); } home('songs'); });
}

// ===== Opening a song =====
const patch = p => { cur = { ...cur, ...p }; Store.save(cur); };
function openSong(id, set = null) {
  const s = Store.get(id); if (!s) return; sec = Store.secOf(s); setNow = set; ls.set('recent', [id, ...ls.get('recent', []).filter(x => x !== id)].slice(0, 24)); stage(set ? set.f : tabOf[sec] === 'home' ? 'Stand' : tabOf[sec] === 'artist' ? who : 'Songs'); cur = s; hue(Art.print(s).hue);
  const I = set ? set.ids.filter(Store.get) : [], at = I.indexOf(id), nx = Store.get(I[at + 1]); if (set) set.at = `${at + 1} of ${I.length}`; // playing through a folder: step to the next song without going back
  $('ta').innerHTML = (set ? `<div class="glass row2 stp"><button id="pv" aria-label="Previous song" ${at > 0 ? '' : 'disabled'}>${ic('back')}</button><button id="nx" aria-label="Next song${nx ? ': ' + esc(nx.title) : ''}" ${nx ? '' : 'disabled'}><span>${esc(nx?.title || '')}</span>${ic('fwd')}</button></div>` : '') + `<div class="glass row2 ${set ? 'ins' : ''}"><button id="fav" aria-label="Favorite">${ic('star')}</button><button id="mor" aria-label="More">${ic('more')}</button></div>`;
  if (set) { $('pv').onclick = () => openSong(I[at - 1], set); $('nx').onclick = () => openSong(I[at + 1], set); }
  const fv = () => { $('fav').style.color = cur.fav ? 'var(--ac)' : ''; $('fav').querySelector('path').setAttribute('fill', cur.fav ? 'currentColor' : 'none'); }; fv();
  $('fav').onclick = () => { patch({ fav: !cur.fav }); fv(); }; $('mor').onclick = e => songMenu(e.currentTarget, cur);
  if (s.tempo) setBpm(+s.tempo); Gear.song(s);
  if (s.kind === 'chords') chordView(); else if (s.kind === 'score') scoreView(); else pageView();
}

// ===== Chord and tab sheet =====
let size = ls.get('size', 18), simple = ls.get('simple', false), cols = ls.get('cols', false), sc = null, lock = null, seqNow = [];
const scr = () => `${ic('dn')}<span>Scroll</span><b class="spn">${cur?.speed || 8}</b>`, trT = n => (n > 0 ? '+' : '−') + Math.abs(n);
function chordView() {
  leave = () => scroll(false); hue(Art.print(cur).hue); const pl = $('play'), isG = sec === 'g', p = Mu.sheet(cur.body || ''), k = Mu.key(p.seq), type = Store.typeOf(cur);
  const sound = (cur.capo || 0) + (cur.tr || 0), capo = cur.capoNow ?? cur.capo ?? 0, n = isG ? sound - capo : sound, sk = k && { root: Mu.mod(k.root + sound), mode: k.mode }, flat = Mu.useFlats(k && { root: Mu.mod(k.root + n), mode: k.mode });
  const f = c => { const x = Mu.shift(c, n, flat); return simple ? Mu.simplify(x) : x; }; seqNow = p.seq.map(f); const uniq = [...new Set(seqNow)];
  let i = 0; const ch = c => c.c ? `<button class="c" data-c="${esc(f(c.c))}" data-i="${i++}">${esc(f(c.c))}</button>` : `<span class="x">${esc(c.t)}</span>`;
  const line = b => {
    if (!b.chords.length) return `<div class="l">${esc(b.lyric)}</div>`; if (!b.lyric.trim()) return `<div class="l row" style="gap:.2em 1.2em">${b.chords.map(ch).join('')}</div>`;
    const last = b.chords[b.chords.length - 1].at, t = b.lyric.length <= last ? b.lyric.padEnd(last + 1) : b.lyric; let o = '', pos = 0; const cs = b.chords.slice();
    const W = []; { let q = 0, need = 0; const len = c => c.c ? f(c.c).length : c.t.length; for (const w of t.match(/\S+\s*|\s+/g)) { // a chord longer than its word reaches over the next words when there's room before the next chord, so the lyric keeps its spacing
      const end = q + w.length; if (q < need) W[W.length - 1] += w; else W.push(w); for (let j = 0; j < b.chords.length; j++) { const c = b.chords[j]; if (c.at >= q && c.at < end) { const nx = b.chords[j + 1]?.at ?? 1e9, to = c.at + len(c) + 1; if (to <= nx) need = Math.max(need, to); } } q = end; } }
    for (const w of W) { const end = pos + w.length, ins = []; while (cs.length && cs[0].at < end) ins.push(cs.shift()); const cuts = [...new Set([pos, ...ins.map(c => c.at)])]; o += '<span class="w">' + cuts.map((c, j) => `<span class="gg">${ins.filter(q => q.at === c).map(ch).join('')}<span>${esc(t.slice(c, cuts[j + 1] ?? end)) || ' '}</span></span>`).join('') + '</span>'; pos = end; }
    return `<div class="l">${o}</div>`;
  };
  let html = '', op = false; for (const b of p.blocks) { if (b.type === 'head' || (b.type === 'gap' && op)) { if (op) html += '</div>'; op = false; if (b.type === 'gap') { html += '<div style="height:.7em"></div>'; continue; } } if (!op) { html += '<div class="b">'; op = true; } html += b.type === 'head' ? `<h3>[${esc(b.text)}]</h3>` : b.type === 'tab' ? `<div class="tab">${esc(b.lines.join('\n'))}</div>` : b.type === 'line' ? line(b) : ''; } if (op) html += '</div>';
  const keyT = sk ? Mu.rootName(sk.root, !!sk.mode) + sk.mode : '', y = pl.scrollTop;
  pl.innerHTML = head(cur, `<span>${type}</span>${keyT ? `<span>Key <b>${keyT}</b></span>` : ''}${isG ? `<span>Capo <b>${capo || 'None'}</b></span>` : ''}${cur.tempo ? `<span>Tempo <b>${esc(cur.tempo)}</b></span>` : ''}`) + `<div class="sheet u">${uniq.length ? `<div class="strip">${uniq.map(c => `<button class="cd" data-c="${esc(c)}">${isG && Mu.shapes(c)[0] ? diagram(Mu.shapes(c)[0], c).replace('<button class="dg"', '<span class="dgx"').replace('</button>', '</span>').replace('<svg', '<svg width="84"') + '<br>' : ''}${esc(c)}</button>`).join('')}</div>` : ''}${type === 'Tab' && n ? '<p class="mute sm" style="margin-bottom:12px">Tab lines don’t transpose.</p>' : ''}<div class="body ${cols ? 'cols' : ''}" style="font-size:${size}px">${html}</div></div>`; pl.scrollTop = y; Ink.paint(); Ink.watch(pl.querySelector('.body'));
  pl.onclick = e => { const c = e.target.closest('[data-c]'); if (c) return chordPop(c, c.dataset.c); if (!e.target.closest('button,a,.tab') && sc) document.body.classList.toggle('quiet'); };
  $('tools').hidden = false; $('tools').className = 'glass'; $('tools').style.bottom = '';
  $('tools').innerHTML = `<button id="t1" class="keep">${scr()}</button><button id="t2" class="keep" hidden aria-label="Slower">−</button><span class="lbl keep" id="t3" hidden></span><button id="t4" class="keep" hidden aria-label="Faster">+</button><span class="sp"></span><button id="t5" aria-label="Lower the key">−</button><button id="t6">${keyT ? 'Key ' + keyT : 'Key'}${cur.tr ? `<b class="trn" aria-label="Transposed ${trT(cur.tr)}">${trT(cur.tr)}</b>` : ''}</button><button id="t7" aria-label="Raise the key">+</button>${isG ? `<span class="sp"></span><button id="t8">${capo ? 'Capo ' + capo : 'Capo'}</button>` : ''}<span class="sp"></span><button id="t9" aria-label="Text options">${ic('text')}</button>${Ink.btn()}`;
  const tr = d => { let t = (cur.tr || 0) + d; if (Math.abs(t) > 11) t = 0; patch({ tr: t }); chordView(); }, sp = d => { patch({ speed: Math.max(1, Math.min(40, (cur.speed || 8) + d)) }); $('t3').textContent = 'Speed ' + cur.speed; };
  $('t1').onclick = () => scroll(!sc); $('t2').onclick = () => sp(-1); $('t4').onclick = () => sp(1); $('t5').onclick = () => tr(-1); $('t7').onclick = () => tr(1);
  $('t6').onclick = e => sk && pop(e.currentTarget, `<h2>Key of ${keyT}</h2>${cur.tr ? `<p class="mute" style="padding:0 10px 8px">${cur.tr > 0 ? 'Up' : 'Down'} ${Math.abs(cur.tr)} half ${Math.abs(cur.tr) === 1 ? 'step' : 'steps'} from ${Mu.rootName(k.root + (cur.capo || 0), !!k.mode)}${k.mode}</p>` : ''}<div>${Mu.inKey(sk.root, !!sk.mode).map(x => { const used = p.seq.some(c => { const q = Mu.parse(c); return Mu.mod(q.root + sound) === Mu.parse(x.sym).root; }); return `<div class="li" style="min-height:38px;${used ? 'font-weight:750' : 'font-weight:450;opacity:.6'}"><span style="width:54px">${x.num}</span>${x.sym}</div>`; }).join('')}</div>${cur.tr ? `<button class="cta" id="k0" style="margin-top:12px;width:100%">Original Key</button>` : ''}`, () => { if ($('k0')) $('k0').onclick = () => { unpop(); patch({ tr: 0 }); chordView(); }; });
  if (isG) $('t8').onclick = e => pop(e.currentTarget, `<h2>Capo</h2><div class="qs">${[...Array(10)].map((_, i) => `<button data-n="${i}" class="${i === capo ? 'on' : ''}" style="min-width:58px">${i || 'None'}</button>`).join('')}</div>`, q => q.onclick = e => { const b = e.target.closest('[data-n]'); if (b) { unpop(); patch({ capoNow: +b.dataset.n }); chordView(); } });
  $('t9').onclick = e => pop(e.currentTarget, `<div class="li"><span class="grow">Text Size</span><span class="st2"><button id="z1" aria-label="Smaller">−</button><b id="z2">${size}</b><button id="z3" aria-label="Bigger">+</button></span></div>${tog('z4', 'Simplify Chords', simple)}${tog('z5', 'Two Columns', cols)}`, () => { const z = d => { size = Math.max(13, Math.min(40, size + d)); ls.set('size', size); $('z2').textContent = size; document.querySelector('.body').style.fontSize = size + 'px'; }; $('z1').onclick = () => z(-1); $('z3').onclick = () => z(1); onTog('z4', v => { simple = v; ls.set('simple', v); chordView(); }); onTog('z5', v => { cols = v; ls.set('cols', v); document.querySelector('.body').classList.toggle('cols', v); }); });
}
function chordPop(a, c) {
  const T = Mu.tones(c); document.querySelectorAll('.c.cur').forEach(x => x.classList.remove('cur')); if (a.classList.contains('c')) a.classList.add('cur');
  const V = Mu.voicing(Mu.parse(c), 0), L = 36 + (Mu.parse(c).bass ?? Mu.parse(c).root);
  pop(a, `<div class="row"><h2 class="grow" style="margin:0">${esc(c)}</h2><button class="sec" id="cp1">All Shapes</button></div><p class="mute" style="margin:6px 0 10px">${T.map(t => t.note).join('  ')}</p>${sec === 'g' ? `<div class="row" style="flex-wrap:nowrap;overflow-x:auto;gap:2px">${Mu.shapes(c).slice(0, 5).map(v => `<div style="width:122px;flex:none">${diagram(v, c)}</div>`).join('')}</div>` : '<div id="cpk"></div>'}`, () => {
    $('cp1').onclick = () => showChord(c);
    if (sec === 'p') { const m = { [L]: 'lh2' }, l = { none: 1 }; V.forEach(x => m[x] = 'rh'); [L, ...V].forEach(x => { const t = T.find(t => t.pc === x % 12); l[x] = t ? t.note : Mu.name(x); }); kb($('cpk'), { lo: 36, hi: 79, h: 130, marks: m, labels: l }); }
  });
  if (sec === 'g') { const s = Mu.shapes(c)[0]; if (s) Snd.strum(s.fr); } else [L, ...V].forEach(m => Snd.play(m, 'p', 0, .4));
}
function scroll(on) {
  if (sc) cancelAnimationFrame(sc); sc = null; if (lock) { lock.release().catch(() => {}); lock = null; } document.body.classList.toggle('quiet', on);
  if (on) { const pg = $('sv').classList.contains('off') ? $('play') : $('sv'); let y = pg.scrollTop, t0 = 0, set = y; const go = t => { if (Math.abs(pg.scrollTop - set) > 3) y = pg.scrollTop; if (t0) y += (cur.speed || 8) * 2.4 * Math.min(.1, (t - t0) / 1000); t0 = t; pg.scrollTop = y; set = pg.scrollTop; if (y >= pg.scrollHeight - pg.clientHeight - 1) return scroll(false); sc = requestAnimationFrame(go); }; sc = requestAnimationFrame(go); awake(); }
  if (!$('s1') && $('t1') && $('t3')) { $('t1').classList.toggle('on', on); $('t1').innerHTML = on ? ic('pause') : scr(); ['t2', 't3', 't4'].forEach(i => $(i).hidden = !on); $('t3').textContent = 'Speed ' + (cur?.speed || 8); }
}
const awake = () => { try { navigator.wakeLock?.request('screen').then(l => lock = l).catch(() => {}); } catch {} };
addEventListener('keydown', e => { // page-turner pedals send these keys
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('dlg').open || !cur || Ink.on) return; const pg = document.querySelector('.pages') || ($('sv').classList.contains('off') ? $('play') : $('sv')), x = pg.classList.contains('pages'), h = (x ? pg.clientWidth : pg.clientHeight) * .85, k = e.key, d = ['PageDown', 'ArrowRight', 'ArrowDown'].includes(k) ? 1 : ['PageUp', 'ArrowLeft', 'ArrowUp'].includes(k) ? -1 : 0;
  if (d) pg.scrollBy({ [x ? 'left' : 'top']: h * d, behavior: 'smooth' }); else if (k === ' ' && e.target.tagName !== 'BUTTON') $('t1')?.click(); else return; e.preventDefault();
});

// ===== Metronome, always on screen =====
let bpm = ls.get('bpm', 90), mt = null, nt = 0, bi = 0, taps = [], beats = ls.get('beats', 4), sub = ls.get('sub', 1);
addEventListener('click', e => { const b = e.target.closest?.('.tpo'); if (!b || !cur) return; const show = v => { patch({ tempo: Math.max(30, Math.min(260, Math.round(v))) }); setBpm(cur.tempo); const x = document.querySelector('.tpo b'); if (x) x.textContent = cur.tempo; $('tpv').textContent = cur.tempo; };
  pop(b, `<div class="row" style="flex-wrap:nowrap"><div class="big grow" id="tpv">${cur.tempo}</div><span class="st2"><button id="tp1" aria-label="Slower">−</button><button id="tp2" aria-label="Faster">+</button></span></div><div class="row" style="margin-top:10px"><button class="sec grow" id="tp3">Half</button><button class="sec grow" id="tp4">Double</button></div>`, () => { $('tp1').onclick = () => show(cur.tempo - 1); $('tp2').onclick = () => show(+cur.tempo + 1); $('tp3').onclick = () => show(cur.tempo / 2); $('tp4').onclick = () => show(cur.tempo * 2); }); });
function setBpm(v) { bpm = Math.max(30, Math.min(260, Math.round(v))); $('bpm').textContent = bpm; $('metro').style.setProperty('--b', 60 / bpm + 's'); ls.set('bpm', bpm); if ($('dbt')) Drums.heard(); if ($('mbig')) { $('mbig').textContent = bpm; $('mr').value = bpm; } }
function tick(t, l) { const ac = Snd.ac, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = [1000, 1500, 2100][l]; g.gain.setValueAtTime([.16, .4, .6][l], t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(g).connect(Snd.out); o.start(t); o.stop(t + .06); }
function metro(on, own) {
  clearInterval(mt); mt = null; if (on) setTimeout(Gear.clock, 0); else Gear.clock(); $('metro').classList.toggle('run', on); $('metro').style.setProperty('--b', 60 / bpm + 's'); if ($('mbtn')) $('mbtn').textContent = on ? 'Stop' : 'Start'; if (!on) return Drums.halt(); if (!own) Drums.cue();
  const ac = Snd.audio(); nt = ac.currentTime + .1; bi = 0;
  mt = setInterval(() => { if (Drums.going) return Drums.sched(); if (nt < ac.currentTime - .5) nt = ac.currentTime + .05; while (nt < ac.currentTime + .15) { const b = Math.floor(bi / sub) % beats, main = bi % sub === 0; tick(nt, main ? (b ? 1 : 2) : 0); if (main) setTimeout(() => { if (!mt) return; document.querySelectorAll('#mbs i').forEach((x, i) => x.style.background = i === b ? 'var(--fill)' : ''); }, (nt - ac.currentTime) * 1000); nt += 60 / bpm / sub; bi++; } }, 25);
}
$('metro').onclick = e => pop(e.currentTarget, `<div class="row" style="flex-wrap:nowrap"><div class="big grow" id="mbig">${bpm}</div><span class="st2"><button id="m-" aria-label="Slower">−</button><button id="m+" aria-label="Faster">+</button></span></div><input type="range" id="mr" min="30" max="240" value="${bpm}" aria-label="Tempo"><div id="mbs" class="row" style="gap:6px;flex-wrap:nowrap;margin:6px 0 14px"></div><div class="row"><button class="cta grow" id="mbtn">${mt ? 'Stop' : 'Start'}</button><button class="sec grow" id="mtap" style="background:var(--soft)">Tap</button></div><label class="li" style="margin-top:8px"><span class="grow">Sound</span><select id="mso" style="width:auto;margin:0;max-width:60%">${Drums.opts(Drums.pick)}</select></label><div class="li" style="margin-top:8px"><span class="grow">Beats per Bar</span><span class="st2"><button data-b="-1">−</button><b id="mb">${beats}</b><button data-b="1">+</button></span></div><div class="li"><span class="grow">Clicks per Beat</span><span class="st2"><button data-u="-1">−</button><b id="mu">${sub}</b><button data-u="1">+</button></span></div>`, p => {
  const d = () => $('mbs').innerHTML = [...Array(beats)].map((_, i) => `<i style="flex:1;height:22px;border-radius:6px;background:var(--soft)"></i>`).join(''); d();
  $('mso').onchange = e => { Drums.pick = e.target.value; if (mt) { metro(false); metro(true); } };
  $('m-').onclick = () => setBpm(bpm - 1); $('m+').onclick = () => setBpm(bpm + 1); $('mr').oninput = e => setBpm(+e.target.value); $('mbtn').onclick = () => metro(!mt);
  $('mtap').onpointerdown = () => { const t = performance.now(); if (taps.length && t - taps[taps.length - 1] > 2000) taps = []; taps.push(t); if (taps.length > 6) taps.shift(); if (taps.length > 1) setBpm(60000 * (taps.length - 1) / (t - taps[0])); };
  p.onclick = e => { const b = e.target.closest('[data-b]'), u = e.target.closest('[data-u]'); if (b) { beats = Math.max(1, Math.min(9, beats + +b.dataset.b)); ls.set('beats', beats); $('mb').textContent = beats; bi = 0; d(); } if (u) { sub = Math.max(1, Math.min(4, sub + +u.dataset.u)); ls.set('sub', sub); $('mu').textContent = sub; bi = 0; } };
});

// ===== Add and edit =====
const uid = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function editor(s) {
  unpop(); $('dlg').onclose = null; const F0 = !s && !cur && tabOf[sec] === 'songs' && real(folder) ? folder : '', d = !s && ls.get('draft', null) || {}, v = k => esc(s ? (s[k] ?? '') : d[k] ?? ''), G = sec === 'g', txt = !s || s.kind === 'chords', paste = !s && !!d.body;
  const D = $('dlg'); D.onclick = null; D.oninput = null;
  D.innerHTML = `<div class="row"><h2 class="grow">${s ? 'Edit' : 'Add to ' + (G ? 'Guitar' : 'Piano')}</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div>${F0 ? `<div style="margin-top:12px">${seg('esec', [['g', 'Guitar'], ['p', 'Piano']], sec, 'flat')}</div>` : ''}
  ${s ? '' : `<div class="list" style="margin-top:14px"><button class="r" id="ef">${ic('plus')}<span class="grow">Choose Files<br><span class="mute sm">${G ? 'Guitar Pro, PDF, photo, text, ChordPro' : 'MusicXML, Guitar Pro, PDF, photo'}</span></span></button><button class="r" id="scn">${ic('scan')}<span class="grow">Scan Paper Music<br><span class="mute sm">Straightens, crops and cleans up each page</span></span></button><button class="r" id="pst">${ic('edit')}<span class="grow">Paste Chords or Tab</span></button><button class="r" id="bak">${ic('save')}<span class="grow">Back Up Library</span><span class="mute sm">${esc(Store.state === 'Saved to your account' ? 'Synced' : '')}</span></button></div>`}
  <div id="ep" ${s || paste ? '' : 'hidden'}>${txt ? `<label style="margin-top:12px">${s ? 'Chords, lyrics or tab' : 'Paste here'}<textarea id="e-body" spellcheck="false" autocapitalize="off" autocorrect="off" placeholder="[Verse]&#10;G          C&#10;Chords go above the words">${v('body')}</textarea></label>` : ''}
  <div class="f"><label>Title<input id="e-title" value="${v('title')}"></label><label>Artist<input id="e-artist" value="${v('artist')}"></label>${s ? '' : `<label>Folder<select id="e-fold"><option value="">None</option>${Store.folders().map(f => `<option ${f === F0 ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select></label>`}${txt ? `<label>Capo<input id="e-capo" type="number" inputmode="numeric" min="0" max="11" value="${v('capo')}"></label>` : ''}<label>Tempo<input id="e-tempo" type="number" inputmode="numeric" min="30" max="260" value="${+v('tempo') || ''}" placeholder="${hosted ? '' : 'Finds it for you'}"></label>${s && txt ? `<label>Type<select id="e-type"><option value="">Automatic</option><option ${s.type === 'Chords' ? 'selected' : ''}>Chords</option><option ${s.type === 'Tab' ? 'selected' : ''}>Tab</option></select></label>` : ''}</div>
  <div class="row"><span class="grow"></span><button class="cta" id="ok">Save</button></div></div>
  `;
  const F = ['body', 'title', 'artist', 'capo', 'tempo'].filter(k => $('e-' + k)), val = () => Object.fromEntries(F.map(k => [k, $('e-' + k).value]));
  if (F0) onSeg('esec', v => { sec = v; tabOf[sec] = 'songs'; editor(null); }); $('ex').onclick = () => { D.close(); if (F0) home(); }; if (!s) { D.oninput = () => ls.set('draft', val()); $('ef').onclick = () => $('file').click(); $('scn').onclick = () => { D.onclose = null; D.close(); Scan.open(); }; $('bak').onclick = backup; $('pst').onclick = () => { $('ep').hidden = false; $('e-body').focus(); }; $('e-body').onchange = () => { const m = Mu.sheet($('e-body').value).meta; for (const k of ['title', 'artist', 'capo', 'tempo']) if (m[k] && !$('e-' + k).value) $('e-' + k).value = m[k]; }; }
  $('ok').onclick = () => {
    const x = val(); if (!s && !x.body.trim()) return toast('Paste some chords or tab first, or choose a file.'); const m = txt ? Mu.sheet(x.body).meta : {}, num = y => y === '' || y == null ? undefined : Math.max(0, +y || 0);
    const n = { ...(s || { id: uid(), kind: 'chords', sec, added: Date.now() }), title: x.title.trim() || m.title || 'Untitled', artist: x.artist.trim() || m.artist || '', tempo: num(x.tempo) ?? m.tempo ?? 0 };
    if (s && (s.title !== n.title || s.artist !== n.artist) && !s.art?.d) delete n.art;
    if (s?.tempo && !n.tempo) n.bt = Date.now() + 1e13; else if (n.tempo || !s || s.title !== n.title || s.artist !== n.artist) delete n.bt; // cleared on purpose stays blank
    if (txt) { n.body = x.body; n.capo = num(x.capo) ?? (s ? 0 : m.capo ?? 0); if (s) { if (n.capo !== (s.capo || 0)) delete n.capoNow; if ($('e-type').value) n.type = $('e-type').value; else delete n.type; } }
    const put = $('e-fold')?.value; Store.save(n, true); if (put) Store.addTo(put, [n.id]); Art.sweep(); Tempo.sweep(); if (!s) ls.set('draft', null); D.close(); if (s && !cur) home(); else openSong(n.id, cur ? setNow : put && put === folder ? mkSet() : null);
  };
  if (!D.open) D.showModal();
}
$('file').onchange = e => { const f = [...e.target.files]; e.target.value = ''; take(f); };
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) take([...e.dataTransfer.files]); });
const b64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(f); });
async function shrink(f) { const u = URL.createObjectURL(f), i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 2200 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); return c.toDataURL('image/jpeg', .85).split(',')[1]; }
async function take(files) {
  const put = !cur && tabOf[sec] === 'songs' && real(folder) ? folder : '', got = []; let last = null, n = 0; const bad = [];
  for (const f of files) {
    const added = Date.now() + n;
    const ext = (f.name.match(/\.([^.]+)$/) || ['', ''])[1].toLowerCase(), base = f.name.replace(/\.[^.]+$/, ''), [ar, ti] = / - /.test(base) ? base.split(/ - (.*)/) : ['', base];
    try {
      if (ext === 'json') { n += await restore(JSON.parse(await f.text())); continue; }
      const img = /^image\//.test(f.type) || /^(jpe?g|png|heic|webp)$/.test(ext);
      if (img || /^(gp|gp3|gp4|gp5|gpx|xml|musicxml|mxl|pdf)$/.test(ext)) {
        if (f.size > 15e6) { bad.push(f.name + ' (over 15 MB)'); continue; }
        const b = img ? await shrink(f) : await b64(f), s = { id: uid(), sec, title: ti, artist: ar, kind: img ? 'img' : ext === 'pdf' ? 'pdf' : 'score', added, parts: Math.ceil(b.length / Store.PART) };
        await Store.putFile(s.id, { b64: b }); Store.save(s, true); got.push(last = s.id); n++;
      } else if (/^(txt|cho|chopro|chordpro|pro|crd|tab)$/.test(ext)) { const t = await f.text(), m = Mu.sheet(t).meta, s = { id: uid(), sec, title: m.title || ti, artist: m.artist || ar, kind: 'chords', body: t, added, capo: m.capo || 0, tempo: m.tempo || 0 }; Store.save(s, true); got.push(last = s.id); n++; }
      else bad.push(f.name);
    } catch (e) { console.error(e); bad.push(f.name); }
  }
  if (put && got.length) Store.addTo(put, got); Art.sweep(); Tempo.sweep(); if (n) { $('dlg').onclose = null; $('dlg').close(); } if (last && n === 1) openSong(last, put ? mkSet() : null); else if (n) home('songs');
  toast((n ? `Added ${n} ${n === 1 ? 'song' : 'songs'}.` : '') + (bad.length ? ` Could not open ${bad.join(', ')}.` : ''));
}
async function restore(j) { let n = 0; if (!j || !Array.isArray(j.songs)) throw new Error('not a backup'); for (const s of j.songs) { if (!s || typeof s.id !== 'string' || !/^[\w-]+$/.test(s.id)) continue; const { file, ...r } = s; if (file) await Store.putFile(r.id, { b64: file }); Store.save(r); if (r.kind !== 'folder') n++; } return n; }
async function backup() {
  const o = []; for (const s of Store.own.values()) if (!s.deleted) { const c = { ...s }; if (s.parts) try { c.file = await Store.fileFor(s); } catch {} o.push(c); }
  if (!o.some(s => s.kind !== 'folder')) return toast('Nothing to back up yet. Add a song first.'); const data = JSON.stringify({ app: 'music-stand', songs: o }), filename = 'music-stand-backup.json';
  try { const d = window.claude && claude.use ? await claude.use('downloads') : null; if (d) await d.save({ filename, data }); else if (!hosted) { const f = new File([data], filename, { type: 'application/json' }); if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = filename; a.click(); } } else toast('Downloads are not available here.'); } catch (e) { if (e?.name !== 'AbortError') toast('Backup was not saved.'); }
}

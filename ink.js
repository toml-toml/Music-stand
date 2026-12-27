// Markings on songs: pen, highlighter, eraser, notes and fingerings. Each mark is tied to what it was drawn on (a word, a bar or a page),
// so it stays with the music when the text size, key, zoom or screen changes. Saved as its own record, 'ink-<song id>', and synced like a song.
const Ink = (() => {
  let off = false, on = false, tool = 'p', L = [], sid = null, past = [], next = [], act = null, dirty = false, timer = 0, stopped = false, B = new Map();
  let seen = ls.get('pen', false), auto = ls.get('penAuto', true), S = ls.get('ink', { p: [1, 1], h: [0, 1], t: [1, 1], stamp: '' });
  const SZ = { p: [1.6, 2.8, 5], h: [10, 16, 26], t: [15, 20, 28] }, NAME = { p: ['Black', 'Red', 'Blue', 'Green', 'Orange'], h: ['Yellow', 'Pink', 'Green', 'Blue'] }, cls = (t, c) => (t === 'h' ? 'h' : 'k') + c;
  const HOST = '.sheet.u,#score,.pgw', hosts = () => cur ? [...document.querySelectorAll(cur.kind === 'score' ? '#score' : cur.kind === 'chords' ? '#play .sheet.u' : '#play .pgw')] : [];

  // ---- Where things are. box: x, y, w, h and the size of one unit, all in the overlay's own coordinates
  const layer = h => { let s = h.querySelector(':scope>.ink'); if (!s) { s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'ink'); if (h.matches('.pgw')) { const r = +h.dataset.r; s.setAttribute('viewBox', `0 0 1000 ${1000 * r}`); } h.append(s); } return s; };
  function boxes(h) {
    if (h.matches('.pgw')) return [{ x: 0, y: 0, w: 1000, h: 1000 * h.dataset.r, u: 1, i: +h.dataset.p }];
    const R = h.getBoundingClientRect();
    if (h.id === 'score') { const f = h.querySelector('.at-surface')?.getBoundingClientRect(); return f ? barBoxes().map(b => ({ ...b, x: b.x + f.x - R.x, y: b.y + f.y - R.y, u: api.settings.display.scale })) : []; }
    const u = (parseFloat(getComputedStyle(h.querySelector('.body')).fontSize) || 18) / 18;
    return [...h.querySelectorAll('.body .w,.body .tab,.body h3,.body .l')].filter(e => !e.matches('.l') || !e.querySelector('.w')).map((e, i) => { const r = e.getBoundingClientRect(); return { x: r.x - R.x, y: r.y - R.y, w: r.width, h: r.height, u, i, t: e.matches('.w') ? [...e.querySelectorAll('.gg>span:last-child')].map(s => s.textContent).join('').trim() : e.matches('.row') ? '' : e.textContent.slice(0, 24).trim() }; });
  }
  const at = (h, e) => { const R = h.getBoundingClientRect(), k = h.matches('.pgw') ? 1000 / R.width : 1; return [(e.clientX - R.x) * k, (e.clientY - R.y) * k, k]; };
  function anchor(h, x, y) { // the closest thing under the pen
    let b = null, bd = 1e18; for (const q of B.get(h) || []) { const dx = Math.max(q.x - x, 0, x - q.x - q.w), dy = Math.max(q.y - y, 0, y - q.y - q.h), d = dx * dx + dy * dy * 4; if (d < bd) { bd = d; b = q; } }
    if (!b) return null; const a = { i: b.i }; if (b.t) a.t = b.t; if (h.id === 'score') { a.f = Math.round((x - b.x) / b.w * 1e3) / 1e3; if (api._t) a.k = api._t; } return a;
  }
  function find(h, a) { // where that thing is now
    const Q = B.get(h) || []; if (h.matches('.pgw')) return Q[0]?.i === a.i ? Q[0] : null; if (h.id === 'score') return (api._t || 0) === (a.k || 0) ? Q.find(b => b.i === a.i) : null;
    let b = Q[a.i]; if (a.t && b?.t !== a.t) { let best = 1e9; Q.forEach(q => { if (q.t === a.t && Math.abs(q.i - a.i) < best) { best = Math.abs(q.i - a.i); b = q; } }); } return b || Q[Q.length - 1];
  }
  const org = (h, a) => { const b = find(h, a); return b && { x: b.x + (a.f || 0) * b.w, y: b.y, u: b.u }; };

  // ---- Shapes
  const geo = new WeakMap(), pts = s => { let p = geo.get(s); if (!p) { const n = s.p.split(' ').map(Number); p = []; let x = 0, y = 0; for (let i = 0; i < n.length; i += 3) p.push([(x += n[i]) / 10, (y += n[i + 1]) / 10, n[i + 2] / 10]); geo.set(s, p); } return p; };
  const pack = P => { let x = 0, y = 0; return P.map(([a, b, c]) => { a = Math.round(a * 10); b = Math.round(b * 10); const o = [a - x, b - y, Math.round(c * 10)]; x = a; y = b; return o.join(' '); }).join(' '); };
  function thin(P, e) { if (P.length < 3) return P; const [a, b] = [P[0], P[P.length - 1]], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy); let m = 0, k = 0; for (let i = 1; i < P.length - 1; i++) { const d = n ? Math.abs(dy * (P[i][0] - a[0]) - dx * (P[i][1] - a[1])) / n : Math.hypot(P[i][0] - a[0], P[i][1] - a[1]); if (d > m) { m = d; k = i; } } return m > e ? [...thin(P.slice(0, k + 1), e).slice(0, -1), ...thin(P.slice(k), e)] : [a, b]; }
  const F = n => n.toFixed(1), mids = Q => Q.slice(1).map((q, i) => `Q${F(Q[i][0])} ${F(Q[i][1])} ${F((Q[i][0] + q[0]) / 2)} ${F((Q[i][1] + q[1]) / 2)}`).join('');
  function shape(P, w, hi) { // pressure makes the line wider, so a pen line is a filled outline
    if (hi) return P.length < 2 ? `M${F(P[0][0])} ${F(P[0][1])}h.1` : `M${F(P[0][0])} ${F(P[0][1])}${mids(P)}L${F(P[P.length - 1][0])} ${F(P[P.length - 1][1])}`;
    const rad = p => w * (.32 + .46 * p); if (P.length < 2 || (P.length === 2 && Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) < .5)) { const [x, y, p] = P[0], r = rad(p) * 1.25; return `M${F(x - r)} ${F(y)}a${F(r)} ${F(r)} 0 1 0 ${F(2 * r)} 0a${F(r)} ${F(r)} 0 1 0 ${F(-2 * r)} 0`; }
    const l = [], r = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = rad(p[2]), x = -(b[1] - a[1]) / n * k, y = (b[0] - a[0]) / n * k; l.push([p[0] + x, p[1] + y]); r.push([p[0] - x, p[1] - y]); }); r.reverse(); const e = l[l.length - 1], z = r[r.length - 1], c = rad(P[P.length - 1][2]), d = rad(P[0][2]);
    return `M${F(l[0][0])} ${F(l[0][1])}${mids(l)}L${F(e[0])} ${F(e[1])}A${F(c)} ${F(c)} 0 0 0 ${F(r[0][0])} ${F(r[0][1])}${mids(r)}L${F(z[0])} ${F(z[1])}A${F(d)} ${F(d)} 0 0 0 ${F(l[0][0])} ${F(l[0][1])}Z`;
  }
  const dc = new WeakMap(), body = s => { let d = dc.get(s); if (!d) { d = s.x != null ? `<text x="${s.d[0]}" y="${s.d[1]}" font-size="${s.w}">${esc(s.x)}</text>` : s.t === 'h' ? `<path d="${shape(pts(s), s.w, 1)}" stroke-width="${s.w}"/>` : `<path d="${shape(pts(s), s.w)}"/>`; dc.set(s, d); } return d; };
  const put = (h, s) => { const o = org(h, s.a); return o ? `<g class="${cls(s.t, s.c)}" data-n="${s.n}" transform="translate(${F(o.x)} ${F(o.y)}) scale(${o.u.toFixed(3)})">${body(s)}</g>` : ''; };

  // ---- Drawing on the page
  function load() { sid = cur.id; const r = Store.own.get('ink-' + sid); L = r && !r.deleted ? r.s || [] : []; off = !!r?.off; past = []; next = []; dirty = false; }
  function paint(one) { if (!cur) return; if (sid !== cur.id) { flush(); load(); } for (const h of one ? [one] : hosts()) { B.set(h, L.length || on ? boxes(h) : []); if (!L.length && !on && !h.querySelector(':scope>.ink')) continue; layer(h).innerHTML = off ? '' : L.map(s => put(h, s)).join(''); } for (const h of B.keys()) if (!h.isConnected) B.delete(h); eye(); }
  function flush() { clearTimeout(timer); if (!dirty || !sid) return; dirty = false; const id = 'ink-' + sid, was = Store.own.get(id); if (!L.length && !was) return; Store.save({ id, kind: 'ink', s: L, ...(off ? { off } : {}), ...(L.length ? {} : { deleted: true }) }); }
  function change(N) { past.push(L); if (past.length > 80) past.shift(); next = []; L = N; dirty = true; clearTimeout(timer); timer = setTimeout(flush, 900); btns(); }
  const step = (a, b) => { if (!a.length) return; b.push(L); L = a.pop(); dirty = true; clearTimeout(timer); timer = setTimeout(flush, 900); paint(); btns(); }, undo = () => step(past, next), redo = () => step(next, past);
  const uid2 = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function begin(h, e, t) {
    if (!B.get(h)?.length) { if (sid !== cur.id) { flush(); load(); } B.set(h, boxes(h)); } const [x, y, k] = at(h, e); act = { h, id: e.pointerId, t, x0: e.clientX, y0: e.clientY, moved: false, type: e.pointerType, k };
    if (t === 'e') { act.gone = new Set(); rub(e); return; } const a = anchor(h, x, y), o = a && org(h, a); if (!o) { act = null; return; } Object.assign(act, { a, o });
    if (t === 't') { act.x = S.stamp || 'Aa'; act.el = add(h, 'g', cls('t', S.t[0])); act.el.innerHTML = `<text font-size="${SZ.t[S.t[1]]}">${esc(act.x)}</text>`; act.to = [x, y]; place(); return; }
    act.P = []; act.el = add(h, 'g', cls(t, S[t][0])); act.el.setAttribute('transform', `translate(${F(o.x)} ${F(o.y)}) scale(${o.u.toFixed(3)})`); act.el.innerHTML = t === 'h' ? `<path stroke-width="${SZ.h[S.h[1]]}"/>` : '<path/>'; act.path = act.el.firstChild; push(e); frame();
  }
  const add = (h, n, c) => { const g = document.createElementNS('http://www.w3.org/2000/svg', n); g.setAttribute('class', c); layer(h).append(g); return g; };
  const place = () => { const lift = act.type === 'touch' ? 34 * act.k : 0; act.el.setAttribute('transform', `translate(${F(act.to[0])} ${F(act.to[1] - lift)}) scale(${act.o.u.toFixed(3)})`); };
  function push(e) { const [x, y] = at(act.h, e), o = act.o, q = act.P[act.P.length - 1]; let a = (x - o.x) / o.u, b = (y - o.y) / o.u, p = e.pointerType === 'pen' ? e.pressure || .3 : .5; if (q) { const d = Math.hypot(a - q[0], b - q[1]); if (d < .4) return; if (e.pointerType !== 'pen') p = Math.max(.25, .62 - d * .018); a = q[0] + (a - q[0]) * .72; b = q[1] + (b - q[1]) * .72; p = q[2] + (p - q[2]) * .4; } act.P.push([a, b, p]); }
  const frame = () => { if (!act?.path || act.raf) return; const A = act; A.raf = requestAnimationFrame(() => { A.raf = 0; if (A.P.length) A.path.setAttribute('d', shape(A.P, SZ[A.t][S[A.t][1]], A.t === 'h')); }); };
  function rub(e) { const h = act.h, [x, y, k] = at(h, e), R = 11 * k; for (const s of L) { if (act.gone.has(s)) continue; const o = org(h, s.a); if (!o) continue; let hit; if (s.x != null) hit = x > o.x + s.d[0] * o.u - R && x < o.x + (s.d[0] + s.w * .62 * s.x.length) * o.u + R && y > o.y + (s.d[1] - s.w) * o.u - R && y < o.y + s.d[1] * o.u + R; else { const P = pts(s), r = R + s.w * o.u / 2; hit = P.some((p, i) => { const q = P[i + 1] || p, ax = o.x + p[0] * o.u, ay = o.y + p[1] * o.u, dx = (q[0] - p[0]) * o.u, dy = (q[1] - p[1]) * o.u, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - t * dx, y - ay - t * dy) < r; }); } if (hit) { act.gone.add(s); h.querySelector(`:scope>.ink [data-n="${s.n}"]`)?.remove(); } } }
  function end(e) {
    const A = act; act = null; if (!A) return; cancelAnimationFrame(A.raf);
    if (A.t === 'e') { if (A.gone.size) change(L.filter(s => !A.gone.has(s))); return; }
    if (A.t === 't') { const lift = A.type === 'touch' ? 34 * A.k : 0, fin = x => { const a = anchor(A.h, A.to[0], A.to[1]), o = org(A.h, a), w = SZ.t[S.t[1]], s = { n: uid2(), t: 't', c: S.t[0], w, a, x, d: [Math.round((A.to[0] - o.x) / o.u * 10) / 10, Math.round((A.to[1] - lift - o.y) / o.u * 10) / 10] }; change([...L, s]); paint(A.h); }; A.el.remove(); if (S.stamp) fin(S.stamp); else ask('Add a Note', '', v => { if (cur && A.h.isConnected) fin(v.slice(0, 80)); }); return; }
    const P = thin(A.P, .3), s = { n: uid2(), t: A.t, c: S[A.t][0], w: SZ[A.t][S[A.t][1]], a: A.a, p: pack(P) }; A.el.outerHTML = put(A.h, s); change([...L, s]);
  }
  const cancel = () => { if (!act) return; cancelAnimationFrame(act.raf); act.el?.remove(); if (act.gone?.size) paint(act.h); act = null; };

  // ---- Pencil draws, fingers scroll. Until a Pencil is seen, one finger draws and two fingers scroll.
  const fing = new Map(); let maybe = null;
  function down(e) {
    if (!cur || e.button > 0 && e.pointerType !== 'pen') return; const pen = e.pointerType === 'pen', h = e.target.closest?.(HOST); if (pen && !seen) { seen = true; ls.set('pen', true); }
    if (e.pointerType === 'touch') { fing.set(e.pointerId, [e.clientX, e.clientY]); if (on && fing.size === 2 && act?.type === 'touch') { cancel(); return; } }
    if (!h || act || (!on && !(pen && auto)) || (on && e.pointerType === 'touch' && (seen || fing.size > 1)) || (!on && e.target.closest('input,select,textarea,.lph'))) return; if (!on && document.body.classList.contains('lpick')) return;
    stopped = false; if (!on) { maybe = { h, e, id: e.pointerId, target: e.target }; act = { id: e.pointerId, wait: true }; return; }
    e.preventDefault(); e.stopPropagation(); try { h.setPointerCapture(e.pointerId); } catch {} begin(h, e, e.buttons & 32 ? 'e' : tool);
  }
  function move(e) {
    if (e.pointerType === 'touch' && fing.has(e.pointerId)) { const p = fing.get(e.pointerId); if (on && !seen && fing.size > 1) { const b = document.querySelector('.pages') || ($('sv').classList.contains('off') ? $('play') : $('sv')); b.scrollTop -= (e.clientY - p[1]) / fing.size; b.scrollLeft -= (e.clientX - p[0]) / fing.size; } fing.set(e.pointerId, [e.clientX, e.clientY]); }
    if (!act || e.pointerId !== act.id) return;
    if (act.wait) { if (Math.hypot(e.clientX - maybe.e.clientX, e.clientY - maybe.e.clientY) < 5) return; const m = maybe; maybe = null; act = null; tool = tool === 'e' || tool === 't' ? 'p' : tool; enter(); begin(m.h, m.e, tool); if (!act) return; }
    e.preventDefault(); e.stopPropagation(); const E = e.getCoalescedEvents?.() || []; for (const x of E.length ? E : [e]) if (act.t === 'e') rub(x); else if (act.t === 't') { act.to = at(act.h, x).slice(0, 2); place(); } else push(x); frame();
  }
  function up(e) { fing.delete(e.pointerId); if (!act || e.pointerId !== act.id) return; if (act.wait) { const m = maybe; maybe = act = null; if (stopped && e.type === 'pointerup') m.target.closest('button,a,[data-c]')?.click(); return; } e.stopPropagation(); e.type === 'pointercancel' && act.t !== 'e' && (act.P?.length || 0) < 4 ? cancel() : end(e); }
  for (const id of ['play', 'sv']) { const el = $(id); el.addEventListener('pointerdown', down, true); el.addEventListener('touchstart', e => { if (act || (on && !seen && e.target.closest(HOST)) || (e.changedTouches[0]?.touchType === 'stylus' && cur && (on || auto) && e.target.closest(HOST))) { if (e.cancelable) e.preventDefault(); stopped = true; } }, { capture: true, passive: false }); for (const t of ['mousedown', 'mousemove', 'mouseup', 'click', 'dblclick']) el.addEventListener(t, e => { if (on && e.target.closest(HOST)) { e.preventDefault(); e.stopPropagation(); } }, true); }
  addEventListener('pointermove', move, { capture: true, passive: false }); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  addEventListener('keydown', e => { if (!on || $('dlg').open || $('ask').open) return; if (e.key === 'Escape') exit(); else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } });

  // ---- The tray
  const sw = (t, c) => `<button class="swt" data-c2="${c}" aria-label="${NAME[t === 'h' ? 'h' : 'p'][c]}" aria-pressed="${S[t][0] === c}"><i class="${cls(t, c)}"></i></button>`, sz = (t, i) => `<button class="szt" data-z="${i}" aria-label="${['Thin', 'Medium', 'Thick'][i]}" aria-pressed="${S[t][1] === i}"><i style="width:${[7, 12, 18][i]}px;height:${[7, 12, 18][i]}px"></i></button>`;
  const stamps = () => ['1', '2', '3', '4', '5', ''].map(x => `<button class="stm" data-x="${x}" aria-pressed="${S.stamp === x}">${x || 'Text'}</button>`).join(''), style = () => tool === 'e' ? `<button data-all="1" class="dng">Erase All</button>` : `${tool === 't' ? `<span class="grp">${stamps()}</span>` : ''}<span class="grp">${NAME[tool === 'h' ? 'h' : 'p'].map((_, c) => sw(tool, c)).join('')}</span><span class="grp">${[0, 1, 2].map(i => sz(tool, i)).join('')}</span>`;
  function tray() {
    let b = $('ink'); if (!b) { b = document.createElement('div'); b.id = 'ink'; b.className = 'glass'; b.setAttribute('role', 'toolbar'); b.setAttribute('aria-label', 'Markup'); document.body.append(b); b.onclick = tap; } b.style.bottom = $('tools').style.bottom; const W = innerWidth >= 780;
    b.innerHTML = `<span class="grp">${[['p', 'edit', 'Pen'], ['h', 'hilite', 'Highlighter'], ['e', 'rubber', 'Eraser'], ['t', 'text', 'Text and fingerings']].map(([t, i, l]) => `<button data-t="${t}" class="${t === tool ? 'on' : ''}" aria-label="${l}" aria-pressed="${t === tool}">${ic(i)}</button>`).join('')}</span><span class="sp"></span>${W ? `<span id="sty">${style()}</span>` : `<button data-sty="1" aria-label="Color and size">${tool === 'e' ? ic('more') : tool === 't' ? `<b class="${cls('t', S.t[0])}t">${S.stamp || 'Aa'}</b>` : `<i class="dot ${cls(tool, S[tool][0])}"></i>`}</button>`}<span class="sp"></span><button data-u2="1" id="iu" aria-label="Undo">${ic('undo')}</button>${W ? `<button data-r2="1" id="ir" aria-label="Redo">${ic('redo')}</button>` : ''}<button data-done="1" class="dn2">Done</button>`; btns();
  }
  const btns = () => { if ($('iu')) $('iu').disabled = !past.length; if ($('ir')) $('ir').disabled = !next.length; };
  function tap(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, keep = () => { ls.set('ink', S); const p = !$('pop').hidden && $('pop').querySelector('.stp4'); tray(); if (p) p.innerHTML = style(); };
    if (d.t) { if (d.t === tool && innerWidth < 780) return open2(); tool = d.t; unpop(); tray(); } else if (d.c2) { S[tool][0] = +d.c2; keep(); } else if (d.z) { S[tool][1] = +d.z; keep(); } else if ('x' in d) { S.stamp = d.x; keep(); } else if (d.sty) open2(); else if (d.u2) undo(); else if (d.r2) redo(); else if (d.done) exit(); else if (d.all && L.length) { unpop(); change([]); paint(); toast('Erased all markings', 'Undo', undo); }
  }
  const open2 = () => pop($('ink').querySelector('[data-sty]'), `<div class="stp4">${style()}</div>`, p => p.onclick = tap, 1);
  function enter() { if (on || !cur) return; if (off) { show(true); toast('Markings are back on'); } if (SW.auto && cur.kind === 'score') SW.auto(false); else scroll(false); if (typeof stopWait === 'function') stopWait(); try { api?.pause(); } catch {} on = true; unpop(); document.body.classList.remove('quiet'); document.body.classList.add('inking'); paint(); tray(); }
  function exit() { if (!on) return; cancel(); on = false; flush(); unpop(); document.body.classList.remove('inking'); $('ink')?.remove(); }
  const close = () => { exit(); cancel(); maybe = null; flush(); fing.clear(); sid = null; L = []; B.clear(); };
  // The pencil and the on/off switch in the song's bottom bar. Switching markings off only hides them.
  const btn = () => `<button id="mk" aria-label="Mark up">${ic('edit')}</button><button id="mv" hidden></button>`;
  function eye() { const b = $('mv'); if (!b) return; b.hidden = !L.length; b.innerHTML = ic(off ? 'eyeoff' : 'eye'); b.classList.toggle('dimmed', off); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', !off); b.setAttribute('aria-label', 'Show markings'); }
  function show(v) { off = !v; dirty = true; flush(); paint(); }
  $('tools').addEventListener('click', e => { if (e.target.closest('#mk')) enter(); else if (e.target.closest('#mv')) show(off); });
  const ro = new ResizeObserver(() => { if (cur?.kind === 'chords' && !act) paint(); }), watch = el => { ro.disconnect(); if (el) ro.observe(el); };
  addEventListener('library', () => { if (cur && sid === cur.id && !act && !dirty) { const r = Store.own.get('ink-' + sid), N = r && !r.deleted ? r.s || [] : []; if (N !== L || off !== !!r?.off) { L = N; off = !!r?.off; past = []; next = []; paint(); btns(); } } });
  addEventListener('resize', () => { if (on) tray(); }); addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  return { btn, show, get off() { return off; }, get any() { return L.length > 0; }, paint, watch, enter, exit, close, undo, get on() { return on; }, get auto() { return auto; }, set auto(v) { auto = v; ls.set('penAuto', v); }, get list() { return L; } };
})();

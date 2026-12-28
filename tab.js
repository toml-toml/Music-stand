// Tab maker. Pick a spot in the tab, tap the neck, and the note is written there. The result is a real score: it plays, loops and scrolls like any other.
// Time is counted in ticks, 12 to a quarter note, so straight notes and triplets both land exactly.
const Tab = (() => {
const Q = 12, TUNES = [['Standard', [40, 45, 50, 55, 59, 64]], ['Half Step Down', [39, 44, 49, 54, 58, 63]], ['Drop D', [38, 45, 50, 55, 59, 64]], ['Drop C', [36, 43, 48, 53, 57, 62]], ['Open G', [38, 43, 50, 55, 59, 62]], ['Open D', [38, 45, 50, 54, 57, 62]], ['DADGAD', [38, 45, 50, 55, 57, 62]]], LENS = [[48, 'Whole', '1'], [24, 'Half', '½'], [12, 'Quarter', '¼'], [6, 'Eighth', '⅛'], [3, 'Sixteenth', '1⁄16'], [4, 'Triplet', '3']];
const TS = ['4/4', '3/4', '6/8', '2/4', '5/4', '7/8', '12/8'], FX = [['h', 'Hammer', 'Hammer-on or pull-off'], ['s', 'Slide', 'Slide to the next note'], ['b', 'Bend', 'Bend: tap again for a half step'], ['v', 'Vibrato', 'Vibrato'], ['m', 'Mute', 'Palm mute'], ['x', 'Dead', 'Dead note'], ['n', 'Harmonic', 'Harmonic']];
const blank = () => ({ v: 1, bpm: 90, ts: [4, 4], cap: 0, tun: 0, ring: true, bars: [{ n: {} }, { n: {} }] });
const barLen = d => d.ts[0] * Q * 4 / d.ts[1], beatOf = d => d.ts[1] === 8 && d.ts[0] % 3 === 0 ? 18 : Q, tuning = d => (TUNES[d.tun] || TUNES[0])[1], pitch = (d, k, f) => tuning(d)[6 - k] + (+f || 0) + (d.cap || 0);
const onsets = b => Object.keys(b.n).map(Number).sort((x, y) => x - y), used = c => c && (c.r || c.ch || Object.keys(c.f || {}).length), nameOf = m => { const s = Mu.name(m); return s.toLowerCase() + (Math.floor(m / 12) - 1); };

// ---- Writing it out as a score
function pieces(at, len, beat) { // split a length into notes that can be written, breaking at beats so it reads well
  const O = [], end = at + len, tri = t => t % Q % 3 !== 0, W = [[48, '1', 0], [36, '2', 1], [24, '2', 0], [18, '4', 1], [12, '4', 0], [9, '8', 1], [6, '8', 0], [3, '16', 0]];
  while (at < end) {
    const left = end - at, q = Q - at % Q; // up to the next quarter
    if (tri(at) || (left < q && left % 3) || (left > q && at % 3)) { const n = Math.min(left, q); O.push(n >= 8 ? ['4', 0, 1] : ['8', 0, 1]); at += n >= 8 ? 8 : 4; continue; }
    let max = left % 3 ? end - end % Q - at : left; const b = beat - at % beat; if (b < beat && max > b && !(at % 6 === 0 && max === Q && beat === Q)) max = b; const w = W.find(x => x[0] <= max && (x[0] % 9 || beat === 18 || at % Q === 0)) || W[7]; O.push([w[1], w[2], 0]); at += w[0];
  } return O;
}
const fits = (t, L) => t % Q % 3 && t - t % Q + Q > L ? t - t % Q : t; // half a beat at the end of a 7/8 bar has no room for triplets
function tidy(b, at) { // a beat is either straight or in triplets, never both: what was just written decides
  const q = at - at % Q, tr = at % Q % 3 !== 0; if (at % Q === 0) return; for (const t of onsets(b)) if (t > q && t < q + Q && t !== at) { const r = t - q, ok = tr ? r % 4 === 0 : r % 3 === 0; if (ok) continue; const n = q + (tr ? (r < 6 ? 4 : 8) : r < 6 ? 3 : 9), c = b.n[t]; delete b.n[t]; if (!b.n[n]) b.n[n] = c; }
}
const q$ = s => '"' + String(s).replace(/["\\]/g, "'").replace(/\s+/g, ' ').trim() + '"';
function tex(d) {
  const L = barLen(d), beat = beatOf(d), head = `\\tempo ${d.bpm} .\n\\track "Guitar" \\staff{tabs score} \\tuning ${[...tuning(d)].reverse().map(nameOf).join(' ')} ${d.cap ? `\\capo ${d.cap} ` : ''}\\instrument acousticguitarsteel \\ts ${d.ts[0]} ${d.ts[1]}\n`;
  const fx = (n, dead) => { const o = [], e = n.e || ''; if (/h/.test(e)) o.push('h'); if (/s/.test(e)) o.push('sl'); if (/b/.test(e)) o.push('b (0 4)'); if (/B/.test(e)) o.push('b (0 2)'); if (/v/.test(e)) o.push('v'); if (/m/.test(e)) o.push('pm'); if (/n/.test(e)) o.push('nh'); if (d.ring && !dead && !/[mhs]/.test(e)) o.push('lr'); return o.length ? `{${o.join(' ')}}` : ''; };
  const end = d.bars.reduce((a, b, i) => onsets(b).length || b.s ? i + 1 : a, 1);
  return head + d.bars.slice(0, end).map(b => {
    const N0 = {}; onsets(b).filter(t => t < L).forEach(t => { N0[fits(t, L)] ||= b.n[t]; }); const T = Object.keys(N0).map(Number).sort((x, y) => x - y), O = []; if (T[0] !== 0) T.unshift(0);
    T.forEach((t, i) => { const c = N0[t], S = c && !c.r ? Object.keys(c.f || {}).map(Number).sort() : [], P = pieces(t, (T[i + 1] ?? L) - t, beat);
      P.forEach(([du, dot, tu], j) => { const be = [dot && 'd', tu && 'tu 3', !j && c?.ch && `ch ${q$(c.ch)}`].filter(Boolean).join(' '), N = S.map(k => { const n = c.f[k], x = n.f === 'x'; return j ? (x ? '' : `-.${k}`) : `${x ? 'x' : n.f}.${k}${fx(n, x)}`; }).filter(Boolean); O.push((N.length ? N.length > 1 ? `(${N.join(' ')})` : N[0] : 'r') + '.' + du + (be ? `{${be}}` : '')); }); });
    return (b.s ? `\\section ${q$(b.s)} ` : '') + O.join(' ');
  }).join(' |\n');
}
function text(d) { // the same tab as plain text, for sending to someone
  const L = barLen(d), nm = [...tuning(d)].reverse().map((m, i) => i ? Mu.name(m) : Mu.name(m).toLowerCase()), w = Math.max(...nm.map(x => x.length)), out = [], end = d.bars.reduce((a, b, i) => onsets(b).length || b.s ? i + 1 : a, 1);
  let R = null; const flush = () => { if (R) { if (R.ch.trim()) out.push(' '.repeat(w + 1) + R.ch.trimEnd()); R.l.forEach((l, k) => out.push(nm[k].padEnd(w) + '|' + l)); out.push(''); } R = null; };
  d.bars.slice(0, end).forEach((b, i) => { if (b.s) { flush(); out.push(`[${b.s}]`); } if (R?.n === 2) flush(); R ||= { n: 0, ch: '', l: Array(6).fill('') }; R.n++;
    const T = onsets(b), sts = q => [6, 4, 3].find(s => T.every(t => t < q || t >= q + Q || (t - q) % s === 0)) || 1; R.ch = R.ch.padEnd(R.l[0].length); R.l = R.l.map(l => l + '-');
    for (let t = 0; t < L; t += sts(t - t % Q)) { const c = b.n[t], S = [1, 2, 3, 4, 5, 6].map(k => { const n = c && !c.r && c.f?.[k]; return n ? String(n.f) + mark(d, i, t, k, n) : ''; }), z = Math.max(2, ...S.map(s => s.length + 1)); if (c?.ch) R.ch = R.ch.padEnd(R.l[0].length + 0) + c.ch + ' '; R.l = R.l.map((l, k) => l + S[k].padEnd(z, '-')); }
    R.l = R.l.map(l => l + '|'); }); flush(); return [d.cap ? `Capo ${d.cap}` : '', d.tun ? `Tuning: ${TUNES[d.tun][0]}` : '', `${d.bpm} BPM`].filter(Boolean).join(', ') + '\n\n' + out.join('\n').trim() + '\n';
}
function after(d, i, t, k) { for (let j = i; j < d.bars.length && j < i + 2; j++) for (const u of onsets(d.bars[j])) if ((j > i || u > t) && d.bars[j].n[u].f?.[k]) return d.bars[j].n[u].f[k]; return null; }
const mark = (d, i, t, k, n) => { const e = n.e || '', nx = after(d, i, t, k), up = nx && +nx.f > +n.f; return (/h/.test(e) ? (nx && !up ? 'p' : 'h') : '') + (/s/.test(e) ? (nx && !up ? '\\' : '/') : '') + (/b/.test(e) ? 'b' : /B/.test(e) ? 'b½' : '') + (/v/.test(e) ? '~' : ''); };

// ---- Drawing
const SP = 19, TOP = 34, HT = TOP + SP * 5 + 30;
function barSvg(d, i, W, c) { // one bar; c is the cursor when it is in this bar
  const b = d.bars[i], L = barLen(d), x = t => 24 + t / L * (W - 34), y = k => TOP + (k - 1) * SP; let s = '';
  if (c) { for (let t = 0; t < L; t += c.len) s += `<path d="M${x(t)} ${TOP}V${y(6)}" class="tg"/>`; s += `<rect class="tc" x="${x(c.t) - 13}" y="${TOP - 13}" width="26" height="${SP * 5 + 26}" rx="9"/><rect class="tk" x="${x(c.t) - 11}" y="${y(c.k) - 9.500}" width="22" height="19" rx="6"/>`; }
  for (let k = 1; k <= 6; k++) s += `<path d="M0 ${y(k)}H${W}" class="tl"/>`; s += `<path d="M${W - .75} ${TOP}V${y(6)}${i ? '' : `M.75 ${TOP}V${y(6)}`}" class="tb"/>`;
  const bt = beatOf(d); for (let t = 0, n = 1; t < L; t += bt, n++) s += `<text x="${x(t)}" y="${y(6) + 22}" class="tbn">${n}</text>`;
  for (const t of onsets(b)) { const o = b.n[t]; if (o.ch) s += `<text x="${x(t)}" y="${TOP - 17}" class="th">${esc(o.ch)}</text>`; if (o.r) { s += `<rect class="tr" x="${x(t) - 6}" y="${y(3) - 1}" width="12" height="6" rx="1.500"/><path class="tr" d="M${x(t) - 9} ${y(3) - 1}h18" stroke-width="1.500"/>`; continue; }
    let pm = 0; for (const k in o.f || {}) { const n = o.f[k], h = /n/.test(n.e || ''), T = h ? `‹${n.f}›` : String(n.f), w = T.length * 8.500 + 5, m = mark(d, i, t, k, n); if (/m/.test(n.e || '')) pm = 1; s += `<rect class="ts" x="${x(t) - w / 2}" y="${y(k) - 8}" width="${w}" height="16"/><text x="${x(t)}" y="${y(k) + 5}" class="tf">${T}</text>`; if (m) s += `<text x="${x(t) + w / 2 - 1}" y="${y(k) - 2}" class="tm">${esc(m)}</text>`; }
    if (pm) s += `<text x="${x(t)}" y="${y(6) + 12}" class="tbn tp">PM</text>`; }
  return `<svg viewBox="0 0 ${W} ${HT}" width="${W}" height="${HT}" aria-hidden="true">${s}</svg>`;
}
const peek = s => { const d = s.tab; return `<div class="pv nt tpv">${d.bars.map((b, i) => onsets(b).length ? i : -1).filter(i => i >= 0).slice(0, 3).map(i => barSvg(d, i, 300)).join('')}</div>`; };

// ---- The editor
let D = null, S = null, at = { b: 0, t: 0, k: 1 }, len = 6, stack = false, past = [], next = [], perRow = 1, bw = 300, playing = null, hear = null, dig = null, saveT = 0, last = { k: 3, f: 2 }, up = false;
const clone = o => JSON.parse(JSON.stringify(o)), cell = () => D.bars[at.b].n[at.t], note = () => cell()?.f?.[at.k], any = () => D.bars.some(b => onsets(b).length);
const keep = now => { clearTimeout(saveT); const go = () => { saveT = 0; if (!S || !D) return; const old = Store.get(S.id); if (!old && !any() && !S.force) return; const { put: fold, force, ...S0 } = S, o = old || S0; others().forEach(p => { if (p.tab.bpm !== D.bpm) { const t = { ...p.tab, bpm: D.bpm }; Store.save({ ...p, tab: t, tempo: D.bpm, tex: tex(t) }); } }); Store.save({ ...o, title: S.title.trim() || 'My Tab', artist: S.artist.trim(), tempo: D.bpm, tab: clone(D), tex: tex(D) }, now); if (!old) { if (S.put) Store.addTo(S.put, [S.id]); Art.sweep(); } }; now ? go() : saveT = setTimeout(go, 500); };
function change(fn, all) { const was = JSON.stringify(D); fn(); if (JSON.stringify(D) === was) return; past.push(was); if (past.length > 200) past.shift(); next = []; keep(); all ? draw() : paint(); }
function step(from, to) { if (!from.length) return; to.push(JSON.stringify(D)); D = JSON.parse(from.pop()); at.b = Math.min(at.b, D.bars.length - 1); at.t = Math.min(at.t, barLen(D) - 1); keep(); draw(); }
const drop = (b, t) => { if (!used(b.n[t])) delete b.n[t]; };

const twin = d => d ? { ...clone(d), bars: d.bars.map(b => ({ ...(b.s ? { s: b.s } : {}), n: {} })) } : blank(); // the other part starts with the same shape: bars, sections, tempo and tuning
const others = () => { const x = S && Store.get(S.id); return x ? partsOf(x).filter(p => p.tab && p.id !== S.id) : []; };
function open(s, put, P) {
  if (D && leave) { leave(); leave = null; if (s) s = Store.get(s.id) || s; }
  S = s ? { id: s.id, title: s.title, artist: s.artist || '', of: s.of } : { id: uid(), kind: 'score', sec: 'g', added: Date.now(), title: P?.title || '', artist: P?.artist || '', put, ...(P?.of ? { of: P.of, part: P.part } : {}) }; D = clone(s?.tab || twin(P?.like));  past = []; next = []; at = { b: 0, t: 0, k: 1 }; stack = false; cur = null; sec = 'g'; stage(s ? 'Back' : 'Songs');
  if (s) $('bk').onclick = () => done(); hue(s ? Art.print(s).hue : 25); document.body.classList.add('tabbing'); $('tools').hidden = true;
  $('ta').innerHTML = `<div class="glass row2"><button id="tu" aria-label="Undo">${ic('undo')}</button><button id="ty" aria-label="Redo">${ic('redo')}</button><button id="tz" aria-label="Tab options">${ic('more')}</button></div><button class="cta" id="tdn">Done</button>`;
  $('play').innerHTML = `<div class="tmk"><div class="tme"><input id="tt" class="tit" placeholder="Name this tab" aria-label="Name" maxlength="80" value="${esc(S.title === 'My Tab' ? '' : S.title)}"><input id="tr2" placeholder="Artist" aria-label="Artist" maxlength="80" value="${esc(S.artist)}"></div><div id="tpt" class="tpt" hidden></div><div class="tms" id="tms"></div><div id="tbr" class="tbr"></div></div>`;
  const p = document.createElement('div'); p.id = 'neck'; p.className = 'glass'; p.innerHTML = `<div class="tnk1"><button id="tpl" class="pb2" aria-label="Play">${ic('play')}</button><div class="seg flat" id="tln" role="group" aria-label="Note length"><i></i>${LENS.map(([v, l, g]) => `<button data-v="${v}" class="${v === len ? 'on' : ''}" aria-label="${l}">${v === 4 ? '<span class="tr3">3</span>' : g}</button>`).join('')}</div><button id="tpv" aria-label="Previous">${ic('back')}</button><button id="tnx" aria-label="Next">${ic('fwd')}</button></div><div class="tnk2" id="tfx"><button data-c="stack" aria-label="Stack notes on one beat">Stack</button><button data-c="chord">Chord</button>${FX.map(([k, l, h]) => `<button data-e="${k}" aria-label="${h}">${l}</button>`).join('')}<button data-c="rest">Rest</button><button data-c="del" aria-label="Delete">${ic('trash', 19)}</button>${navigator.mediaDevices ? `<button data-c="mic">${ic('ear', 19)}Listen</button>` : ''}</div><div class="tnk3" id="nkb"><div class="nks"></div><div class="nkf" id="nkf"></div></div>`; document.body.append(p);
  $('tdn').onclick = done; $('tu').onclick = () => step(past, next); $('ty').onclick = () => step(next, past); $('tz').onclick = e => menu(e.currentTarget); $('tt').oninput = e => { S.title = e.target.value; keepName(); }; $('tr2').oninput = e => { S.artist = e.target.value; keepName(); }; for (const i of ['tt', 'tr2']) $(i).onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') e.target.blur(); };
  onSeg('tln', v => { len = +v; if (clash(at.t) && !cell()) { at.t += Q - at.t % Q; if (at.t >= barLen(D)) at.t = 0; } paint(); }); $('tpl').onclick = () => playing ? halt() : start(); $('tpv').onclick = () => move(-1); $('tnx').onclick = () => move(1); $('tfx').onclick = tool; $('tbr').onclick = tapBar; neck();
  leave = () => { halt(); mute(); if (saveT || S && Store.get(S.id)) keep(true); document.body.classList.remove('tabbing'); $('neck')?.remove(); removeEventListener('keydown', keys, true); removeEventListener('resize', fit); D = S = null; };
  addEventListener('keydown', keys, true); addEventListener('resize', fit); fit(); Snd.warm();
}
const jump = a => { at.b = Math.min(a.b, D.bars.length - 1); at.t = Math.min(a.t, barLen(D) - 1); draw(); paint(); };
function addPart() { halt(); mute(); S.force = true; keep(true); const me = Store.get(S.id); twoNames(me, n => { keep(true); const r = rootOf(Store.get(S.id)), d = clone(D), a = { b: 0, t: 0 }; open(null, null, { of: r.id, part: n, title: r.title, artist: r.artist, like: d }); S.force = true; keep(true); notePart(Store.get(S.id)); draw(); jump(a); toast(`This is ${n}. Playing back includes the other part.`); }); }
const keepName = () => { if (Store.get(S.id)) keep(); };
function done() { if (!any() && !Store.get(S.id)) { home('songs'); return; } const id = S.id; keep(true); openSong(id, null, true); }
const fit = () => { const W = $('tbr').clientWidth; if (!W) return; perRow = Math.max(1, Math.floor(W / 330)); bw = Math.floor(W / perRow); $('neck') && document.body.style.setProperty('--nk', $('neck').offsetHeight + 'px'); draw(); };
function draw() { // everything
  if (!D) return; $('tms').innerHTML = `<button data-m="bpm"><b>${D.bpm}</b> BPM</button><button data-m="ts"><b>${D.ts.join('/')}</b></button><button data-m="tun">${esc(TUNES[D.tun][0])}</button><button data-m="cap">${D.cap ? `Capo <b>${D.cap}</b>` : 'No Capo'}</button><button data-m="part">${ic('plus', 18)}Add Part</button>`; const me = Store.get(S.id), PS = me ? partsOf(me) : []; $('tpt').hidden = PS.filter(p => p.tab).length < 2; $('tpt').innerHTML = $('tpt').hidden ? '' : seg('tps', PS.map((p, i) => [p.id, partName(p, i), p.tab]).filter(x => x[2]), S.id, 'flat'); if (!$('tpt').hidden) onSeg('tps', id => { if (id !== S.id) { const a = { b: at.b, t: at.t }; keep(true); notePart(Store.get(id)); open(Store.get(id)); jump(a); } }); $('tms').onclick = e => { const b = e.target.closest('[data-m]'); if (b?.dataset.m === 'part') return addPart(); if (b) meta(b, b.dataset.m); };
  $('tbr').innerHTML = (any() ? '' : '<p class="mute thint" id="thi">Tap a fret below to write your first note.</p>') + D.bars.map((b, i) => `<div class="tbar" data-b="${i}" style="width:${bw}px"></div>`).join('') + `<button class="tadd" id="tadd" style="width:${bw}px;height:${HT}px">${ic('plus', 24)}Add Bar</button>`; D.bars.forEach((_, i) => bar(i)); paint(true);
}
const el0 = i => $('tbr').querySelector(`[data-b="${i}"]`);
function bar(i) { const el = el0(i), b = D.bars[i]; if (!el?.dataset.b) return; const on = i === at.b; el.classList.toggle('on', on); el.innerHTML = `${b.s ? `<h3>${esc(b.s)}</h3>` : b.n[0]?.ch ? '' : `<span class="tno">${i + 1}</span>`}<button class="tmo" data-mo="${i}" aria-label="Bar ${i + 1} options">${ic('more', 20)}</button>${barSvg(D, i, bw, on && { ...at, len })}`; }
let shown = 0;
function paint(quiet) { // the bar being worked on, the neck and the buttons
  if (!D) return; if (shown !== at.b) bar(shown); shown = at.b; bar(at.b); if (at.b) bar(at.b - 1); const c = cell(), n = note(); $('tu').disabled = !past.length; $('ty').disabled = !next.length;
  $('tfx').querySelectorAll('button').forEach(b => { const e = b.dataset.e, k = b.dataset.c, on = e ? (e === 'x' ? n?.f === 'x' : e === 'b' ? /b/i.test(n?.e || '') : (n?.e || '').includes(e)) : k === 'stack' ? stack : k === 'rest' ? !!c?.r : k === 'mic' ? !!hear : k === 'chord' && !!c?.ch; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (e) { b.disabled = !n; if (e === 'b') b.textContent = /B/.test(n?.e || '') ? 'Bend ½' : 'Bend'; } if (k === 'del') b.disabled = !used(c); });
  $('nkf').querySelectorAll('.nd').forEach(x => x.remove()); const put = (o, cls) => { for (const k in o?.f || {}) { const f = o.f[k].f; if (f === 'x') continue; const el = $('nkf').querySelector(`[data-k="${k}"][data-f="${f}"]`); if (el) { const i = document.createElement('i'); i.className = 'nd ' + cls; i.textContent = f; el.append(i); } } }; put(c, 'now'); if (!used(c)) put(before(), 'was'); const o = $('nkf').querySelector('.nd'), z = $('nkf'); if (o) { const f = o.closest('.fr'), l = f.offsetLeft - z.offsetLeft; if (+f.dataset.n && (l < z.scrollLeft + 50 || l + f.offsetWidth > z.scrollLeft + z.clientWidth)) z.scrollTo({ left: l - z.clientWidth / 2, behavior: 'smooth' }); }
  if (quiet) return; if (any()) $('thi')?.remove(); const el = el0(at.b), r = el.getBoundingClientRect(), lo = innerHeight - $('neck').offsetHeight - 24, hi = 76; if (r.bottom > lo || r.top < hi) $('play').scrollBy({ top: r.bottom > lo ? Math.min(r.bottom - lo + 20, r.top - hi) : r.top - hi, behavior: playing ? 'auto' : 'smooth' });
}
function before() { for (let i = at.b; i >= 0 && i >= at.b - 1; i--) { const T = onsets(D.bars[i]).filter(t => i < at.b || t < at.t).reverse().find(t => Object.keys(D.bars[i].n[t].f || {}).length); if (T != null) return D.bars[i].n[T]; } }
const clash = t => t % (len === 4 ? 4 : 3) !== 0; // between the notes the chosen length can reach
function move(d, by = len) { // walk to the next spot, making a new bar at the end
  dig = null; const L = barLen(D); if (d > 0) { let t = at.t + by; if (clash(at.t)) t = at.t - at.t % Q + Q; if (t >= L) { t -= L; if (t >= L || clash(t)) t = 0; at.t = t; if (++at.b === D.bars.length) { D.bars.push({ n: {} }); draw(); } return paint(); } at.t = t; } else { let t = clash(at.t) ? at.t - at.t % Q : at.t - by; if (t < 0) { if (!at.b) t = 0; else { at.b--; t = L - by; if (t < 0) t = 0; } } at.t = t; } paint();
}
function put(k, f, go = true, loud = true) { // write one note where the cursor is
  if (!cell()) at.t = fits(at.t, barLen(D)); const c0 = cell(), was = c0?.f?.[k]; at.k = k; const same = was && was.f === f && go && stack; change(() => { const b = D.bars[at.b], c = b.n[at.t] ||= {}; delete c.r; c.f ||= {}; if (same) { delete c.f[k]; drop(b, at.t); } else c.f[k] = { ...(was?.e ? { e: was.e } : {}), f }; tidy(b, at.t); }); if (typeof f === 'number') last = { k, f: f || last.f }; if (loud && !same) Snd.play(pitch(D, k, f), 'g', 0, f === 'x' ? .25 : .5, f === 'x' ? .03 : 1.2); if (!same && go && !stack) move(1);
}
function effect(e) {
  change(() => { const n = note(); if (!n) return; let s = n.e || ''; if (e === 'x') { if (n.f === 'x') n.f = n.o ?? 0; else { n.o = n.f; n.f = 'x'; } return; } if (e === 'b') s = /b/.test(s) ? s.replace('b', 'B') : /B/.test(s) ? s.replace('B', '') : s.replace(/[hs]/g, '') + 'b'; else s = s.includes(e) ? s.replace(e, '') : (/[hs]/.test(e) ? s.replace(/[hsbB]/g, '') : s) + e; if (s) n.e = s; else delete n.e; });
}
function tool(e) {
  const b = e.target.closest('button'); if (!b) return; if (b.dataset.e) return effect(b.dataset.e); const c = b.dataset.c;
  if (c === 'stack') { stack = !stack; paint(true); if (stack && !ls.get('stk', 0)) { ls.set('stk', 1); toast('Notes now stack on one beat. Tap the arrow to move on.'); } else $('toast').hidden = true; }
  else if (c === 'rest') { change(() => { const n = D.bars[at.b].n; if (n[at.t]?.r) delete n[at.t]; else { n[at.t] = { r: 1 }; tidy(D.bars[at.b], at.t); } }); if (cell()?.r && !stack) move(1); }
  else if (c === 'del') erase(); else if (c === 'chord') chordPop(b); else if (c === 'mic') hear ? mute() : listen();
}
function erase() { change(() => { const b = D.bars[at.b], c = b.n[at.t]; if (!c) return; if (c.f?.[at.k] && Object.keys(c.f).length > 1) delete c.f[at.k]; else delete b.n[at.t]; drop(b, at.t); }); }
function tapBar(e) {
  if (e.target.closest('#tadd')) { change(() => D.bars.push({ n: {} }), true); at = { ...at, b: D.bars.length - 1, t: 0 }; return paint(); } const m = e.target.closest('[data-mo]'); if (m) return barMenu(m, +m.dataset.mo); const el = e.target.closest('.tbar'); if (!el) return;
  const i = +el.dataset.b, r = el.querySelector('svg').getBoundingClientRect(), L = barLen(D), t = (e.clientX - r.x - 24) / (r.width - 34) * L, G = []; for (let x = 0; x < L; x += len) G.push([Math.abs(x - t), x]); for (const x of onsets(D.bars[i])) G.push([Math.abs(x - t) * .55, x]); G.sort((a, b) => a[0] - b[0]); dig = null;
  at = { b: i, t: G[0][1], k: Math.max(1, Math.min(6, Math.round((e.clientY - r.y - TOP) / SP) + 1)) }; const c = cell(); if (c?.f && !c.f[at.k]) { const K = Object.keys(c.f).map(Number).sort((a, b) => Math.abs(a - at.k) - Math.abs(b - at.k)); if (Math.abs(K[0] - at.k) < 1) at.k = K[0]; } const n = note(); if (n && n.f !== 'x') Snd.play(pitch(D, at.k, n.f), 'g', 0, .4, 1); paint(); if (playing) { halt(); start(); }
}

// ---- The neck
function neck() {
  const DOT = { 3: 1, 5: 1, 7: 1, 9: 1, 12: 2, 15: 1, 17: 1, 19: 1, 21: 1 }, F = 22; document.querySelector('.nks').innerHTML = [1, 2, 3, 4, 5, 6].map(k => { const n = Mu.name(tuning(D)[6 - k]); return `<b>${k === 1 ? n.toLowerCase() : n}</b>`; }).join('');
  $('nkf').innerHTML = Array.from({ length: F + 1 }, (_, f) => `<div class="fr ${f ? '' : 'op'}" data-n="${f}">${[1, 2, 3, 4, 5, 6].map(k => `<button data-k="${k}" data-f="${f}" tabindex="-1" aria-label="${Mu.name(tuning(D)[6 - k])} string, ${f ? 'fret ' + f : 'open'}"></button>`).join('')}${DOT[f] ? `<span class="ndt">${'<u></u>'.repeat(DOT[f])}</span>` : ''}<em>${f || ''}</em></div>`).join('');
  const P = new Map(), nf = $('nkf'); let hold = false; nf.onpointerdown = e => { const b = e.target.closest('button'); if (b && !e.button) { P.set(e.pointerId, [b, e.clientX, e.clientY]); if (P.size > 1) hold = true; b.classList.add('dn'); } }; nf.oncontextmenu = e => e.preventDefault();
  const end = e => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); p[0].classList.remove('dn'); if (e.type === 'pointerup' && Math.hypot(e.clientX - p[1], e.clientY - p[2]) < 12) put(+p[0].dataset.k, +p[0].dataset.f, !hold); if (!P.size && hold) { hold = false; if (!stack && used(cell())) move(1); } }; nf.onpointerup = nf.onpointercancel = nf.onpointerleave = end; // several fingers at once write a chord
}

// ---- Chords
const COMMON = ['C', 'D', 'E', 'F', 'G', 'A', 'Am', 'Bm', 'Dm', 'Em', 'F#m', 'Cadd9', 'Dsus4', 'E7', 'A7'];
let how = 'strum';
function chordPop(a) {
  const std = tuning(D).every((m, i) => m - tuning(D)[0] === TUNES[0][1][i] - TUNES[0][1][0]), seen = [...new Set(D.bars.flatMap(b => onsets(b).map(t => b.n[t].ch).filter(Boolean)))]; if (!std) how = 'name';
  pop(a, `<div class="cpk">${std ? seg('chw', [['strum', 'Strum'], ['pick', 'Pick'], ['name', 'Name Only']], how, 'flat') : ''}<input class="inp" id="chq" placeholder="Any chord, like Am7" aria-label="Chord name" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false"><div id="chl" class="chl"></div>${cell()?.ch ? '<button class="li dng" id="chx">Remove Chord Name</button>' : ''}</div>`, () => {
    const list = () => { const q = $('chq').value.trim().replace(/^[a-g]/, c => c.toUpperCase()), ok = q && Mu.parse(q); $('chl').innerHTML = q ? (ok ? (how === 'name' ? `<button class="chip" data-s="${esc(q)}">${esc(q)}</button>` : Mu.shapes(q).slice(0, 6).map(v => diagram(v, q).replace('class="dg"', `class="dg dgp" data-s="${esc(q)}"`)).join('')) : '<p class="mute sm">Not a chord yet</p>') : [...new Set([...seen, ...COMMON])].slice(0, 18).map(c => `<button class="chip" data-s="${esc(c)}">${esc(c)}</button>`).join(''); };
    list(); if (std) onSeg('chw', v => { how = v; list(); }); $('chq').oninput = list; $('chq').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('chl').querySelector('button')?.click(); }; $('chl').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; e.stopPropagation(); const v = b.dataset.fr ? { fr: b.dataset.fr.split(',').map(Number) } : Mu.shapes(b.dataset.s)[0]; unpop(); chord(b.dataset.s, v); }; if ($('chx')) $('chx').onclick = () => { unpop(); change(() => { const b = D.bars[at.b]; delete b.n[at.t].ch; drop(b, at.t); }); };
  });
}
function chord(sym, v) {
  const fr = v?.fr || [], K = fr.map((f, i) => [6 - i, f]).filter(x => x[1] >= 0); // low string first
  if (how === 'pick' && K.length) { const L = barLen(D), b0 = at.b, t0 = at.t; let end = t0; change(() => { const b = D.bars[b0], hi = K.slice(1).slice(-3), up = hi.length === 3 ? [0, 1, 2, 1] : [0, 1], half = Math.max(len * 4, 24); let n = 0; for (let t = t0; t < L; t += len, n++) { const r = n % (half / len), p = r === 0 ? K[Math.floor(n / (half / len)) % 2 && K[1][0] > 3 ? 1 : 0] : hi[up[(r - 1) % up.length]]; b.n[t] = { f: { [p[0]]: { f: p[1] } } }; end = t; } b.n[t0].ch = sym; tidy(b, t0 + len < L ? t0 + len : t0); }); at.t = end; move(1); return Snd.strum(fr.map(f => f < 0 ? f : f + (D.cap || 0) + tuning(D)[0] - 40)); }
  change(() => { const b = D.bars[at.b], c = b.n[at.t] ||= {}; c.ch = sym; if (how === 'strum' && K.length) { delete c.r; c.f = Object.fromEntries(K.map(([k, f]) => [k, { f }])); } tidy(b, at.t); }); if (K.length) Snd.strum(fr.map(f => f < 0 ? f : f + (D.cap || 0) + tuning(D)[0] - 40)); if (how === 'strum' && !stack) move(1); else paint();
}

// ---- Bars and settings
function barMenu(a, i) {
  const secEnd = () => { let j = i + 1; while (j < D.bars.length && !D.bars[j].s) j++; return j; }, b = D.bars[i], go = fn => () => { unpop(); fn(); };
  pop(a, `<button class="li" id="b1">${ic('plus')}Duplicate Bar</button>${b.s && secEnd() > i + 1 ? `<button class="li" id="b2">${ic('grid')}Duplicate Section</button>` : ''}<button class="li" id="b3">${ic('fwd')}Insert Bar After</button><button class="li" id="b4">${ic('text')}${b.s ? 'Rename' : 'Name'} Section</button>${b.s ? `<button class="li" id="b7">${ic('x')}Remove Section Name</button>` : ''}<hr>${onsets(b).length ? `<button class="li" id="b5">${ic('rubber')}Clear Bar</button>` : ''}<button class="li dng" id="b6">${ic('trash')}Delete Bar</button>`, () => {
    $('b1').onclick = go(() => { change(() => { const n = clone(b); delete n.s; D.bars.splice(i + 1, 0, n); at.b = i + 1; at.t = 0; }, true); paint(); }); if ($('b2')) $('b2').onclick = go(() => { const j = secEnd(); change(() => { D.bars.splice(j, 0, ...clone(D.bars.slice(i, j))); at.b = j; at.t = 0; }, true); paint(); });
    $('b3').onclick = go(() => { change(() => { D.bars.splice(i + 1, 0, { n: {} }); at.b = i + 1; at.t = 0; }, true); paint(); }); $('b4').onclick = go(() => ask('Section Name', b.s || (i ? 'Verse' : 'Intro'), v => change(() => { D.bars[i].s = v.slice(0, 40); }, true))); if ($('b7')) $('b7').onclick = go(() => change(() => { delete D.bars[i].s; }, true));
    if ($('b5')) $('b5').onclick = go(() => change(() => { D.bars[i].n = {}; }, true)); $('b6').onclick = go(() => { change(() => { D.bars.splice(i, 1); if (!D.bars.length) D.bars.push({ n: {} }); at.b = Math.min(at.b, D.bars.length - 1); at.t = 0; }, true); toast('Deleted the bar', 'Undo', () => D && step(past, next)); }); }, 1);
}
function meta(a, m) {
  const list = (L, on, fn) => pop(a, L.map(([v, l]) => `<button class="li" data-v="${v}"><span style="width:20px;display:flex;color:var(--ac)">${v === on ? ic('check', 20) : ''}</span>${esc(l)}</button>`).join(''), p => p.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { unpop(); fn(b.dataset.v); } }, 1);
  if (m === 'ts') return list(TS.map(x => [x, x]), D.ts.join('/'), v => { const n = v.split('/').map(Number), L = n[0] * Q * 4 / n[1], lost = D.bars.some(b => onsets(b).some(t => t >= L)); change(() => { D.ts = n; D.bars.forEach(b => onsets(b).forEach(t => { if (t >= L) delete b.n[t]; })); at.t = 0; }, true); if (lost) toast('Notes past the end of the shorter bars were cut', 'Undo', () => D && step(past, next)); });
  if (m === 'tun') return list(TUNES.map((x, i) => [i, x[0]]), D.tun, v => { change(() => { D.tun = +v; }, true); neck(); paint(true); });
  const [k, lo, hi, l] = m === 'bpm' ? ['bpm', 30, 260, 'BPM'] : ['cap', 0, 11, 'Capo']; pop(a, `<div class="li"><span class="grow">${l}</span><span class="st2"><button id="mt1" aria-label="Lower">−</button><b id="mt0">${D[k]}</b><button id="mt2" aria-label="Raise">+</button></span></div>${m === 'bpm' ? '<button class="li" id="mt3" style="justify-content:center;color:var(--ac)">Tap the Beat</button>' : ''}`, () => {
    const set = v => { v = Math.max(lo, Math.min(hi, v)); change(() => { D[k] = v; }); $('mt0').textContent = v; const b = document.querySelector(`#tms [data-m=${m}]`); b.innerHTML = m === 'bpm' ? `<b>${v}</b> BPM` : v ? `Capo <b>${v}</b>` : 'No Capo'; if (m === 'bpm') setBpm(v); }, rep = (id, d) => { let t; const b = $(id), stop = () => clearTimeout(t); b.onpointerdown = () => { set(D[k] + d); const go = () => { set(D[k] + d); t = setTimeout(go, 70); }; t = setTimeout(go, 420); }; b.onpointerup = b.onpointerleave = b.onpointercancel = stop; b.onclick = e => { if (!e.detail) set(D[k] + d); }; }; rep('mt1', -1); rep('mt2', 1); const T = []; if ($('mt3')) $('mt3').onclick = () => { const n = performance.now(); if (n - T[T.length - 1] > 2000) T.length = 0; T.push(n); if (T.length > 6) T.shift(); if (T.length > 2) set(Math.round(6e4 * (T.length - 1) / (n - T[0]))); }; });
}
function menu(a) {
  pop(a, `${tog('tq1', 'Let Notes Ring', D.ring, 'Off for tight, separate notes')}${others().length ? tog('tq4', 'Play Other Parts Too', ls.get('duet', true)) : ''}<button class="li" id="tq2">${ic('text')}Copy as Text</button>${Store.get(S.id) ? `<hr><button class="li dng" id="tq3">${ic('trash')}Delete Tab</button>` : ''}`, () => { onTog('tq4', v => ls.set('duet', v)); onTog('tq1', v => change(() => { D.ring = v; })); $('tq2').onclick = async () => { unpop(); const t = [S.title || 'My Tab', S.artist].filter(Boolean).join(' - ') + '\n' + text(D); try { await navigator.clipboard.writeText(t); toast('Copied the tab as text'); } catch { toast('This browser blocked copying'); } }; if ($('tq3')) $('tq3').onclick = () => { unpop(); const id = S.id; keep(true); remove([Store.get(id)]); }; }, 1);
}

// ---- Hearing it back
function start() {
  if (!any() && !(ls.get('duet', true) && others().length)) return toast('Tap the neck to add some notes first'); mute(); Snd.audio(); awake?.(); const L = barLen(D), sec1 = () => 60 / D.bpm / Q, O = ls.get('duet', true) ? others().map(p => p.tab).filter(d => barLen(d) === barLen(D)) : [], last1 = d => d.bars.reduce((z, b, i) => onsets(b).length ? i + 1 : z, 1), end = Math.max(...[D, ...O].map(last1)), from = at.b < end ? at.b : 0; playing = { b: from, t: 0, when: Snd.ac.currentTime + .12, marks: [], live: [] }; $('tpl').innerHTML = ic('stop'); $('tpl').classList.add('on'); $('tpl').setAttribute('aria-label', 'Stop');
  const tick = () => { const p = playing; if (!p || !D) return; const now = Snd.ac.currentTime, u = sec1();
    while (p.b < end && p.when < now + .25) { const c = D.bars[p.b]?.n[p.t]; if (c) { p.marks.push([p.when, p.b, p.t]); for (const k in c.r ? {} : c.f || {}) { const n = c.f[k], x = n.f === 'x', m = /m/.test(n.e || ''), hld = holdFor(D, p.b, p.t, k) * u; p.live.push(Snd.play(pitch(D, k, n.f), 'g', p.when - now + (6 - k) * .009, x ? .22 : m ? .35 : .5, x ? .03 : m ? Math.min(.16, hld) : hld)); } } for (const d of O) { const c2 = d.bars[p.b]?.n[p.t]; if (c2 && !c2.r) for (const k in c2.f || {}) { const n = c2.f[k], x = n.f === 'x'; p.live.push(Snd.play(pitch(d, k, n.f), 'g', p.when - now + (6 - k) * .009, x ? .12 : .28, x ? .03 : holdFor(d, p.b, p.t, k) * u)); } } { if (p.live.length > 60) p.live.splice(0, 30); } p.t++; p.when += u; if (p.t >= L) { p.t = 0; p.b++; } }
    let k = null; while (p.marks.length && p.marks[0][0] <= now) k = p.marks.shift(); if (k && k[1] < D.bars.length) { at = { ...at, b: k[1], t: k[2] }; const K = Object.keys(cell()?.f || {}); if (K.length) at.k = +K[0]; paint(); } if (p.b >= end && now > p.when) return halt(); p.id = setTimeout(tick, 30); }; tick();
}
function holdFor(d, b, t, k) { const L = barLen(d); for (let i = b, base = -t; i < d.bars.length && i < b + 3; base += L, i++) for (const u of onsets(d.bars[i])) if ((i > b || u > t) && (d.bars[i].n[u].r || !d.ring || d.bars[i].n[u].f?.[k])) return Math.min(L, base + u); return Math.min(L, 48); }
function halt() { if (!playing) return; clearTimeout(playing.id); playing.live.forEach(s => s?.stop?.()); playing = null; if ($('tpl')) { $('tpl').innerHTML = ic('play'); $('tpl').classList.remove('on'); $('tpl').setAttribute('aria-label', 'Play'); } }

// ---- Writing down what you play into the microphone, one note at a time
const place = m => { let best = null; for (let k = 1; k <= 6; k++) { const f = m - pitch(D, k, 0); if (f < 0 || f > 19) continue; const c = (f ? Math.abs(f - last.f) : .3) + Math.abs(k - last.k) * .35 + f * .06; if (!best || c < best[0]) best = [c, k, f]; } return best; };
function listen() {
  halt(); const h = hear = { min: 1, pm: 0, n: 0, got: null, st: 0 }; paint(true);
  Snd.listen(d => { if (hear !== h || !D) return; h.min = Math.min(h.min * 1.02, Math.max(d.rms, 1e-6)); if (d.rms > h.min * 1.45 && d.rms > .004) { if (!h.loud) h.st = performance.now(); h.loud = 1; } else h.loud = 0; if (d.rms < .004) { h.got = null; h.n = 0; h.min = d.rms; return; } if (!d.hz) return; const m = Math.round(69 + 12 * Math.log2(d.hz / 440)); if (m === h.pm) h.n++; else { h.pm = m; h.n = 1; } if (h.n < 3 || (m === h.got && !(performance.now() - h.st < 300 && performance.now() - h.at > 350))) return; const p = place(m); if (!p) return; h.got = m; h.at = performance.now(); h.st = 0; h.min = d.rms; put(p[1], p[2], true, false); }).then(() => { if (hear !== h) return Snd.unlisten(); toast('Listening. Play one note at a time.'); }).catch(() => { if (hear === h) { hear = null; paint(true); } toast('No microphone access. Allow it in Settings, or tap the neck.'); });
}
function mute() { if (!hear) return; hear = null; Snd.unlisten(); if (D) paint(true); }

// ---- Computer keyboard
function keys(e) {
  if (!D || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('dlg').open || $('ask').open || !$('pop').hidden) return; const k = e.key, L = k.toLowerCase(), stop = () => { e.preventDefault(); e.stopPropagation(); };
  if (e.metaKey || e.ctrlKey) { if (L === 'z') { stop(); e.shiftKey ? step(next, past) : step(past, next); } else if (L === 'y') { stop(); step(next, past); } return; } if (e.altKey) return;
  if (k === 'ArrowRight' || k === 'ArrowLeft') { stop(); move(k === 'ArrowRight' ? 1 : -1); } else if (k === 'ArrowUp' || k === 'ArrowDown') { stop(); at.k = Math.max(1, Math.min(6, at.k + (k === 'ArrowUp' ? -1 : 1))); dig = null; paint(); }
  else if (/^\d$/.test(k)) { stop(); const now = Date.now(), two = dig && now - dig.at < 900 && dig.v * 10 + +k <= 24 && dig.v > 0 ? dig.v * 10 + +k : +k; put(at.k, two, false); dig = { v: two, at: now }; }
  else if (k === 'Backspace' || k === 'Delete') { stop(); erase(); } else if (k === ' ' && e.target.tagName !== 'BUTTON' || k === ' ' && e.target.closest('#neck')) { stop(); playing ? halt() : start(); } else if (/^[hpsbvmxn]$/.test(L)) { stop(); if (L === 'x' && !note()) put(at.k, 'x', false); else effect(L === 'p' ? 'h' : L); } else if (L === 'r') { stop(); $('tfx').querySelector('[data-c=rest]').click(); }
}
return { open, tex, text, peek, pieces, blank, TUNES, onsets, barLen };
})();

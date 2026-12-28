// Chord library: circle of fifths, construction, neck or keyboard, every shape.
let tc = ls.get('tc', { r: 0, q: '' });
const FIFTHS = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5], minorQ = q => /^(m(?!aj)|dim)/.test(q);
const symOf = () => Mu.rootName(tc.r, minorQ(tc.q)) + tc.q, qInfo = q => { for (const f of Mu.FAMILIES) for (const x of f[2]) if (x[0] === q) return x; return null; };
function showChord(sym) { const c = Mu.parse(sym); if (!c) return; let q = c.q.replace(/[()]/g, ''); if (!qInfo(q)) { const s = Mu.simplify(sym).replace(/^[A-G][#b]?/, ''); q = qInfo(s) ? s : ''; } tc = { r: c.root, q }; setTm('lib'); go('chords'); }
function wheel(T) { // circle of fifths; the chord's own notes are joined up in the middle, each pointing at its place on the ring
  const mi = minorQ(tc.q), ki = FIFTHS.indexOf(Mu.mod(tc.r + (mi ? 3 : 0))), nums = { '0M': 'I', '11M': 'IV', '1M': 'V', '0m': 'vi', '11m': 'ii', '1m': 'iii' }, P = (r, a) => [200 + r * Math.sin(a), 200 - r * Math.cos(a)].map(x => x.toFixed(1)).join(' ');
  let s = '', top = ''; FIFTHS.forEach((r, i) => { const a = (i - .5) * Math.PI / 6, b = (i + .5) * Math.PI / 6;
    for (const [w, R1, R2, root] of [['M', 194, 134, r], ['m', 131, 80, Mu.mod(r + 9)]]) {
      const n = nums[Mu.mod(i - ki) + w], on = (w === 'm') === mi && root === tc.r, [x, y] = P((R1 + R2) / 2, i * Math.PI / 6).split(' ').map(Number), nm = Mu.rootName(root, w === 'm') + (w === 'm' ? 'm' : '');
      const g = `<g class="${on ? 'w1' : n ? 'w2' : 'w0'}" style="--h:${Art.HUE(i)}"><path d="M${P(R1, a)}A${R1} ${R1} 0 0 1 ${P(R1, b)}L${P(R2, b)}A${R2} ${R2} 0 0 0 ${P(R2, a)}Z" data-root="${root}" data-m="${w}" role="button" aria-label="${nm}"/><text x="${x}" y="${y + (n ? 1 : 7)}" text-anchor="middle" font-size="${w === 'M' ? 23 : nm.length > 2 ? 16 : 18}">${nm}</text>${n ? `<text x="${x}" y="${y + 18}" text-anchor="middle" font-size="14">${n}</text>` : ''}</g>`; if (on) top = g; else s += g; } });
  const pos = [...new Map(T.map(t => [t.pc, t])).values()].map(t => [FIFTHS.indexOf(t.pc), t]).sort((a, b) => a[0] - b[0]), n = pos.length, C = k => P(56, k * Math.PI / 6);
  let d = ''; pos.forEach(([k], i) => { if (n > 1 && (n > 2 || !i)) d += `M${C(k)}Q200 200 ${C(pos[(i + 1) % n][0])}`; });
  const mid = `<circle cx="200" cy="200" r="56" class="wr"/>${FIFTHS.map((_, k) => `<circle cx="${C(k).split(' ')[0]}" cy="${C(k).split(' ')[1]}" r="1.8" fill="var(--mute)"/>`).join('')}<path d="${d}" class="wl"/>${pos.map(([k, t]) => { const [x, y] = C(k).split(' '); return `<circle cx="${x}" cy="${y}" r="${t.role === 'r1' ? 11 : 7.5}" fill="var(--${t.role})"/>`; }).join('')}`;
  return `<svg class="wheel" viewBox="-14 -14 428 428"><circle cx="200" cy="200" r="206" class="wd"/>${s}${mid}${top}</svg>`;
}
function neck(T) {
  const by = {}; T.forEach(t => by[t.pc] = t); const F = 15, fx = f => f ? 46 + (f - .5) * 62 : 22, y = i => 18 + i * 27; let s = '';
  for (const f of [3, 5, 7, 9, 15]) s += `<circle cx="${fx(f)}" cy="85.500" r="6" fill="var(--soft)"/>`; s += `<circle cx="${fx(12)}" cy="58.500" r="6" fill="var(--soft)"/><circle cx="${fx(12)}" cy="112.500" r="6" fill="var(--soft)"/>`;
  for (let f = 0; f <= F; f++) s += `<path d="M${46 + f * 62} 18v135" stroke="${f ? 'var(--line)' : 'var(--ink)'}" stroke-width="${f ? 1.5 : 5}"/>`; for (let i = 0; i < 6; i++) s += `<path d="M46 ${y(i)}h${F * 62}" stroke="var(--mute)" stroke-width="${.7 + i * .35}"/>`;
  for (let i = 0; i < 6; i++) for (let f = 0; f <= F; f++) { const m = Mu.TUNING[5 - i] + f, t = by[m % 12]; if (t) { const l = dots === 'lab' ? t.lab : t.note; s += `<g data-n="${m}" style="cursor:pointer"><circle cx="${fx(f)}" cy="${y(i)}" r="12" fill="var(--${t.role})"/><text x="${fx(f)}" y="${y(i) + 4.600}" text-anchor="middle" font-size="${l.length > 2 ? 10 : 13}" font-weight="600" fill="light-dark(#fff,#000)">${l}</text></g>`; } }
  for (const f of [3, 5, 7, 9, 12, 15]) s += `<text x="${fx(f)}" y="180" text-anchor="middle" font-size="14" fill="var(--mute)">${f}</text>`;
  return `<svg viewBox="0 0 ${50 + F * 62} 186">${s}</svg>`;
}
// Keys that contain this chord, with its number in each
function keysOf() {
  const q = tc.q, t = /^(dim|m7b5)/.test(q) ? 'dim' : /^(7|9|11|13)(?!sus)/.test(q) ? 'V' : minorQ(q) ? 'm' : /^(|maj7|maj9|add9|6|69|maj7#11)$/.test(q) ? '' : null; if (t === null || q === 'dim7' || q === 'mmaj7') return [];
  const o = []; for (let k = 0; k < 12; k++) for (const x of Mu.inKey(k, false)) if (Mu.mod(k + x.n) === tc.r && (t === 'V' ? x.num === 'V' : x.sym.replace(/^[A-G][#b]?/, '') === t) && !(q === 'maj7#11' && x.num !== 'IV') && !(/^maj/.test(q) && x.num === 'V')) o.push([k, x.num]);
  return o.sort((a, b) => ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'].indexOf(a[1]) - ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'].indexOf(b[1]));
}
function theoryPage() {
  $('ta').innerHTML = seg('tmo', [['lib', 'Browse'], ['find', 'Identify']], tm, 'glass'); onSeg('tmo', v => { setTm(v); $('home').scrollTop = 0; theoryPage(); }); if (tm === 'find') return findPage();
  const sym = symOf(), T = Mu.tones(sym), Q = qInfo(tc.q), G = sec === 'g', c = Mu.parse(sym), K = keysOf(), fam = Mu.FAMILIES.find(f => f[2].some(x => x[0] === tc.q)), SH = { Triads: 'Triads', Sevenths: '7ths', 'Suspended and added': 'Sus & Add', Extended: 'Extended', Altered: 'Altered' }; ls.set('tc', tc); hue(Art.HUE(FIFTHS.indexOf(Mu.mod(tc.r + (minorQ(tc.q) ? 3 : 0))))); $('view').onclick = null;
  $('view').innerHTML = `<div class="hd chd"><div class="bw"></div><div class="chi"><div class="cht"><h1 class="${sym.length > 7 ? 'n3' : sym.length > 4 ? 'n2' : ''}">${esc(sym)}</h1><div class="chq"><p class="by">${Q[1]}</p><button class="hr" id="hear">Play</button></div><div class="tn">${T.map(t => `<div class="${t.role}"><b>${t.note}</b>${t.lab === '1' ? 'Root' : t.lab}</div>`).join('')}</div><p class="why">${Q[3]}</p></div>${wheel(T)}</div></div>
   <div class="sh ty"><h2>Type</h2>${seg('fm', Mu.FAMILIES.map(f => [f[0], SH[f[0]]]), fam[0], 'flat')}</div><div class="tys" id="fq"></div>
   ${shelf('Found In', K.map(([k, n]) => `<button data-k="${k}" style="--h:${Art.HUE(Art.POS(k))}" aria-label="${n} in ${Mu.rootName(k)} major"><b>${Mu.rootName(k)}</b><span>${n}</span></button>`).join('')).replace('class="shelf"', 'class="shelf keys" id="kin"')}
   <div class="sh"><h2>${G ? 'Fretboard' : 'Keyboard'}</h2>${seg('dt', [['lab', 'Intervals'], ['note', 'Notes']], dots, 'flat')}</div><div class="page"><div class="neck" id="nk"></div></div>
   <div id="ways"></div>`;
  const again = () => { const y = $('home').scrollTop; theoryPage(); $('home').scrollTop = y; }, drawFam = n => { $('fq').innerHTML = Mu.FAMILIES.find(x => x[0] === n)[2].map(x => `<button data-q="${x[0]}" class="${x[0] === tc.q ? 'on' : ''}"><b>${esc(Mu.rootName(tc.r, minorQ(x[0])) + x[0])}</b><span>${x[1]}</span></button>`).join(''); }; drawFam(fam[0]);
  onSeg('fm', drawFam); $('fq').onclick = e => { const b = e.target.closest('button'); if (b) { tc.q = b.dataset.q; again(); hear(); } }; $('hear').onclick = hear; if ($('kin')) $('kin').onclick = e => { const b = e.target.closest('button'); if (b) { tc = { r: +b.dataset.k, q: '' }; again(); hear(); } };
  $('view').querySelector('.wheel').onclick = e => { const p = e.target.closest('path'); if (!p) return; const m = p.dataset.m === 'm'; tc.r = +p.dataset.root; if (m !== minorQ(tc.q)) tc.q = m ? 'm' : ''; again(); hear(); };
  const low = () => { if (G) { $('nk').innerHTML = neck(T); $('nk').onclick = e => { const g = e.target.closest('[data-n]'); if (g) Snd.play(+g.dataset.n, 'g', 0, .6, 0, true); }; } else { const m = {}, l = { none: 1 }; for (let k = 48; k <= 84; k++) { const t = T.find(t => t.pc === k % 12); if (t) { m[k] = t.role; l[k] = dots === 'lab' ? t.lab : t.note; } } kb($('nk'), { lo: 48, hi: 84, h: 150, marks: m, labels: l }); } ways(sym, T, c, G); };
  low(); onSeg('dt', v => { dots = v; ls.set('dots', v); low(); });
}
function hear() { const s = symOf(); if (sec === 'g') { const v = Mu.shapes(s)[0]; if (v) Snd.strum(v.fr); } else { const c = Mu.parse(s); c.iv.forEach(i => Snd.play(48 + c.root + i, 'p', 0, .4)); } }
let wayIO = null;
function ways(sym, T, c, G) {
  const el = $('ways'), nm = p => (T.find(t => t.pc === p) || {}).note || Mu.name(p);
  if (G) {
    const A = Mu.allShapes(sym), S = [['Shapes', A.start], ['Up the Neck', A.rootpos], ...A.inv.map(([p, l]) => [`${nm(p)} in the Bass`, l]), [c.iv.length > 3 ? 'Four-String Shapes' : 'Three-String Shapes', A.small]].filter(x => x[1].length);
    const fill = (x, l) => { x.innerHTML = l.map(v => diagram(v, sym, v.fr.includes(0) && v.lo < 5 ? 'Open' : 'Fret ' + v.lo)).join(''); };
    el.innerHTML = S.map(([n, l]) => `<div class="sh"><h2>${n}</h2><span class="mute">${l.length}</span></div><div class="shelf shp"></div>`).join('');
    wayIO?.disconnect(); wayIO = new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { wayIO.unobserve(e.target); fill(e.target, S[e.target.i][1]); } }), { root: $('home'), rootMargin: '500px 0px' }); // draw each row just before it scrolls in
    el.querySelectorAll('.shp').forEach((x, i) => { x.i = i; if (i < 2) fill(x, S[i][1]); else wayIO.observe(x); });
  } else {
    const n = Math.min(4, new Set(c.iv.map(Mu.mod)).size), N = ['Root Position', '1st Inversion', '2nd Inversion', '3rd Inversion'], V = i => { let v = [...new Set(c.iv.map(Mu.mod))].sort((a, b) => a - b).slice(0, 4).map(x => 60 + c.root + x); for (let j = 0; j < i; j++) v.push(v.shift() + 12); while (v[0] > 67) v = v.map(x => x - 12); return v; };
    el.innerHTML = `<div class="sh"><h2>Inversions</h2></div><div class="ivs">${[...Array(n)].map((_, i) => `<div class="page"><div id="iv${i}"></div><p>${N[i]}</p></div>`).join('')}</div>`;
    for (let i = 0; i < n; i++) { const m = {}, l = { none: 1 }; V(i).forEach(x => { const t = T.find(t => t.pc === x % 12); m[x] = t ? t.role : 'r1'; l[x] = t ? (dots === 'lab' ? t.lab : t.note) : ''; }); kb($('iv' + i), { lo: 57, hi: 86, h: 104, marks: m, labels: l }); }
  }
}

// ===== Identify: tap the notes you are holding, get the chord, then see where it can go =====
let tm = ls.get('tm', 'lib'), held = ls.get('held', { g: [-1, -1, -1, -1, -1, -1], p: [] }), sel = 0, path = [], home2 = null;
const setTm = v => { tm = v; ls.set('tm', v); };
const IVN = ['', 'Half step', 'Whole step', 'Minor 3rd', 'Major 3rd', 'Perfect 4th', 'Tritone', 'Perfect 5th', 'Minor 6th', 'Major 6th', 'Minor 7th', 'Major 7th'];
const QALL = Mu.FAMILIES.flatMap(f => f[2]).map((x, i) => ({ q: x[0], l: x[1], d: x[3], i, iv: [...new Set(Mu.parse('C' + x[0]).iv.map(Mu.mod))] }));
const midis = () => sec === 'g' ? held.g.map((f, i) => f < 0 ? null : Mu.TUNING[i] + f).filter(x => x != null) : [...held.p].sort((a, b) => a - b);
function detect(ms) { // best names first. The lowest note decides between chords that share the same notes.
  const S = new Set(ms.map(Mu.mod)), bass = Mu.mod(Math.min(...ms)), hit = [], near = [];
  for (const Q of QALL) for (const r of S) {
    const iv = Q.iv.map(x => Mu.mod(x + r)), miss = iv.filter(x => !S.has(x)), extra = [...S].filter(x => !iv.includes(x)), low = r === bass ? 0 : 1.5;
    const c = { r, Q, miss, bass, sym: Mu.rootName(r, minorQ(Q.q)) + Q.q + (r !== bass && iv.includes(bass) ? '/' + spell(Mu.rootName(r, minorQ(Q.q)) + Q.q, bass) : ''), base: Mu.rootName(r, minorQ(Q.q)) + Q.q };
    const okMiss = miss.every(m => { const d = Mu.mod(m - r); return (d === 7 && iv.length > 3) || (/1[13]/.test(Q.q) && (d === 2 || (d === 5 && /13/.test(Q.q)))); });
    if (!extra.length && okMiss && (!miss.length || S.size > 2)) hit.push({ ...c, s: low + miss.length * 3 + Q.i * .02 }); else if (!extra.length && miss.length === 1 && iv.length < 5) near.push({ ...c, s: low + Q.i * .05 }); else if (!miss.length && extra.length === 1 && S.size > 3) near.push({ ...c, s: 1 + low + Q.i * .05 - iv.length * .2 });
  }
  const by = (a, b) => a.s - b.s; return { hit: hit.sort(by).slice(0, 7), near: near.sort(by).slice(0, 7), S, bass };
}
const flat2 = n => n.replace(/♯/g, '#').replace(/♭/g, 'b'), spell = (sym, pc) => flat2(Mu.tones(sym).find(t => t.pc === pc)?.note || Mu.name(pc));
function identify(L) { if (!$('ins')) return; held.p = L; sel = 0; path = []; home2 = null; ls.set('held', held); draw(); } // notes from a plugged-in piano
function findPage() {
  const G = sec === 'g'; $('view').onclick = null;
  $('view').innerHTML = `<div class="hd chd idh"><div class="bw"></div><div id="idb"></div><div class="chi"><div class="cht" id="idt"></div></div></div><div class="sh idk"><h2>${G ? 'Your Hand' : 'Your Notes'}</h2><button class="txt" id="clr">Clear</button></div><div class="page"><div class="neck" id="ins"></div></div><div id="alt"></div><div id="nxt"></div>`;
  $('clr').onclick = () => { G ? held.g.fill(-1) : held.p = []; changed(); };
  $('ins').onclick = e => { const t = e.target.closest('[data-s],[data-k]'); if (!t) return; if (G) { const i = +t.dataset.s, f = +t.dataset.f; held.g[i] = held.g[i] === f ? -1 : f; if (held.g[i] >= 0) Snd.play(Mu.TUNING[i] + f, 'g', 0, .6, 0, true); } else { const k = +t.dataset.k, a = held.p.indexOf(k); a < 0 ? held.p.push(k) : held.p.splice(a, 1); if (a < 0) Snd.play(k, 'p', 0, .5); } changed(); };
  const changed = () => { sel = 0; path = []; home2 = null; ls.set('held', held); draw(); }; draw();
}
function draw() {
  const G = sec === 'g', ms = midis(), D = ms.length ? detect(ms) : null, n = D ? D.S.size : 0, H = D?.hit[sel], T = H ? Mu.tones(H.base) : [];
  const low = D && [...new Set(ms.map(Mu.mod))].map(p => Mu.name(p)), chips = H ? T.filter(t => D.S.has(t.pc)).map(t => [t.note, t.lab === '1' ? 'Root' : t.lab, t.role]) : D ? low.map(x => [x.replace('#', '♯').replace(/b$/, '♭'), '', 'nn']) : [];
  let big = 'Tap your notes', sub = G ? 'Tap a fret for each finger. Tap left of the nut for an open string.' : 'Tap every key you’re holding.', why = '';
  if (H) { big = H.sym; sub = H.Q.l; const no = H.miss.map(m => T.find(t => t.pc === m)).filter(Boolean), inv = H.bass !== H.r && [...new Set(H.Q.iv)].sort((a, b) => a - b).indexOf(Mu.mod(H.bass - H.r)); why = H.Q.d + (inv > 0 ? ` ${T.find(t => t.pc === H.bass)?.note || ''} is the lowest note, so this is ${inv < 4 ? ['', '1st', '2nd', '3rd'][inv] + ' inversion' : 'an inversion'}.` : '') + (no.length ? ` You’ve left out the ${no.map(t => t.lab).join(' and ')}, which is fine.` : ''); }
  else if (n === 1) { big = low[0]; sub = 'One note. Add more to build a chord.'; } else if (n === 2) { big = low.join(' + '); sub = IVN[Mu.mod(Math.max(...ms) - Math.min(...ms))] || 'Two notes'; why = 'Add a third note to name the chord.'; } else if (n) { big = 'No common name'; sub = D.near.length ? 'The closest chords are below.' : 'Try taking a note away.'; }
  if (H) hue(Art.HUE(FIFTHS.indexOf(Mu.mod(H.r + (minorQ(H.Q.q) ? 3 : 0)))));
  $('idb').innerHTML = n > 1 ? Art.symbol({ id: 'x', kind: 'score', fp: [...ms, ms[0]] }, 'big2') : '';
  $('idt').innerHTML = `<div class="idl"><h1 class="${!H && n !== 1 ? 'n0' : big.length > 7 ? 'n3' : big.length > 4 ? 'n2' : ''}">${esc(big)}</h1><div class="chq"><p class="by">${sub}</p>${n ? '<button class="hr" id="hear">Play</button>' : ''}${H ? '<button class="hr" id="allsh">All Shapes</button>' : ''}</div></div><div class="idr">${chips.length ? `<div class="tn">${chips.map(([a, b, r]) => `<div class="${r}"><b>${a}</b>${b}</div>`).join('')}</div>` : ''}${why ? `<p class="why">${why}</p>` : ''}</div>`.replace('All Shapes', G ? 'Shapes' : 'Inversions');
  if ($('hear')) $('hear').onclick = () => G ? Snd.strum(held.g) : ms.forEach(m => Snd.play(m, 'p', 0, .4)); if ($('allsh')) $('allsh').onclick = () => showChord(H.base);
  const by = {}; T.forEach(t => by[t.pc] = t); if (G) $('ins').innerHTML = tapNeck(by); else { const m = {}, l = { none: 1 }; held.p.forEach(k => { m[k] = by[k % 12]?.role || 'rn'; l[k] = by[k % 12]?.note || Mu.name(k); }); kb($('ins'), { lo: 48, hi: 83, h: 190, marks: m, labels: l }); $('ins').onpointerdown = $('ins').onpointermove = $('ins').onpointerup = null; $('ins').classList.add('pick'); if (!$('ins').parentNode.classList.contains('kbs')) $('ins').parentNode.classList.add('kbs'); }
  const L = H ? D.hit.map((x, i) => [x, i]).filter(x => x[1] !== sel) : D && n > 1 ? D.near.map(x => [x, -1]) : [], same = H && L.some(([x]) => !x.miss.length && !H.miss.length && x.r !== H.r);
  $('alt').innerHTML = L.length ? `<div class="sh"><h2>${H ? 'Could Also Be' : n === 2 ? 'Could Become' : 'Closest'}</h2></div>${same ? '<p class="mute note">Same notes, different root. The lowest note usually decides the name.</p>' : ''}<div class="tys">${L.map(([x, i]) => `<button data-i="${i}" data-c="${esc(x.base)}"><b>${esc(x.sym)}</b><span>${i < 0 ? (x.miss[0] != null ? 'Add ' + (Mu.tones(x.base).find(t => t.pc === x.miss[0])?.note || '') : x.Q.l) : x.Q.l}</span></button>`).join('')}</div>` : '';
  $('alt').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (+b.dataset.i < 0) return showChord(b.dataset.c); sel = +b.dataset.i; path = []; home2 = null; draw(); }; if (H) { path = path.length ? path : [H.base]; nextUp(); } else $('nxt').innerHTML = '';
}
function tapNeck(by) { // a neck to tap: one note a string, with room for fingers
  const F = 15, W = 62, X = f => f ? 58 + (f - .5) * W : 26, Y = i => 26 + i * 42; let s = '';
  for (const f of [3, 5, 7, 9, 15]) s += `<circle cx="${X(f)}" cy="131" r="7" fill="var(--soft)"/>`; for (const y of [89, 173]) s += `<circle cx="${X(12)}" cy="${y}" r="7" fill="var(--soft)"/>`;
  for (let f = 0; f <= F; f++) s += `<path d="M${58 + f * W} 26v210" stroke="${f ? 'var(--line)' : 'var(--ink)'}" stroke-width="${f ? 1.5 : 6}"/>`; for (let i = 0; i < 6; i++) s += `<path d="M58 ${Y(i)}h${F * W}" stroke="var(--mute)" stroke-width="${.8 + i * .4}"/>`;
  for (let i = 0; i < 6; i++) { const st = 5 - i, at = held.g[st]; if (at < 0) s += `<path d="M20 ${Y(i) - 6}l12 12m0-12l-12 12" stroke="var(--mute)" stroke-width="2" stroke-linecap="round"/>`; else { const pc = Mu.mod(Mu.TUNING[st] + at), t = by[pc], n = t?.note || Mu.name(pc), c = t ? `var(--${t.role})` : 'var(--ink)'; s += `<circle cx="${X(at)}" cy="${Y(i)}" r="17" fill="${at ? c : 'var(--pg)'}" stroke="${c}" stroke-width="2.5"/><text x="${X(at)}" y="${Y(i) + 5.5}" text-anchor="middle" font-size="16" font-weight="700" fill="${at ? 'light-dark(#fff,#000)' : c}">${n}</text>`; }
    for (let f = 0; f <= F; f++) s += `<rect x="${f ? 58 + (f - 1) * W : 0}" y="${Y(i) - 21}" width="${f ? W : 54}" height="42" fill="transparent" data-s="${st}" data-f="${f}" role="button" aria-label="${['Low E', 'A', 'D', 'G', 'B', 'High E'][st]} string, ${f ? 'fret ' + f : 'open'}"/>`; }
  for (const f of [3, 5, 7, 9, 12, 15]) s += `<text x="${X(f)}" y="268" text-anchor="middle" font-size="15" fill="var(--mute)">${f}</text>`; return `<svg viewBox="0 0 ${62 + F * W} 274" class="hand">${s}</svg>`;
}

// ---- What comes next. Each move: numeral, steps above the key note, chord type, reason. {n} becomes the note n steps above the key note.
const GO = { M: {
  I: [['V', 7, '', 'Builds tension that wants to fall back to {0}.'], ['IV', 5, '', 'Steps away from home. Open and easy.'], ['vi', 9, 'm', 'The relative minor. Two shared notes make it a soft move.'], ['ii', 2, 'm', 'Sets up V. Try I, ii, V, I.'], ['♭VII', 10, '', 'Borrowed from {0} minor. A classic rock sound.'], ['V7 of vi', 4, '7', '{8} is outside the key and pulls up to {9}. Follow it with {9}m.']],
  ii: [['V', 7, '', 'The most common setup in jazz: ii, V, I.'], ['IV', 5, '', 'Two shared notes. Keeps moving without much tension.'], ['vi', 9, 'm', 'Stays in the minor side of the key.'], ['♭II7', 1, '7', 'Slides down a half step into I. A jazz stand-in for V.']],
  iii: [['vi', 9, 'm', 'The root falls a 5th, the strongest way a root can move.'], ['IV', 5, '', 'The root climbs one half step.'], ['ii', 2, 'm', 'Walks down toward V.']],
  IV: [['V', 7, '', 'Raises the tension one more step before going home.'], ['I', 0, '', 'The “Amen” ending. Softer than V to I.'], ['ii', 2, 'm', 'Two shared notes, a little darker.'], ['iv', 5, 'm', 'Borrowed from minor. {9} drops to {8}, then to {7} when I arrives.'], ['vi', 9, 'm', 'Skips home for the relative minor.']],
  V: [['I', 0, '', 'The strongest pull there is. {11} rises a half step to {0}.'], ['vi', 9, 'm', 'The fake ending. The ear expects I and gets its relative minor.'], ['IV', 5, '', 'Backs away from the tension. All over blues and rock.']],
  vi: [['IV', 5, '', 'Part of the famous four: I, V, vi, IV.'], ['ii', 2, 'm', 'The root falls a 5th and heads for V.'], ['V', 7, '', 'Steps down and builds tension.'], ['I', 0, '', 'Back home on two shared notes.'], ['iii', 4, 'm', 'Stays dark and floating.']],
  'vii°': [['I', 0, '', '{11} rises to {0} while {5} falls to {4}.'], ['iii', 4, 'm', 'The root climbs a 4th, delaying home.']] },
 m: {
  i: [['VI', 8, '', 'Two shared notes, and it opens up into major.'], ['VII', 10, '', 'One step down. Try i, VII, VI, VII.'], ['iv', 5, 'm', 'Darker, and still in the key.'], ['V7', 7, '7', '{11} is raised out of the scale so it pulls to {0}.'], ['III', 3, '', 'The relative major. Two shared notes.']],
  'ii°': [['V7', 7, '7', 'The minor version of ii, V, i.'], ['i', 0, 'm', 'Closes straight in on home.']],
  III: [['VI', 8, '', 'The root falls a 5th.'], ['VII', 10, '', 'One step below home, ready to climb to i.'], ['iv', 5, 'm', 'Turns back toward minor.']],
  iv: [['V7', 7, '7', 'Adds {11}, which pulls to {0}.'], ['i', 0, 'm', 'A soft landing with no strong pull.'], ['VII', 10, '', 'The root climbs a 4th and heads for III.']],
  v: [['i', 0, 'm', 'Home, but gently. There’s no {11} pulling up.'], ['VI', 8, '', 'The root climbs one half step.']],
  V: [['i', 0, 'm', 'The strongest pull. {11} rises a half step to {0}.'], ['VI', 8, '', 'The fake ending. The ear expects i.']],
  VI: [['VII', 10, '', 'Climbs toward home: VI, VII, i.'], ['V7', 7, '7', 'The root drops a half step, then pulls to i.'], ['III', 3, '', 'The root climbs a 5th into the relative major.'], ['iv', 5, 'm', 'Two shared notes, darker.']],
  VII: [['i', 0, 'm', 'One step up to home.'], ['VI', 8, '', 'Keeps walking down: i, VII, VI, V7.'], ['III', 3, '', 'Works like V to I in the relative major.']] } };
const FIT = { M: [['M', 0, 'I'], ['M', 7, 'V'], ['M', 5, 'IV'], ['m', 3, 'III'], ['m', 8, 'VI'], ['m', 10, 'VII'], ['m', 7, 'V']], D: [['M', 7, 'V'], ['m', 7, 'V'], ['m', 10, 'VII']], m: [['m', 0, 'i'], ['M', 9, 'vi'], ['M', 2, 'ii'], ['M', 4, 'iii'], ['m', 5, 'iv'], ['m', 7, 'v']], d: [['M', 11, 'vii°'], ['m', 2, 'ii°']] };
const fits = sym => { const c = Mu.parse(sym), I = c.iv.map(Mu.mod), h = x => I.includes(x), t = h(4) ? (h(10) ? 'D' : 'M') : h(3) ? (h(6) && !h(7) ? 'd' : 'm') : 'M'; return FIT[t].filter(x => !(x[2] === 'V' && h(11) && t === 'M')).map(([m, n, num]) => ({ m, k: Mu.mod(c.root - n), num })); };
function moves(sym, K) {
  const c = Mu.parse(sym), A = Mu.tones(sym), P = new Set(A.map(t => t.pc)), key = Mu.inKey(K.k, K.m === 'm'), o = (GO[K.m][K.num] || []).map(([num, n, q, why]) => {
    const d = key.find(x => x.n === n), s = d && d.sym.replace(/^[A-G][#b]?/, '') === q ? d.sym : (d && q !== 'dim' ? d.sym.match(/^[A-G][#b]?/)[0] : Mu.rootName(K.k + n, q === 'm')) + q, B = Mu.tones(s), N = x => { const p = Mu.mod(K.k + x); return (B.find(t => t.pc === p) || A.find(t => t.pc === p))?.note || Mu.rootName(p); }, sh = B.filter(t => P.has(t.pc)).map(t => t.note);
    return { sym: s, num, why: why.replace(/\{(\d+)\}/g, (_, x) => N(+x)), sh }; });
  if (/sus/.test(c.q)) { const s = sym.match(/^[A-G][#b]?/)[0] + (/7|9/.test(c.q) ? '7' : ''), two = /sus2/.test(c.q), B = Mu.tones(s); o.unshift({ sym: s, num: K.num, why: `Let it resolve: ${A[1].note} ${two ? 'rises' : 'drops'} to ${B[1].note}, the 3rd.`, sh: B.filter(t => P.has(t.pc)).map(t => t.note) }); }
  return o;
}
const shape1 = {}, ring = (sym, t, hand) => { if (sec === 'g') { const v = shape1[sym] ||= Mu.shapes(sym)[0]; if (v) Snd.strum(v.fr, t, 1.1, hand); } else { const c = Mu.parse(sym); Mu.voicing(c, 0).concat(36 + c.root).forEach(m => Snd.play(m, 'p', t, .4, 1.1, hand)); } };
const kname = K => Mu.rootName(K.k, K.m === 'm') + (K.m === 'm' ? 'm' : ''), khue = K => Art.HUE(FIFTHS.indexOf(Mu.mod(K.k + (K.m === 'm' ? 3 : 0)))), shue = s => { const c = Mu.parse(s); return Art.HUE(FIFTHS.indexOf(Mu.mod(c.root + (minorQ(c.q) ? 3 : 0)))); };
const kfull = K => Mu.rootName(K.k, K.m === 'm') + (K.m === 'm' ? ' minor' : ' major');
function back2(sym, H, K) { // after a borrowed chord: the moves that bring it back to the key it left
  if (K.k === H.k && K.m === H.m) return null; const c = Mu.parse(sym), d = Mu.mod(c.root - H.k), dom = c.iv.includes(4) && c.iv.map(Mu.mod).includes(10), W = H.m !== 'M' ? null : d === 10 ? [['I', 0, '', 'One step up to home.'], ['IV', 5, '', 'The rock walk: ♭VII, IV, I.']] : d === 5 ? [['I', 0, '', '{8} falls to {7}. A bittersweet way home.'], ['V', 7, '', 'Adds the usual pull before home.']] : d === 1 ? [['I', 0, '', 'Every note slides down into place.']] : d === 4 && dom ? [['vi', 9, 'm', '{8} rises a half step to {9}, just like V to I.'], ['IV', 5, '', 'The surprise version: the root climbs a half step.']] : null; if (!W) return null;
  const s = GO.M.tmp; GO.M.tmp = W; const r = moves(sym, { ...H, num: 'tmp' }); s ? GO.M.tmp = s : delete GO.M.tmp; return r;
}
function nextUp() {
  const last = path[path.length - 1], F = fits(last), K = (home2 && F.find(x => x.k === home2.k && x.m === home2.m)) || F[0]; if (!home2 || path.length === 1) home2 = { k: K.k, m: K.m }; const M = back2(last, home2, K) || moves(last, K), G = sec === 'g', out = !F.includes(K) || home2.k !== K.k || home2.m !== K.m;
  $('nxt').innerHTML = `<div class="sh"><h2>What Comes Next</h2></div><p class="mute note">${out ? `${esc(last)} is borrowed from outside ${kfull(home2)}.` : `${esc(last)} is ${K.num} in ${kfull(K)}.${F.length > 1 ? ' Pick another key to give it a different job.' : ''}`}</p>
   <div class="shelf keys" id="ks2">${F.map((x, i) => `<button data-i="${i}" class="${x === K && !out ? '' : 'dim'}" aria-pressed="${x === K && !out}" style="--h:${khue(x)}"><b>${kname(x)}</b><span>${x.num}</span></button>`).join('')}</div>
   ${path.length > 1 ? `<div class="pth"><div class="ps">${path.map((s, i) => `<button data-p="${i}" style="--h:${shue(s)}">${esc(s)}</button>`).join(ic('fwd', 16))}</div><button class="sec" id="pgo2">Play</button><button class="txt" id="pun">Undo</button></div>` : ''}
   <div class="shelf nx" id="nxs">${M.map((m, i) => `<div class="nc" style="--h:${shue(m.sym)}"><button class="nb" data-i="${i}" aria-label="Hear ${esc(last)} to ${esc(m.sym)}"><span class="nh"><b>${esc(m.sym)}</b><span>${m.num}</span></span>${G ? (Mu.shapes(m.sym)[0] ? diagram(Mu.shapes(m.sym)[0], m.sym).replace('<button class="dg"', '<span class="dgx"').replace('</button>', '</span>') : '') : '<span class="nk2"></span>'}<span class="nw2">${m.why}</span><span class="mute ns">${m.sh.length ? 'Shared: ' + m.sh.join(', ') : 'No shared notes'}</span></button><button class="np" data-i="${i}" aria-label="Add ${esc(m.sym)} to the progression">${ic('plus', 20)}</button></div>`).join('')}</div>`;
  if (!G) $('nxs').querySelectorAll('.nk2').forEach((el, i) => { const c = Mu.parse(M[i].sym), T = Mu.tones(M[i].sym), m = {}, l = { none: 1 }; Mu.voicing(c, 0).forEach(x => { const t = T.find(t => t.pc === x % 12); m[x] = t?.role || 'r1'; l[x] = t?.note || ''; }); kb(el, { lo: 55, hi: 79, h: 84, marks: m, labels: l }); });
  $('ks2').onclick = e => { const b = e.target.closest('button'); if (b) { const x = $('ks2').scrollLeft; const f = F[+b.dataset.i]; home2 = { k: f.k, m: f.m }; nextUp(); $('ks2').scrollLeft = x; } };
  $('nxs').onclick = e => { const b = e.target.closest('button'); if (!b) return; const m = M[+b.dataset.i]; ring(last, 0); ring(m.sym, .95); if (b.classList.contains('np')) { path.push(m.sym); nextUp(); } };
  if ($('pgo2')) { $('pgo2').onclick = () => path.forEach((s, i) => ring(s, i * .95)); $('pun').onclick = () => { path.pop(); nextUp(); }; document.querySelector('.ps').onclick = e => { const b = e.target.closest('button'); if (b) { path = path.slice(0, +b.dataset.p + 1); nextUp(); } }; }
}

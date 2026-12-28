// Turns playing into something written. A USB piano becomes sheet music; one guitar note at a time becomes a tab that can be fixed in the tab editor.
// Both are played to a click, so the beat is known and only the notes have to be worked out. Time is counted in ticks, 12 to a quarter note, like the tab maker.
const Notate = (() => {
  const Q = 12; let on = null, grid = ls.get('ngrid', '8'), clicks = ls.get('nclick', true);
  const down = (m, v, late) => { if (!on || on.kind !== 'p') return; const b = on.c.now(late); if (b < -.4) return; const n = { m, v, b, e: null }; on.N.push(n); on.open.set(m, n); say(); }, up = m => { const n = on?.open.get(m); if (n) { n.e = on.c.now(); on.open.delete(m); } };

  // ---- Timing: each beat is either straight or in triplets, whichever fits what was played
  function snapper(B, g) {
    const step = g === '16' ? 3 : 6, tri = new Set(); if (g === 'tri') { const by = {}; for (const b of B) { const q = Math.floor(b + .04); (by[q] ||= []).push(b - q); } const err = (x, s) => Math.abs(x * Q - Math.round(x * Q / s) * s); for (const q in by) if (by[q].length > 1 && by[q].reduce((a, x) => a + err(x, 4), 0) < by[q].reduce((a, x) => a + err(x, 6), 0) * .7) tri.add(+q); }
    return b => { const q = Math.floor(b + .04), s = tri.has(q) ? 4 : step; return Math.max(0, q * Q + Math.round((b - q) * Q / s) * s); };
  }
  // Which hand played what: one dividing line for the whole piece, wherever it leaves both hands an easy reach
  function split(T) { let best = [60, 1e9]; for (let s = 52; s <= 67; s++) { let c = Math.abs(s - 60) * .4; for (const L of T.values()) { const l = L.filter(n => n.m < s).map(n => n.m), r = L.filter(n => n.m >= s).map(n => n.m), w = a => a.length ? Math.max(...a) - Math.min(...a) : 0; c += Math.max(0, w(l) - 12) + Math.max(0, w(r) - 12); } if (c < best[1]) best = [s, c]; } return best[0]; }
  const KS = { '': ['c', 'db', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b'], m: ['cminor', 'c#minor', 'dminor', 'ebminor', 'eminor', 'fminor', 'f#minor', 'gminor', 'g#minor', 'aminor', 'bbminor', 'bminor'] }, FLATS = /^(db|eb|f|ab|bb|dminor|gminor|cminor|fminor|bbminor|ebminor)$/;
  function pianoTex(N, { bpm, bar, g = grid, title = 'My Piece' }) {
    const at = snapper(N.map(n => n.b), g), T = new Map(), L = bar * Q, step = g === '16' ? 3 : 6; for (const n of N) { const t = at(n.b), e = Math.max(t + step, n.e == null ? t + step : at(n.e)); T.has(t) || T.set(t, []); const same = T.get(t).find(x => x.m === n.m); if (same) same.e = Math.max(same.e, e); else T.get(t).push({ m: n.m, t, e }); }
    const w = Array(12).fill(0); for (const l of T.values()) for (const n of l) w[n.m % 12] += Math.sqrt(n.e - n.t); const ends = [...T].sort((a, b) => a[0] - b[0]), sum = w.reduce((a, b) => a + b), low = l => l.reduce((a, n) => Math.min(a, n.m), 200) % 12; w[low(ends[ends.length - 1][1])] += sum * .05; w[low(ends[0][1])] += sum * .03; const k = Mu.bestKey(w), ks = KS[k.mode][k.root], fl = FLATS.test(ks), s = split(T), bars = Math.max(1, Math.ceil(Math.max(...[...T.keys()].map(t => t + 1)) / L)), end = bars * L, nm = m => Mu.name(m, fl).toLowerCase() + (Math.floor(m / 12) - 1);
    const staff = ok => {
      const S = [...T].map(([t, l]) => [t, l.filter(n => ok(n.m)).sort((a, b) => a.m - b.m)]).filter(x => x[1].length).sort((a, b) => a[0] - b[0]), segs = []; let pos = 0;
      S.forEach(([t, l], i) => { if (t > pos) segs.push([pos, t - pos, null]); const nx = S[i + 1]?.[0] ?? end, e = Math.max(...l.map(n => n.e)), len = nx - t; let d = e >= t + len * .6 ? len : Math.min(len, Math.max(step, e - t)); if (len - d < step) d = len; segs.push([t, d, l]); pos = t + d; }); if (pos < end) segs.push([pos, end - pos, null]);
      const B = Array.from({ length: bars }, () => []); for (const [t0, d0, l] of segs) { let t = t0, left = d0, tie = false; while (left > 0) { const b = Math.floor(t / L), d = Math.min(left, (b + 1) * L - t); for (const [du, dot, tu] of Tab.pieces(t % L, d, Q)) { const fx = [dot && 'd', tu && 'tu 3'].filter(Boolean).join(' '), x = l ? l.map(n => nm(n.m) + (tie ? '{t}' : '')) : ['r']; B[b].push((x.length > 1 ? `(${x.join(' ')})` : x[0]) + '.' + du + (fx ? `{${fx}}` : '')); tie = !!l; } t += d; left -= d; } }
      return B.map(b => b.join(' ')).join(' |\n');
    };
    return { bars, key: ks, split: s, tex: `\\title "${title.replace(/["\\]/g, "'")}" \\tempo ${bpm} .\n\\track "Piano" \\staff{score} \\tuning piano \\instrument acousticgrandpiano \\clef G2 \\ts ${bar} 4 \\ks ${ks[0].toUpperCase() + ks.slice(1)}\n${staff(m => m >= s)}\n\n\\staff{score} \\tuning piano \\clef F4 \\ks ${ks[0].toUpperCase() + ks.slice(1)}\n${staff(m => m < s)}` };
  }

  // ---- Guitar: where each note starts, then its pitch, then the easiest place on the neck to play it
  async function listen(x, sr) { // -> [{ t: seconds, m: midi }]
    const f = Math.max(1, Math.round(sr / 16000)), n = Math.floor(x.length / f), y = new Float32Array(n), R = sr / f; for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < f; j++) s += x[i * f + j]; y[i] = s / f; }
    const hop = Math.round(R / 100), W = 1024, F = Math.max(0, Math.floor((n - W) / hop)), rms = new Float32Array(F), mid = new Float32Array(F); let peak = 0;
    for (let i = 0; i < F; i++) { let s = 0; for (let j = 0; j < hop * 2; j++) { const v = y[i * hop + j]; s += v * v; } rms[i] = Math.sqrt(s / hop / 2); peak = Math.max(peak, rms[i]); } if (peak < .003) return [];
    for (let i = 0, t0 = performance.now(); i < F; i++) { if (rms[i] > peak * .03) { const hz = Snd.yin(y.subarray(i * hop, i * hop + W), R); mid[i] = hz ? 69 + 12 * Math.log2(hz / 440) : 0; } if (performance.now() - t0 > 40) { await new Promise(r => setTimeout(r)); t0 = performance.now(); } }
    const med = L => { const s = L.filter(v => v > 35 && v < 91).sort((a, b) => a - b); return s.length > 2 ? s[s.length >> 1] : 0; }, O = []; let last = -99;
    for (let i = 2; i < F; i++) { const was = Math.min(rms[i - 2], rms[Math.max(0, i - 3)]); if (i - last > 7 && rms[i] > peak * .06 && rms[i] > was * 1.4 + peak * .02) { O.push(i); last = i; } }
    const out = []; O.forEach((a, k) => { const z = Math.min(O[k + 1] ?? F, F); let m = med([...mid.subarray(a + 3, Math.min(z, a + 14))]); if (!m) return; m = Math.round(m); out.push({ t: (a + .6) / 100, m }); // a hammer-on or slide changes the pitch with no new pick
      let run = 0, c = m; for (let i = a + 8; i < z; i++) { const v = mid[i], r = Math.round(v); if (v && rms[i] > peak * .05 && r !== c && Math.abs(v - r) < .3 && Math.abs(r - c) % 12 && r === Math.round(mid[i - 1])) { if (++run >= 6) { out.push({ t: (i - run) / 100, m: r, h: true }); c = r; run = 0; } } else run = 0; } });
    return out;
  }
  function frets(M, tune) { // least hand movement over the whole line; an open string costs the hand nothing
    let prev = null; const steps = []; for (const m of M) { const O = []; tune.forEach((o, i) => { const f = m - o; if (f >= 0 && f <= 20) O.push({ k: 6 - i, f }); }); if (!O.length) { steps.push(null); continue; }
      for (const p of O) { const own = p.f * .06 + (p.f > 12 ? 1 : 0); if (!prev) { p.c = own; p.at = p.f || null; continue; } let b = 1e9; for (const q of prev) { const far = p.f && q.at ? Math.max(0, Math.abs(p.f - q.at) - 2) + Math.abs(p.f - q.at) * .15 : 0, c = q.c + own + far + Math.abs(p.k - q.k) * .12; if (c < b) { b = c; p.from = q; } } p.c = b; p.at = p.f || p.from.at; } steps.push(O); prev = O; }
    const out = Array(M.length).fill(null); let p = null; for (let i = M.length - 1; i >= 0; i--) { if (!steps[i]) continue; p = p ? p.from : steps[i].reduce((a, b) => b.c < a.c ? b : a); out[i] = p; } return out;
  }
  function guitarTab(N, { bpm, bar, g = grid, tun = 0 }) { // N in beats
    const d = { ...Tab.blank(), bpm, ts: [bar, 4], tun }, L = bar * Q, at = snapper(N.map(n => n.b), g), P = frets(N.map(n => n.m), Tab.TUNES[tun][1]); d.bars = []; N.forEach((n, i) => { if (!P[i]) return; const t = at(n.b), b = Math.floor(t / L); while (d.bars.length <= b) d.bars.push({ n: {} }); d.bars[b].n[t % L] = { f: { [P[i].k]: { f: P[i].f } } }; }); if (!d.bars.length) d.bars.push({ n: {} }); return d;
  }

  // ---- The page
  const say = () => { const e = $('nts'); if (!e || !on) return; const n = Math.floor(on.c.now()); e.textContent = n < 0 ? `Starting in ${-n}` : on.kind === 'p' ? `Bar ${Math.floor(n / on.bar) + 1}. ${on.N.length} ${on.N.length === 1 ? 'note' : 'notes'}` : `Bar ${Math.floor(n / on.bar) + 1}. Recording`; };
  const html = () => { const P = sec === 'p'; return `<section class="nta"><p class="mute" style="max-width:62ch">${P ? 'Play your USB piano to the click and it writes the notes down, both hands.' : 'Play one note at a time to the click. It writes a tab you can fix in the tab editor. Chords aren’t read yet.'}</p><div class="list pl2" style="margin-top:14px"><div class="r"><span class="grow">Tempo</span><span class="st2"><button id="nt1" aria-label="Slower">−</button><b id="nt2">${bpm}</b><button id="nt3" aria-label="Faster">+</button></span></div><div class="r"><span class="grow">Beats per Bar</span><span class="st2"><button id="nt4" aria-label="Fewer">−</button><b id="nt5">${beats}</b><button id="nt6" aria-label="More">+</button></span></div>${tog('nt7', 'Click While Playing', clicks, P ? '' : 'Turn it off if a microphone can hear it').replace('class="li', 'class="r')}</div><div class="row"><span>Shortest Note</span>${seg('nt8', [['8', '1/8'], ['16', '1/16'], ['tri', 'Triplets']], grid, 'flat')}</div>${P ? '' : '<div id="nti"></div>'}<div class="row" style="margin-top:16px"><button class="cta" id="ntg">Start</button><b id="nts" role="status"></b></div></section>`; };
  // Opened from Add, next to Write a Tab
  function show(put = '') {
    const D = $('dlg'); fold = put; D.oninput = D.onclick = null; D.innerHTML = `<div class="row" style="margin-bottom:12px"><h2 class="grow">${sec === 'p' ? 'Play In Sheet Music' : 'Play In a Tab'}</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div>${html()}`;
    D.onclose = () => { if (D.open) return; D.onclose = null; stop(true); Rec.close('tab'); if ($('ntg')) D.innerHTML = ''; }; if (!D.open) D.showModal(); $('ex').onclick = () => D.close(); wire();
  }
  let fold = '';
  function wire() {
    if (!$('ntg')) return; $('nt1').onclick = () => { setBpm(bpm - 2); $('nt2').textContent = bpm; }; $('nt3').onclick = () => { setBpm(bpm + 2); $('nt2').textContent = bpm; }; const bt = d => { setBeats(Math.max(2, Math.min(7, beats + d))); $('nt5').textContent = beats; }; $('nt4').onclick = () => bt(-1); $('nt6').onclick = () => bt(1); onTog('nt7', v => { clicks = v; ls.set('nclick', v); }); onSeg('nt8', v => { grid = v; ls.set('ngrid', v); }); $('ntg').onclick = () => on ? stop() : start(sec);
    if ($('nti')) inputs(); if (on) $('ntg').textContent = 'Stop and Write It';
  }
  async function inputs() { if ($('nti') && Rec.live) Rec.picker($('nti')); }
  async function start(kind) {
    if (on) return; if (kind === 'p' && !Gear.keys) { await Gear.connect(); if (!Gear.keys) return toast('No USB piano found. Plug it in and try again.'); if (on || !$('ntg')) return; } if (kind === 'g') { try { await Rec.open('tab'); } catch (e) { return toast(Rec.why(e)); } if (!$('ntg')) return Rec.close('tab'); inputs(); Rec.tape(true); }
    if (mt) metro(false); Loops.all(false); on = { kind, N: [], open: new Map(), bpm, bar: beats, c: null }; on.c = Count.start({ bpm, bar: beats, click: clicks, beat: () => { say(); if (!$('nts')) stop(true); } }); awake(); if ($('ntg')) $('ntg').textContent = 'Stop and Write It'; say();
  }
  async function stop(drop) {
    const o = on; if (!o) return; o.open.forEach((n, m) => up(m)); on = null; o.c.stop(); let T = null; if (o.kind === 'g') { await new Promise(r => setTimeout(r, 200)); T = Rec.tape(false); const lagIn = Rec.lag, rt = Rec.rate; Rec.close('tab'); if (!drop && T?.length) { if ($('nts')) $('nts').textContent = 'Working out the notes'; const x = join(T), N = await listen(x, rt), z = T.f / rt - lagIn - (Snd.ac.outputLatency || Snd.ac.baseLatency || 0) - o.c.t0; o.N = N.map(n => ({ ...n, b: (n.t + z) / o.c.d })).filter(n => n.b > -.4); } }
    if ($('ntg')) { $('ntg').textContent = 'Start'; $('nts').textContent = ''; } if (drop) return; if (!o.N.length) return toast(o.kind === 'p' ? 'No notes were played' : 'No clear notes were heard. Check the input and its level.');
    const when = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), id = uid(), base = { id, kind: 'score', sec: o.kind, added: Date.now(), artist: '', tempo: o.bpm };
    if (o.kind === 'p') { const r = pianoTex(o.N, { bpm: o.bpm, bar: o.bar }); Store.save({ ...base, title: 'Played ' + when, tex: r.tex }); } else { const d = guitarTab(o.N, { bpm: o.bpm, bar: o.bar }); Store.save({ ...base, title: 'Played ' + when, tab: d, tex: Tab.tex(d) }); }
    if (fold) Store.addTo(fold, [id]); if ($('ntg')) $('dlg').close(); openSong(id); toast(o.kind === 'p' ? 'Written down. Rename it with the ⋯ menu.' : 'Written down. The tab button at the top lets you fix notes.', 'Delete', () => remove([Store.get(id)]));
  }
  const join = T => { const n = T.reduce((a, b) => a + b.length, 0), o = new Float32Array(n); let p = 0; for (const b of T) for (const v of b) o[p++] = v / 32768; return o; };
  return { down, up, show, start, stop, pianoTex, guitarTab, listen, frets, join, get on() { return on; } };
})();

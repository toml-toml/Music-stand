// Loops: play something on the pads and it repeats. Eight of them, kept as notes on one shared grid of beats, so they stay
// locked to each other and to the drums, and follow the tempo. On a Launchpad Pro the left side is the loops and the bottom row runs them.
const Loops = (() => {
  const AHEAD = .13, HOLD = 650, LEN = [0, 1, 2, 4]; let S = Array(8).fill(null), key = null, bars = ls.get('loopbars', 0), snap = ls.get('loopsnap', 0), pull = ls.get('looppull', 100), arm = -1, R = null, tail = null, O = 0, spb = .5, P = 0, timer = 0, past = [], were = [], sbpm = 0, lastPaint = 0, grip = null, ticker = 0, beatWas = -1;
  const ac = () => Snd.audio(), lag = () => ac().outputLatency || ac().baseLatency || 0, anyOn = () => S.some(l => l?.on), full = () => S.some(Boolean), pos = t => (t - O) / spb, bb = () => Drums.going ? 4 : beats, clone = x => JSON.parse(JSON.stringify(x));
  const rid = () => 'gear-loops' + (Store.user ? '-' + Store.user : ''); let seen, wait = null;
  const save = () => { clearTimeout(save.t); wait = { id: key, kind: 'gear', bpm: sbpm, loops: S.map(l => l && { ev: l.ev, len: l.len, off: l.off }) }; save.t = setTimeout(flush, 400); };
  function flush() { clearTimeout(save.t); if (!wait) return; const w = wait; wait = null; Store.save(w); if (w.id === key) seen = Store.own.get(key)?.updated; }
  function load() { // again when the library has just opened, someone else is playing, or another device sent newer loops
    const id = rid(), r = Store.own.get(id); if (key === id && (seen === r?.updated || wait || anyOn() || R || tail || arm >= 0)) return; if (key !== id) { flush(); if (key != null) quiet(); }
    key = id; seen = r?.updated; S = Array.from({ length: 8 }, (_, i) => { const l = r?.loops?.[i]; return l ? { ...clone(l), on: false } : null; }); sbpm = r?.bpm || 0; past = []; were = [];
  }
  const mark = () => { past.push(S.map(l => l && { ...l, ev: l.ev.slice() })); if (past.length > 30) past.shift(); };
  function quiet() { S.forEach(l => { if (l) l.on = false; }); arm = -1; R = tail = null; stopTimer(); }
  const stopTimer = () => { clearInterval(timer); timer = 0; }, run = () => { timer ||= setInterval(turn, 25); pulse(); };
  // The beat you hear right now, counted from 0, or -1 when nothing is keeping time
  const beatPos = () => { if (!Snd.ac || !(mt || anyOn() || R && !R.free)) return -1; const t = Snd.ac.currentTime - lag(), g = mt ? beatAt() : null; return wrap((g != null && g !== false ? (t - g) * bpm / 60 : pos(t)) + 1e-6, bb()); }, beatNo = () => Math.floor(beatPos());
  const flash = () => { const p = beatPos(); return p < 0 ? performance.now() % 500 < 250 : p % 1 < .4; }; // red lights blink on the beat, or steadily when there is none yet
  function pulse() { ticker ||= setInterval(() => { const p = beatPos(), b = p < 0 ? -1 : Math.floor(p) * 2 + (p % 1 < .4 ? 0 : 1); if (b !== beatWas) { beatWas = b; paint(); } if (b < 0) { clearInterval(ticker); ticker = 0; } }, 15); }

  function fire([, k, a, v, s], at) { // one saved note, at an exact time
    const t = Math.max(0, at - ac().currentTime); if (k === 'd') Drums.hit(a, v, at); else if (k === 'n') Snd.play(a, s, t, v); else ringAs(a, s, t);
  }
  const ringAs = (sym, s, t) => { if (s === 'g') { const v = Mu.shapes(sym)[0]; if (v) Snd.strum(v.fr, t, 1.1); } else { const c = Mu.parse(sym); Mu.voicing(c, 0).concat(36 + c.root).forEach(m => Snd.play(m, 'p', t, .4, 1.1)); } };
  function sync() { // keep the grid on the tempo, and on the drums or click when they are running
    const now = ac().currentTime, d = 60 / bpm; if (d !== spb) { const p = pos(now), q = P - p; spb = d; O = now - p * d; P = p + q; if (anyOn()) { sbpm = bpm; save(); } }
    const g = mt && beatAt(); if (g != null && g !== false) { const w = bb() * spb, x = (g - O) / w, e = (x - Math.round(x)) * w; if (Math.abs(e) > .0005) { O += e; P -= e / spb; } }
  }
  const beatAt = () => Drums.going ? Drums.origin : nt - (bi % (beats * sub)) * 60 / bpm / sub; // a time when a bar starts
  if (snap === 1) snap = 4;
  // People play the next "1" as they close a loop. That hit is the first note again, not a new one, so it isn't kept twice, and the loop doesn't answer it straight away either.
  const NEAR = .2, same = (a, b) => a[1] === b[1] && a[2] === b[2], once = (ev, len) => ev.filter(e => !(e[0] > len - NEAR && ev.some(b => b !== e && b[0] < len / 2 && same(e, b) && Math.abs(e[0] - len - b[0]) < NEAR)));
  const hush = (l, ev, from) => { l.hush = ev.filter(e => e[0] > l.len - NEAR).map(e => [from + e[0], e[1], e[2]]); };
  const hushed = (l, e, x) => { const i = l.hush ? l.hush.findIndex(h => same(h, e) && Math.abs(h[0] - x) < NEAR) : -1; if (i >= 0) l.hush.splice(i, 1); return i >= 0; };
  // What a loop plays. Snap is how many steps a beat has, and strength is how far each note moves toward one. What was really played is kept, so it can be turned off again.
  function heard(l) {
    if (!snap) return l.ev; const how = [l.ev.length, snap, pull].join(); if (l.q?.ev === l.ev && l.q.how === how) return l.q.L; const M = new Map(); // two of the same that land together play once
    for (const [b, ...x] of l.ev) { const to = Math.round(b * snap) / snap, at = wrap(pull === 100 ? to : b + (to - b) * pull / 100, l.len), id = [at, x[0], x[1], x[3]].join(), o = M.get(id); if (!o || o[3] < x[2]) M.set(id, [at, ...x]); }
    l.q = { ev: l.ev, how, L: [...M.values()] }; return l.q.L;
  }
  function turn() {
    if (!Snd.ac) return; if ((!$('gbox') || $('home').hidden) && !Gear.LP.kind && (anyOn() || R || arm >= 0)) { all(false); arm = -1; R = null; toast('Loops stopped'); return stopTimer(); } sync(); const now = ac().currentTime, to = pos(now + AHEAD);
    if (R && R.fix && !R.free && to >= R.start + R.fix) finish(R.start + R.fix); if (tail && pos(now - lag()) > tail.end + .2) tail = null;
    if (P < pos(now) - 2) P = pos(now); if (to > P) { for (const l of S) if (l?.on) for (const e of heard(l)) { let x = l.off + e[0]; x += Math.ceil((P - x) / l.len - 1e-9) * l.len; for (; x < to - 1e-9; x += l.len) if (x >= P - 1e-9 && !hushed(l, e, x)) { fire(e, O + x * spb); l.lit = performance.now() + Math.max(0, O + x * spb - now) * 1000; } } P = to; }
    if (performance.now() - lastPaint > 90) { lastPaint = performance.now(); paint(); } if (!anyOn() && !R && arm < 0 && !tail) { stopTimer(); paint(); }
  }

  // ---- Recording. It waits for the first note, so there is no rush after pressing the button.
  function note(k, a, v, late = 0) {
    if (arm < 0 && !R && !tail) return; const t = ac().currentTime - lag() - late;
    if (arm >= 0) { const i = arm, free = !mt && !anyOn() && !S.some((l, j) => l && j !== i) && !bars; arm = -1; run(); if (free) R = { i, free, t0: t, ev: [] }; else { spb = 60 / bpm; if (!mt && !anyOn()) { O = t; P = 0; } else { sync(); if (!anyOn()) P = pos(ac().currentTime); } const p = pos(t), w = bb(); let start = Math.floor(p / w + 1e-6) * w; if (p - start > w - .5) start += w; R = { i, start, ev: [], fix: bars * w }; } } // a note just before the bar belongs to the next one
    const s = sec; if (R) { if (R.ev.length < 3000) R.ev.push([R.free ? t - R.t0 : pos(t) - R.start, k, a, v, s]); } else if (tail && pos(t) < tail.end - .06) { const e = [pos(t) - tail.l.off, k, a, v, s]; if (once([...tail.l.ev, e], tail.l.len).includes(e)) { e[0] = wrap(e[0], tail.l.len); tail.l.ev.push(e); save(); } }
    say(); paint();
  }
  const wrap = (x, n) => ((x % n) + n) % n;
  function finish(end) { // end: the exact beat, when the length was chosen beforehand
    const r = R, now = ac().currentTime; R = null; if (!r || !r.ev.length) return; mark(); let l;
    if (r.free) { const T = Math.max(.3, now - lag() - r.t0); let n = bb(); while (60 * n / T < 70) n *= 2; while (60 * n / T >= 140 && n % 2 === 0) n /= 2; if (60 * n / T > 260) n = 1; setBpm(60 * n / T); spb = 60 / bpm; O = now - n * spb; P = n; const ev = r.ev.map(([t, ...x]) => [t / T * n, ...x]); l = { ev: once(ev, n).map(([b, ...x]) => [wrap(Math.min(b, n * .9999), n), ...x]), len: n, off: 0, on: true }; hush(l, ev, 0); } // the first loop sets the tempo
    else { const w = bb(); let len = r.fix; if (!len) { const b = (pos(now - lag()) - r.start) / w, f = Math.floor(b + 1e-6); len = Math.max(1, b - f < .3 ? f : f + 1) * w; } l = { ev: once(r.ev, len).map(([t, ...x]) => [wrap(t, len), ...x]), len, off: r.start, on: true }; hush(l, r.ev, r.start); const e = r.start + len; const at = pos(now); if (!anyOn() && P < at) P = Math.max(at, P); if (end != null) tail = { l, end: e }; else if (P > e && (at - e) * spb < .18) for (const v of heard(l)) for (let x = l.off + v[0] + len; x < P; x += len) if (x >= e && !hushed(l, v, x)) fire(v, Math.max(now, O + x * spb)); }
    S[r.i] = l; sbpm = bpm; were = []; save(); run(); say(); paint();
  }

  // ---- Buttons. One per loop: press, play, press again to loop it. After that it stops and starts. Hold to clear.
  // Or hold an empty one while playing, and it loops on letting go. A quick press that overlaps the first note is still just a press.
  let holds = {};
  function press(i, down) {
    if (!down) { clearTimeout(holds[i]); delete holds[i]; const h = grip; if (h?.i === i) { grip = null; if (R?.i === i && performance.now() - h.t > 400) finish(); say(); paint(); } return; } load(); ac(); Drums.load(); clearTimeout(holds[i]); if (S[i] || R?.i === i) holds[i] = setTimeout(() => { delete holds[i]; clear(i); }, HOLD);
    if (R) { const j = R.i; finish(); if (j === i) { say(); return paint(); } } if (arm === i) { arm = -1; say(); return paint(); } const l = S[i];
    if (!l) { arm = i; grip = { i, t: performance.now() }; run(); } else if (l.on) l.on = false; else on([l]); were = []; say(); paint();
  }
  function on(L) { const now = ac().currentTime; if (!anyOn()) { if (!mt) { if (sbpm && sbpm !== bpm) setBpm(sbpm); spb = 60 / bpm; O = now + .05 - L[0].off * spb; } else sync(); P = !mt ? L[0].off : pos(now); } L.forEach(l => { l.on = true; l.hush = null; }); run(); }
  function clear(i) { if (arm === i) arm = -1; if (R?.i === i) R = null; if (S[i]) { mark(); S[i] = null; save(); toast(`Loop ${i + 1} cleared`, 'Undo', undo); } say(); paint(); }
  function all(go) { load(); if (R) finish(); if (go === undefined) go = !anyOn(); if (!go) { were = S.filter(l => l?.on); S.forEach(l => { if (l) l.on = false; }); } else { const L = were.filter(l => S.includes(l)); on(L.length ? L : S.filter(Boolean)); } say(); paint(); }
  function undo() { load(); if (R || arm >= 0) { R = null; arm = -1; } else { const p = past.pop(); if (!p) return; const was = S; S = p; if (!anyOn()) P = 0; else { if (!was.some(l => l?.on)) S.forEach(l => { if (l) l.on = false; }); run(); } save(); } say(); paint(); }
  function wipe() { if (!full()) return; mark(); quiet(); S = Array(8).fill(null); save(); toast('All loops cleared', 'Undo', undo); say(); paint(); }
  function length(b) { bars = b; ls.set('loopbars', b); show(); paint(); }
  function low(c, down) { if (c === 2) { clearTimeout(holds.w); if (down && full()) { holds.w = setTimeout(wipe, HOLD); } return; } if (!down) return; if (c === 0) { if (full()) all(); } else if (c === 1) undo(); else if (c === 3) click(); else if (c > 3) length(LEN[c - 4]); }
  // A loop's drum hits, snapped to the beat maker's steps
  const drummed = l => !!l?.ev.some(e => e[1] === 'd');
  function toBeat(anchor) {
    let mix = false; pop(anchor, `${seg('lbm', [['new', 'New Beat'], ['mix', 'On Top of Current']], 'new', 'flat')}<div style="margin-top:10px">${S.map((l, i) => drummed(l) ? `<button class="li" data-l="${i}">Loop ${i + 1}</button>` : '').join('')}</div><p class="mute sm" style="padding:6px 0 0">Current: ${esc(Drums.beats[Drums.n].name)}. Presets stay as they are; you get your own copy. Only drum hits go in, up to two bars.</p>`, p => {
      onSeg('lbm', v => { mix = v === 'mix'; }); p.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; const i = +b.dataset.l, l = S[i]; unpop(); if (!l) return; const n = Drums.take(l.ev, l.len, mix); toast(`Loop ${i + 1} is in ${n}${l.len > 8 ? '. Only its first two bars fit' : ''}`, 'Undo', Drums.undo); }; });
  }
  function click() { if (!R?.free) metro(!mt); paint(); } // a first loop with no click sets the tempo itself, so leave it alone until it is done
  // The next bar line, for drums or a click that start while loops are playing
  const align = (t, w = 4) => { if (!anyOn()) return t; sync(); return O + Math.ceil(pos(t) / w - .02) * w * spb; };

  // ---- Lights and the screen
  const state = i => R?.i === i ? 'rec' : arm === i ? 'arm' : !S[i] ? '' : S[i].on ? 'on' : 'off';
  const side = i => (load(), { rec: beatPos() < 0 || flash() ? '#ff2020' : '#5a0a0a', arm: flash() ? '#ff2020' : '#300606', on: performance.now() - (S[i]?.lit || 0) < 110 && performance.now() >= (S[i]?.lit || 0) ? '#d8ffd8' : '#12c04a', off: '#0c3d1c', '': '#24202c' })[state(i)];
  const bottom = c => c === 0 ? !full() ? '#1b1a20' : anyOn() ? '#12c04a' : '#0c3d1c' : c === 1 ? past.length || R ? '#4a4456' : '#1b1a20' : c === 2 ? full() ? '#5a1c1c' : '#1b1a20' : c === 3 ? mt ? '#ffffff' : '#4a4456' : count(c - 4);
  const count = k => { const b = beatNo(), me = bars === LEN[k]; return b < 0 ? me ? '#ffffff' : '#3a3546' : b % 4 === k ? b ? '#3d8bff' : '#ffae00' : me ? '#8a8496' : '#24202c'; }; // the length buttons count the beats while time is running
  const line = () => R ? R.fix ? `Recording loop ${R.i + 1}. It starts looping after ${R.fix / bb()} ${R.fix / bb() === 1 ? 'bar' : 'bars'}.` : `Recording loop ${R.i + 1}. ${grip?.i === R.i ? 'Let go' : 'Press it again'} to loop it.` : arm >= 0 ? `Loop ${arm + 1} is ready. Play something.` : full() ? 'Press a loop to start or stop it. Hold it to clear it.' : 'Press a loop, play something, then press it again to loop it. Or hold it while you play, then let go.';
  const say = () => { if ($('lpx')) $('lpx').textContent = line(); };
  const html = () => { load(); return `<section class="lps"><div class="row"><h2 class="grow">Loops</h2><button class="sec" id="lpa"></button><button class="txt" id="lpz">Clear All</button><button class="ib" id="lpu" aria-label="Undo loop">${ic('undo', 22)}</button></div><div class="lpb" id="lpb">${S.map((_, i) => `<button data-i="${i}"><i></i><b>${i + 1}</b></button>`).join('')}</div><p class="mute" id="lpx" role="status">${line()}</p><div class="row lpl"><span class="grow">Beat</span><span class="lpt" id="lpt" aria-hidden="true"></span><button class="sec" id="lpk">Click</button></div><div class="row lpl"><span class="grow">Length</span>${seg('lpn', [['0', 'Auto'], ['1', '1 Bar'], ['2', '2'], ['4', '4']], String(bars), 'flat')}</div><div class="row lpl"><span class="grow">Snap</span>${seg('lsn', [['0', 'Off'], ['2', '1/8'], ['4', '1/16'], ['3', 'Triplets']], String(snap), 'flat')}</div><div class="row lpl" id="lsr" ${snap ? '' : 'hidden'}><span class="grow">Strength</span>${seg('lsp', [['25', '25%'], ['50', '50%'], ['75', '75%'], ['100', '100%']], String(pull), 'flat')}</div><div class="row lpl"><span class="grow">Beat Maker</span><button class="sec" id="lpe">Add to Beat</button></div></section>`; };
  function wire() {
    const B = $('lpb'); if (!B) return; const dn = new Map(); B.onpointerdown = e => { const b = e.target.closest('[data-i]'); if (!b) return; e.preventDefault(); b.focus({ preventScroll: true }); dn.set(e.pointerId, +b.dataset.i); press(+b.dataset.i, true); }; B.onpointerup = B.onpointercancel = B.onpointerleave = e => { if (dn.has(e.pointerId)) { press(dn.get(e.pointerId), false); dn.delete(e.pointerId); } }; B.oncontextmenu = e => e.preventDefault();
    B.onkeydown = e => { const b = e.target.closest('[data-i]'); if (!b || e.repeat) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); press(+b.dataset.i, true); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); clear(+b.dataset.i); } }; B.onkeyup = e => { const b = e.target.closest('[data-i]'); if (b) press(+b.dataset.i, false); };
    $('lpa').onclick = () => full() && all(); $('lpu').onclick = undo; $('lpk').onclick = click; $('lpz').onclick = wipe; $('lpe').onclick = e => toBeat(e.currentTarget); onSeg('lpn', v => length(+v)); onSeg('lsn', v => { snap = +v; ls.set('loopsnap', snap); show(); }); onSeg('lsp', v => { pull = +v; ls.set('looppull', pull); }); dress();
  }
  function show() { nextFrame(dress); if ($('lsr')) $('lsr').hidden = !snap; for (const [id, v] of [['lpn', bars], ['lts', beats], ['lsn', snap], ['lsp', pull]]) { $(id)?.querySelectorAll('[data-v]').forEach(b => { const o = +b.dataset.v === v; b.classList.toggle('on', o); if (b.hasAttribute('aria-selected')) b.setAttribute('aria-selected', o); if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', o); }); glide($(id)); } }
  function dress() { const B = $('lpb'); if (!B) return; const p = anyOn() && Snd.ac ? pos(Snd.ac.currentTime - lag()) : 0; [...B.children].forEach((b, i) => { const s = state(i); if (b.dataset.s !== s) { b.dataset.s = s; b.setAttribute('aria-label', `Loop ${i + 1}, ${{ rec: 'recording', arm: 'ready to record', on: 'playing', off: 'stopped', '': 'empty' }[s]}`); } b.classList.toggle('fl', s === 'rec' ? beatPos() < 0 || flash() : s === 'arm' && flash()); b.style.setProperty('--p', s === 'on' ? wrap(p - S[i].off, S[i].len) / S[i].len : 0); }); $('lpa').textContent = anyOn() ? 'Stop All' : 'Play All'; $('lpa').disabled = $('lpz').disabled = !full(); $('lpe').disabled = !S.some(drummed); $('lpu').disabled = !past.length && !R; const T = $('lpt'), k = beatNo(), n = bb(); if (T.children.length !== n) T.innerHTML = '<i></i>'.repeat(n); [...T.children].forEach((x, i) => x.classList.toggle('on', i === k)); $('lpk').classList.toggle('on', !!mt); $('lpk').setAttribute('aria-pressed', !!mt); }
  const paint = () => { nextFrame(dress); Gear.LP.paint(); };
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  return { pulse, show, heard, note, press, low, all, undo, clear, wipe, length, align, side, bottom, html, wire, load, finish, get list() { return S; }, get rec() { return R; }, get on() { return anyOn(); }, get grid() { return [O, spb, P]; } };
})();

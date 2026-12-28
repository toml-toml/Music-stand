// Loops: play something on the pads and it repeats. Eight of them, kept as notes on one shared grid of beats, so they stay
// locked to each other and to the drums, and follow the tempo. On a Launchpad Pro the left side is the loops and the bottom row runs them.
const Loops = (() => {
  const AHEAD = .13, HOLD = 650, LEN = [0, 1, 2, 4]; let S = Array(8).fill(null), key = null, bars = ls.get('loopbars', 0), snap = ls.get('loopsnap', 0), pull = ls.get('looppull', 100), arm = -1, R = null, tail = null, O = 0, spb = .5, P = 0, timer = 0, past = [], were = [], sbpm = 0, lastPaint = 0, grip = null, ticker = 0, beatWas = -1, over = null, pick = false, src = 'pads', swept = false; const G = [], open = new Map();
  const ac = () => Snd.audio(), lag = () => ac().outputLatency || ac().baseLatency || 0, anyOn = () => S.some(l => l?.on), full = () => S.some(Boolean), pos = t => (t - O) / spb, bb = () => Drums.going ? Drums.bar : beats, clone = x => JSON.parse(JSON.stringify(x));
  const rid = () => 'gear-loops' + (Store.user ? '-' + Store.user : ''); let seen, wait = null;
  const save = () => { clearTimeout(save.t); wait = { id: key, kind: 'gear', bpm: sbpm, loops: S.map(l => l && { ev: l.ev, len: l.len, off: l.off, ...(l.vol != null && l.vol !== 1 ? { vol: l.vol } : {}), ...(l.clip ? { clip: l.clip } : {}) }) }; save.t = setTimeout(flush, 400); };
  function flush() { clearTimeout(save.t); if (!wait) return; const w = wait; wait = null; Store.save(w); if (w.id === key) seen = Store.own.get(key)?.updated; }
  function load() { // again when the library has just opened, someone else is playing, or another device sent newer loops
    const id = rid(), r = Store.own.get(id); if (key === id && (seen === r?.updated || wait || anyOn() || R || tail || arm >= 0)) return; if (key !== id) { flush(); if (key != null) quiet(); }
    key = id; seen = r?.updated; S = Array.from({ length: 8 }, (_, i) => { const l = r?.loops?.[i]; return l ? { ...clone(l), on: false } : null; }); sbpm = r?.bpm || 0; past = []; were = []; S.forEach(fetchClip);
    if (!swept && Store.own.size) { swept = true; const used = new Set([...Store.own.values()].flatMap(x => (x.loops || []).map(l => l?.clip?.id))); Store.blobIds('clip-').then(L => L.filter(x => !used.has(x)).forEach(Store.dropBlob)).catch(() => {}); } // recordings no loop uses any more
  }
  const mark = () => { past.push(S.map(l => l && { ...l, ev: l.ev.slice() })); if (past.length > 30) past.shift(); };
  function quiet() { S.forEach(off); arm = -1; R = tail = null; over = null; pick = false; open.clear(); stopTimer(); }
  const stopTimer = () => { clearInterval(timer); timer = 0; }, run = () => { timer ||= setInterval(turn, 25); pulse(); };
  // The beat you hear right now, counted from 0, or -1 when nothing is keeping time
  const beatPos = () => { if (!Snd.ac || !(mt || anyOn() || R && !R.free)) return -1; const t = Snd.ac.currentTime - lag(), g = mt ? beatAt() : null; return wrap((g != null && g !== false ? (t - g) * bpm / 60 : pos(t)) + 1e-6, bb()); }, beatNo = () => Math.floor(beatPos());
  const flash = () => { const p = beatPos(); return p < 0 ? performance.now() % 500 < 250 : p % 1 < .4; }; // red lights blink on the beat, or steadily when there is none yet
  function pulse() { ticker ||= setInterval(() => { const p = beatPos(), b = p < 0 ? -1 : Math.floor(p) * 2 + (p % 1 < .4 ? 0 : 1); if (b !== beatWas) { beatWas = b; paint(); } if (b < 0) { clearInterval(ticker); ticker = 0; } }, 15); }

  // Every loop has its own volume, so turning one down also turns down what is already ringing
  const volOf = i => S[i]?.vol ?? 1, out = i => { const g = G[i] ||= (() => { const g = ac().createGain(); g.connect(Snd.out); g.connect(Snd.tap); g.v = -1; return g; })(), v = volOf(i) ** 2; if (g.v !== v) { g.v < 0 ? g.gain.value = v : g.gain.setTargetAtTime(v, ac().currentTime, .015); g.v = v; } return g; };
  function volume(i, v) { load(); if (!S[i]) return; S[i].vol = Math.max(0, Math.min(1, Math.round(v * 100) / 100)); if (Snd.ac) out(i); save(); paint(); }
  function fire([, k, a, v, s, d], at, i) { // one saved note, at an exact time. d is how long a piano key was held, in beats
    const t = Math.max(0, at - ac().currentTime); if (k === 'd') Drums.hit(a, v, at, out(i)); else if (k === 'n') Snd.play(a, s, t, v, d ? d * spb : 0, false, out(i)); else ringAs(a, s, t, out(i));
  }
  const ringAs = (sym, s, t, to) => { if (s === 'g') { const v = Mu.shapes(sym)[0]; if (v) Snd.strum(v.fr, t, 1.1, false, to); } else { const c = Mu.parse(sym); Mu.voicing(c, 0).concat(36 + c.root).forEach(m => Snd.play(m, 'p', t, .4, 1.1, false, to)); } };

  // ---- Recorded loops: guitar or a microphone. The sound itself is kept on this device; the loop only holds its name.
  function off(l) { if (!l) return; l.on = false; const s = l.src; l.src = null; if (s) try { s.g.gain.setTargetAtTime(0, ac().currentTime, .012); s.s.stop(ac().currentTime + .08); } catch {} }
  function lap(l, i, at, skip = 0) { // one time around, starting `skip` beats in. It is never stretched, so after a tempo change it is cut short or leaves a gap.
    if (!l.buf) return; const c = ac(), s = c.createBufferSource(), g = c.createGain(), t = Math.max(at, c.currentTime), end = at + (l.len - skip) * spb; if (end <= t) return; s.buffer = l.buf; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .004); g.gain.setValueAtTime(1, Math.max(t + .004, end - .004)); g.gain.linearRampToValueAtTime(0, end + .002);
    s.connect(g).connect(out(i)); s.start(t, skip * 60 / (l.clip.bpm || bpm) + (t - at)); s.stop(end + .01); l.src = { s, g };
  }
  function jump(l) { const i = S.indexOf(l), x = wrap(P - l.off, l.len); if (x > .01 && x < l.len - .01) lap(l, i, O + P * spb, x); }
  async function fetchClip(l) { if (!l?.clip || l.buf) return; const b = await Store.blob(l.clip.id).catch(() => null); if (!b) { l.gone = true; return; } l.buf = Rec.buffer(new Int16Array(await b.arrayBuffer()), l.clip.rate); }
  function clip(l, at, secs) { // at: when the loop starts, on the clock the loops use. The last moment of it is still on its way from the input, so it is read again shortly after.
    const id = 'clip-' + uid(), c0 = at + lag() + Rec.lag, read = () => Rec.grab(c0, secs); l.clip = { id, bpm: 60 / spb, rate: ac().sampleRate }; l.buf = Rec.buffer(read(), l.clip.rate);
    setTimeout(() => { const x = read(); l.buf = Rec.buffer(x, l.clip.rate); S.forEach(o => { if (o?.clip?.id === id) o.buf = l.buf; }); Store.keepBlob(id, new Blob([Rec.pcm(x)])).catch(() => toast('Not enough room to keep that recording')); }, (lag() + Rec.lag) * 1000 + 260);
  }
  function sync() { // keep the grid on the tempo, and on the drums or click when they are running
    const now = ac().currentTime, d = 60 / bpm; if (Math.abs(d - spb) > 1e-9) { const p = pos(now), q = P - p; spb = d; O = now - p * d; P = p + q; if (anyOn()) { sbpm = bpm; save(); } }
    const g = mt && beatAt(); if (g != null && g !== false) { const w = bb() * spb, x = (g - O) / w, e = (x - Math.round(x)) * w; if (Math.abs(e) > .0005) { O += e; P -= e / spb; } }
  }
  const beatAt = () => Drums.going ? Drums.origin : nt - (bi % (beats * sub)) * 60 / bpm / sub; // a time when a bar starts
  if (snap === 1) snap = 4;
  // People play the next "1" as they close a loop. That hit is the first note again, not a new one, so it isn't kept twice, and the loop doesn't answer it straight away either.
  const NEAR = .2, same = (a, b) => a[1] === b[1] && a[2] === b[2], once = (ev, len) => ev.filter(e => !(e[0] > len - NEAR && ev.some(b => b !== e && b[0] < len / 2 && same(e, b) && Math.abs(e[0] - len - b[0]) < NEAR)));
  const hush = (l, ev, from) => { l.hush = ev.filter(e => e[0] > l.len - NEAR).map(e => [from + e[0], e[1], e[2]]); };
  const hushed = (l, e, x) => { const i = l.hush ? l.hush.findIndex(h => same(h, e) && Math.abs(h[0] - x) < (h[3] || NEAR)) : -1; if (i >= 0) l.hush.splice(i, 1); return i >= 0; };
  // What a loop plays. Snap is how many steps a beat has, and strength is how far each note moves toward one. What was really played is kept, so it can be turned off again.
  function heard(l) {
    if (!snap) return l.ev; const how = [l.ev.length, snap, pull].join(); if (l.q?.ev === l.ev && l.q.how === how) return l.q.L; const M = new Map(); // two of the same that land together play once
    for (const [b, ...x] of l.ev) { const to = Math.round(b * snap) / snap, at = wrap(pull === 100 ? to : b + (to - b) * pull / 100, l.len), id = [at, x[0], x[1], x[3]].join(), o = M.get(id); if (!o || o[3] < x[2]) M.set(id, [at, ...x]); }
    l.q = { ev: l.ev, how, L: [...M.values()] }; return l.q.L;
  }
  function turn() {
    if (!Snd.ac) return; if ((!$('gbox') || $('home').hidden) && !Gear.LP.kind && (anyOn() || R || arm >= 0)) { all(false); arm = -1; R = null; pick = false; toast('Loops stopped'); return stopTimer(); } sync(); const now = ac().currentTime, to = pos(now + AHEAD);
    if (R && R.fix && !R.free && to >= R.start + R.fix) finish(R.start + R.fix); if (tail && pos(now - lag()) > tail.end + .2) tail = null;
    if (P < pos(now) - 2) P = pos(now); if (to > P) { S.forEach((l, i) => { if (!l?.on) return; if (l.clip) for (let x = l.off + Math.ceil((P - l.off) / l.len - 1e-9) * l.len; x < to - 1e-9; x += l.len) { lap(l, i, O + x * spb); l.lit = performance.now() + Math.max(0, O + x * spb - now) * 1000; } for (const e of heard(l)) { let x = l.off + e[0]; x += Math.ceil((P - x) / l.len - 1e-9) * l.len; for (; x < to - 1e-9; x += l.len) if (x >= P - 1e-9 && !hushed(l, e, x)) { fire(e, O + x * spb, i); l.lit = performance.now() + Math.max(0, O + x * spb - now) * 1000; } } }); P = to; }
    if (performance.now() - lastPaint > 90) { lastPaint = performance.now(); paint(); } if (!anyOn() && !R && arm < 0 && !tail) { stopTimer(); paint(); }
  }

  // ---- Recording. It waits for the first note, so there is no rush after pressing the button.
  function note(k, a, v, late = 0, s = sec, held = false) { // k 'a' is a sound from the guitar or microphone. held: the end of the note will be told to shut()
    if (arm < 0 && !R && !over) for (const i in holds) { const h = holds[i]; if (k !== 'a' && !h.shut && S[i] && S[i] === h.l && performance.now() - h.t > 250) { begin(+i, true); break; } }
    if (over && k !== 'a') return layer(k, a, v, late, s, held);
    if (arm < 0 && !R && !tail) return; if ((k === 'a') !== (R ? !!R.mic : arm >= 0 && src === 'mic')) return; const t = ac().currentTime - lag() - late;
    if (arm >= 0) { const i = arm, free = !mt && !anyOn() && !S.some((l, j) => l && j !== i) && !bars; arm = -1; run(); if (free) R = { i, free, t0: t, ev: [], mic: k === 'a' }; else { spb = 60 / bpm; if (!mt && !anyOn()) { O = t; P = 0; } else { sync(); if (!anyOn()) P = pos(ac().currentTime); } const p = pos(t), w = bb(); let start = Math.floor(p / w + 1e-6) * w; if (p - start > w - .5) start += w; R = { i, start, ev: [], fix: bars * w, mic: k === 'a' }; } } // a note just before the bar belongs to the next one
    if (R) { if (R.ev.length < 3000) { const e = [R.free ? t - R.t0 : pos(t) - R.start, k, a, v, s]; R.ev.push(e); if (held) open.set(a, [e, t, !!R.free]); } } else if (tail && pos(t) < tail.end - .06) { const e = [pos(t) - tail.l.off, k, a, v, s]; if (once([...tail.l.ev, e], tail.l.len).includes(e)) { e[0] = wrap(e[0], tail.l.len); tail.l.ev.push(e); if (held) open.set(a, [e, t, false]); save(); } }
    say(); paint();
  }
  function shut(m) { const o = open.get(m); if (!o) return; open.delete(m); const [e, t, free] = o, d = Math.max(.06, ac().currentTime - lag() - t); e[5] = free ? d : d / spb; if (!R) save(); } // the key was let go, so the note has a length
  const shutAll = () => [...open.keys()].forEach(shut);
  // ---- Adding to a loop that is already there: hold it and play, or use Add Notes on the screen
  function begin(i, held) { const l = S[i]; mark(); over = { i, held }; if (!l.on) on([l]); say(); paint(); }
  function endAdd() { if (!over) return; shutAll(); over = null; save(); say(); paint(); }
  function layer(k, a, v, late, s, held) {
    const l = S[over.i]; if (!l) return endAdd(); if (l.ev.length > 3000) return; sync(); const t = ac().currentTime - lag() - late, p = pos(t), e = [wrap(p - l.off, l.len), k, a, v, s]; l.ev.push(e); l.hush = [...(l.hush || []).filter(h => h[0] > p - 1), [p, k, a, .35]]; if (held) open.set(a, [e, t, false]); save(); say(); paint(); // it was just heard, so the loop doesn't answer it until the next time around
  }
  const wrap = (x, n) => ((x % n) + n) % n;
  function finish(end) { // end: the exact beat, when the length was chosen beforehand
    const r = R, now = ac().currentTime; shutAll(); R = null; if (!r || !r.ev.length) return; mark(); let l; if (r.mic) r.ev = [];
    if (r.free) { const T = Math.max(.3, now - lag() - r.t0); let n = bb(); while (60 * n / T < 70) n *= 2; while (60 * n / T >= 140 && n % 2 === 0) n /= 2; if (60 * n / T > 260) n = 1; setBpm(60 * n / T); spb = 60 / bpm; O = now - n * spb; P = n; const ev = r.ev.map(([t, k, a, v, s, d]) => [t / T * n, k, a, v, s, ...(d ? [d / T * n] : [])]); l = { ev: once(ev, n).map(([b, ...x]) => [wrap(Math.min(b, n * .9999), n), ...x]), len: n, off: 0, on: true }; hush(l, ev, 0); if (r.mic) clip(l, r.t0, T); } // the first loop sets the tempo
    else { const w = bb(); let len = r.fix; if (!len) { const b = (pos(now - lag()) - r.start) / w, f = Math.floor(b + 1e-6); len = Math.max(1, b - f < .3 ? f : f + 1) * w; } l = { ev: once(r.ev, len).map(([t, ...x]) => [wrap(t, len), ...x]), len, off: r.start, on: true }; hush(l, r.ev, r.start); if (r.mic) clip(l, O + r.start * spb, len * spb); const e = r.start + len; const at = pos(now); if (!anyOn() && P < at) P = Math.max(at, P); if (end != null) tail = { l, end: e }; else if (P > e && (at - e) * spb < .18) for (const v of heard(l)) for (let x = l.off + v[0] + len; x < P; x += len) if (x >= e && !hushed(l, v, x)) fire(v, Math.max(now, O + x * spb), r.i); }
    if (S[r.i]?.vol != null) l.vol = S[r.i].vol; S[r.i] = l; if (r.mic && !r.free) jump(l); sbpm = bpm; were = []; save(); run(); say(); paint();
  }

  // ---- Buttons. One per loop: press, play, press again to loop it. After that it stops and starts. Hold it and let go to clear, or hold it and play to add notes.
  // Or hold an empty one while playing, and it loops on letting go. A quick press that overlaps the first note is still just a press.
  let holds = {};
  function press(i, down) {
    if (!down) {
      const h = holds[i], g = grip; clearTimeout(h?.timer); delete holds[i]; if (g?.i === i) { grip = null; if (R?.i === i && performance.now() - g.t > 400) finish(); }
      if (over?.held && over.i === i) endAdd(); else if (h && S[i] && S[i] === h.l) { if (performance.now() - h.t >= HOLD) clear(i); else if (h.was) off(S[i]); } say(); return paint();
    }
    load(); ac(); Drums.load(); const hold = (was, shut) => { clearTimeout(holds[i]?.timer); holds[i] = { t: performance.now(), l: S[i], was, shut, timer: setTimeout(() => { say(); paint(); }, HOLD) }; };
    if (pick) { pick = false; if (S[i]) begin(i, false); say(); return paint(); } if (over && !over.held) { const j = over.i; endAdd(); if (j === i) return; }
    if (R) { const j = R.i; finish(); if (j === i) { hold(false, true); say(); return paint(); } } if (arm === i) { arm = -1; say(); return paint(); } const l = S[i];
    if (!l) { arm = i; grip = { i, t: performance.now() }; run(); } else { const was = l.on; if (!was) { if (l.gone && !l.buf) toast('That one was recorded on another device'); on([l]); } hold(was); } were = []; say(); paint();
  }
  const addTo = () => { load(); if (over) return endAdd(); pick = !pick && full(); say(); paint(); };
  function on(L) { const now = ac().currentTime; if (!anyOn()) { if (!mt) { if (sbpm && sbpm !== bpm) setBpm(sbpm); spb = 60 / bpm; O = now + .05 - L[0].off * spb; } else sync(); P = !mt ? L[0].off : pos(now); } L.forEach(l => { l.on = true; l.hush = null; if (l.clip) jump(l); }); run(); }
  function clear(i) { if (arm === i) arm = -1; if (R?.i === i) R = null; if (over?.i === i) endAdd(); if (S[i]) { mark(); off(S[i]); S[i] = null; save(); toast(`Loop ${i + 1} cleared`, 'Undo', undo); } say(); paint(); }
  function all(go) { load(); if (R) finish(); endAdd(); if (go === undefined) go = !anyOn(); if (!go) { were = S.filter(l => l?.on); S.forEach(off); } else { const L = were.filter(l => S.includes(l)); on(L.length ? L : S.filter(Boolean)); } say(); paint(); }
  function undo() { load(); endAdd(); if (R || arm >= 0) { R = null; arm = -1; } else { const p = past.pop(); if (!p) return; const was = S, on1 = was.some(l => l?.on); was.forEach(l => l?.src && off(l)); S = p; S.forEach(l => { if (l) l.src = null; }); if (!anyOn()) P = 0; else { if (!on1) S.forEach(off); run(); } save(); } say(); paint(); }
  function wipe() { if (!full()) return; mark(); quiet(); S = Array(8).fill(null); save(); toast('All loops cleared', 'Undo', undo); say(); paint(); }
  function length(b) { bars = b; ls.set('loopbars', b); show(); paint(); }
  let wiping = 0; function low(c, down) { if (c === 2) { clearTimeout(wiping); if (down && full()) { wiping = setTimeout(wipe, HOLD); } return; } if (!down) return; if (c === 0) { if (full()) all(); } else if (c === 1) undo(); else if (c === 3) click(); else if (c > 3) length(LEN[c - 4]); }
  // A loop's drum hits, snapped to the beat maker's steps
  const drummed = l => !!l?.ev.some(e => e[1] === 'd');
  function toBeat(anchor) {
    let mix = false; pop(anchor, `${seg('lbm', [['new', 'New Beat'], ['mix', 'On Top of Current']], 'new', 'flat')}<div style="margin-top:10px">${S.map((l, i) => drummed(l) ? `<button class="li" data-l="${i}">Loop ${i + 1}</button>` : '').join('')}</div><p class="mute sm" style="padding:6px 0 0">Current: ${esc(Drums.beats[Drums.n].name)}. Presets stay as they are; you get your own copy. Only drum hits go in, up to two bars.</p>`, p => {
      onSeg('lbm', v => { mix = v === 'mix'; }); p.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; const i = +b.dataset.l, l = S[i]; unpop(); if (!l) return; const n = Drums.take(l.ev, l.len, mix); toast(`Loop ${i + 1} is in ${n}${l.len > 2 * (Drums.beats[Drums.n].q || 16) / 4 ? '. Only its first two bars fit' : ''}`, 'Undo', Drums.undo); }; });
  }
  function click() { if (!R?.free) metro(!mt); paint(); } // a first loop with no click sets the tempo itself, so leave it alone until it is done
  // The next bar line, for drums or a click that start while loops are playing
  const align = (t, w = 4) => { if (!anyOn()) return t; sync(); return O + Math.ceil(pos(t) / w - .02) * w * spb; };

  // ---- Lights and the screen
  const state = i => over?.i === i ? 'add' : holds[i]?.l && holds[i].l === S[i] && performance.now() - holds[i].t >= HOLD - 20 ? 'drop' : R?.i === i ? 'rec' : arm === i ? 'arm' : !S[i] ? '' : S[i].on ? 'on' : 'off';
  const side = i => (load(), { add: flash() ? '#ff9a1f' : '#5a3000', drop: '#8a1010', rec: beatPos() < 0 || flash() ? '#ff2020' : '#5a0a0a', arm: flash() ? '#ff2020' : '#300606', on: performance.now() - (S[i]?.lit || 0) < 110 && performance.now() >= (S[i]?.lit || 0) ? '#d8ffd8' : '#12c04a', off: '#0c3d1c', '': '#24202c' })[state(i)];
  const bottom = c => c === 0 ? !full() ? '#1b1a20' : anyOn() ? '#12c04a' : '#0c3d1c' : c === 1 ? past.length || R ? '#4a4456' : '#1b1a20' : c === 2 ? full() ? '#5a1c1c' : '#1b1a20' : c === 3 ? mt ? '#ffffff' : '#4a4456' : count(c - 4);
  const count = k => { const b = beatNo(), me = bars === LEN[k]; return b < 0 ? me ? '#ffffff' : '#3a3546' : b % 4 === k ? b ? '#3d8bff' : '#ffae00' : me ? '#8a8496' : '#24202c'; }; // the length buttons count the beats while time is running
  const line = () => over ? `Adding to loop ${over.i + 1}. ${over.held ? 'Let go when you’re done.' : 'Press it again when you’re done.'}` : pick ? 'Press the loop you want to add to.' : [0, 1, 2, 3, 4, 5, 6, 7].some(i => state(i) === 'drop') ? 'Let go to clear it, or play something to add to it.' : R ? R.fix ? `Recording loop ${R.i + 1}. It starts looping after ${R.fix / bb()} ${R.fix / bb() === 1 ? 'bar' : 'bars'}.` : `Recording loop ${R.i + 1}. ${grip?.i === R.i ? 'Let go' : 'Press it again'} to loop it.` : arm >= 0 ? `Loop ${arm + 1} is ready. Play something.` : full() ? 'Press a loop to start or stop it. Hold it and play to add notes. Hold it and let go to clear it.' : 'Press a loop, play something, then press it again to loop it. Or hold it while you play, then let go.';
  const say = () => { if ($('lpx')) $('lpx').textContent = line(); };
  const html = () => { load(); return `<section class="lps"><div class="row"><h2 class="grow">Loops</h2><button class="sec" id="lpa"></button><button class="txt" id="lpz">Clear All</button><button class="ib" id="lpu" aria-label="Undo loop">${ic('undo', 22)}</button></div><div class="lpb" id="lpb">${S.map((_, i) => `<button data-i="${i}"><i></i><b>${i + 1}</b></button>`).join('')}</div><p class="mute" id="lpx" role="status">${line()}</p><div class="row lpl"><button class="sec" id="lad">Add Notes</button></div><div id="lvo"></div><div class="row lpl"><span class="grow">Record From</span>${seg('lsm', [['pads', sec === 'p' ? 'Keys and Pads' : 'Pads'], ['mic', sec === 'p' ? 'Microphone' : 'Guitar or Mic']], src, 'flat')}</div><div id="lsi"></div><div class="row lpl"><span class="grow">Beat</span><span class="lpt" id="lpt" aria-hidden="true"></span><button class="sec" id="lpk">Click</button></div><div class="row lpl"><span class="grow">Length</span>${seg('lpn', [['0', 'Auto'], ['1', '1 Bar'], ['2', '2'], ['4', '4']], String(bars), 'flat')}</div><div class="row lpl"><span class="grow">Snap</span>${seg('lsn', [['0', 'Off'], ['2', '1/8'], ['4', '1/16'], ['3', 'Triplets']], String(snap), 'flat')}</div><div class="row lpl" id="lsr" ${snap ? '' : 'hidden'}><span class="grow">Strength</span>${seg('lsp', [['25', '25%'], ['50', '50%'], ['75', '75%'], ['100', '100%']], String(pull), 'flat')}</div><div class="row lpl"><span class="grow">Beat Maker</span><button class="sec" id="lpe">Add to Beat</button></div></section>`; };
  function wire() {
    const B = $('lpb'); if (!B) return; const dn = new Map(); B.onpointerdown = e => { const b = e.target.closest('[data-i]'); if (!b) return; e.preventDefault(); b.focus({ preventScroll: true }); dn.set(e.pointerId, +b.dataset.i); press(+b.dataset.i, true); }; B.onpointerup = B.onpointercancel = B.onpointerleave = e => { if (dn.has(e.pointerId)) { press(dn.get(e.pointerId), false); dn.delete(e.pointerId); } }; B.oncontextmenu = e => e.preventDefault();
    B.onkeydown = e => { const b = e.target.closest('[data-i]'); if (!b || e.repeat) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); press(+b.dataset.i, true); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); clear(+b.dataset.i); } }; B.onkeyup = e => { const b = e.target.closest('[data-i]'); if (b) press(+b.dataset.i, false); };
    $('lpa').onclick = () => full() && all(); $('lpu').onclick = undo; $('lpk').onclick = click; $('lpz').onclick = wipe; $('lpe').onclick = e => toBeat(e.currentTarget); $('lad').onclick = addTo; onSeg('lsm', source); $('lvo').oninput = e => { const i = e.target.dataset.v; if (i != null) volume(+i, e.target.value / 100); }; if (src === 'mic') source('mic'); onSeg('lpn', v => length(+v)); onSeg('lsn', v => { snap = +v; ls.set('loopsnap', snap); show(); }); onSeg('lsp', v => { pull = +v; ls.set('looppull', pull); }); dress();
  }
  // Guitar or microphone: the input stays open while this is chosen, and closes when the page does
  async function source(v) {
    src = v; const E = $('lsi'); if (v !== 'mic') { Rec.close('loops'); if (E) E.innerHTML = ''; return paint(); } if (!E) return; E.innerHTML = '<p class="mute sm" style="margin-top:10px">Opening the input</p>';
    try { await Rec.open('loops'); } catch (e) { src = 'pads'; if ($('lsi')) $('lsi').innerHTML = `<p class="dng sm" style="margin-top:10px">${esc(Rec.why(e))}</p>`; return show(); } if (src !== 'mic' || !$('lsi')) return Rec.close('loops'); Rec.picker($('lsi'), 'It starts when it hears you. Wear headphones with a microphone, or it records the other loops too. These loops keep the speed they were recorded at.'); paint();
  }
  function vols() { const E = $('lvo'); if (!E) return; const k = S.map(l => l ? 1 : 0).join(''); if (E.dataset.k !== k) { E.dataset.k = k; E.innerHTML = S.map((l, i) => l ? `<label class="lvr"><b>${i + 1}</b><input type="range" min="0" max="100" data-v="${i}" aria-label="Volume of loop ${i + 1}"></label>` : '').join(''); } E.querySelectorAll('input').forEach(x => { if (x !== document.activeElement || !x.matches(':active')) x.value = volOf(+x.dataset.v) * 100; }); }
  function show() { nextFrame(dress); if ($('lsr')) $('lsr').hidden = !snap; for (const [id, v] of [['lsm', src], ['lpn', bars], ['lts', beats], ['lsn', snap], ['lsp', pull]]) { $(id)?.querySelectorAll('[data-v]').forEach(b => { const o = b.dataset.v === String(v); b.classList.toggle('on', o); if (b.hasAttribute('aria-selected')) b.setAttribute('aria-selected', o); if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', o); }); glide($(id)); } }
  function dress() { const B = $('lpb'); if (!B) return; const p = anyOn() && Snd.ac ? pos(Snd.ac.currentTime - lag()) : 0; [...B.children].forEach((b, i) => { const s = state(i); if (b.dataset.s !== s) { b.dataset.s = s; b.setAttribute('aria-label', `Loop ${i + 1}, ${{ add: 'adding notes', drop: 'let go to clear', rec: 'recording', arm: 'ready to record', on: 'playing', off: 'stopped', '': 'empty' }[s]}`); } b.classList.toggle('fl', s === 'add' ? flash() : s === 'rec' ? beatPos() < 0 || flash() : s === 'arm' && flash()); b.style.setProperty('--p', s === 'on' || s === 'add' ? wrap(p - S[i].off, S[i].len) / S[i].len : 0); }); vols(); $('lad').disabled = !full(); $('lad').textContent = over || pick ? 'Done Adding' : 'Add Notes'; $('lpa').textContent = anyOn() ? 'Stop All' : 'Play All'; $('lpa').disabled = $('lpz').disabled = !full(); $('lpe').disabled = !S.some(drummed); $('lpu').disabled = !past.length && !R; const T = $('lpt'), k = beatNo(), n = bb(); if (T.children.length !== n) T.innerHTML = '<i></i>'.repeat(n); [...T.children].forEach((x, i) => x.classList.toggle('on', i === k)); $('lpk').classList.toggle('on', !!mt); $('lpk').setAttribute('aria-pressed', !!mt); }
  const paint = () => { nextFrame(dress); Gear.LP.paint(); };
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  Rec.on(late => { if (src === 'mic' && arm >= 0) note('a', 0, 1, late); });
  return { shut, volume, addTo, state, vol: volOf, get src() { return src; }, source, get adding() { return over; }, pulse, show, heard, note, press, low, all, undo, clear, wipe, length, align, side, bottom, html, wire, load, finish, get list() { return S; }, get rec() { return R; }, get on() { return anyOn(); }, get grid() { return [O, spb, P]; } };
})();

// Says so when the guitar has drifted well out of tune. It listens only through the amp's USB, only while a song is open, and keeps nothing.
// It doesn't care which tuning is used: it checks that steady notes land on real pitches. A guitar exactly a half step off looks like a tuning.
const InTune = (() => {
  const LIMIT = 15, WOBBLY = 24, N = 4096; // cents. Chorus and vibrato effects bend the pitch themselves, so they get more room
  // Feed it sound; ask it for a verdict. Kept apart from the microphone so it can be tested with made-up guitars.
  function ear(rate) {
    const D = Math.round(rate / 6000), sr = rate / D, ring = new Float32Array(N), re = new Float32Array(N), im = new Float32Array(N), win = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)), hop = Math.round(sr * .34);
    let acc = 0, prev = 0, k = 0, at = 0, fresh = 0, was = [], frame = 0, heard = 0; const notes = new Map();
    function fft() { for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } } for (let L = 2; L <= N; L <<= 1) { const h = L >> 1, a = -2 * Math.PI / L; for (let q = 0; q < h; q++) { const c = Math.cos(a * q), s = Math.sin(a * q); for (let i = q; i < N; i += L) { const j = i + h, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; } } } }
    const cents = (a, b) => 1200 * Math.log2(a / b);
    function look() { // the steady low notes sounding now, without the overtones and the extra tones a distorted chord makes
      let e = 0; for (let i = 0; i < N; i++) { const v = ring[(at + i) % N]; e += v * v; re[i] = v * win[i]; im[i] = 0; } frame++; if (Math.sqrt(e / N) < .0005) { was = []; return; }
      fft(); const hz = sr / N, lo = Math.floor(70 / hz), hi = Math.ceil(430 / hz), M = new Float32Array(hi + 3); let top = 0; for (let i = lo - 2; i < hi + 3; i++) { M[i] = Math.hypot(re[i], im[i]); if (M[i] > top) top = M[i]; }
      const P = []; for (let i = lo; i <= hi; i++) if (M[i] > top * .06 && M[i] > M[i - 1] && M[i] >= M[i + 1]) { const a = Math.log(M[i - 1] + 1e-12), b = Math.log(M[i]), c = Math.log(M[i + 1] + 1e-12); P.push({ f: (i + (a - c) / (2 * (a - 2 * b + c) || 1)) * hz, m: M[i] }); }
      const near = (f, g) => Math.abs(cents(f, g)) < 40, over = p => P.some(q => q.f < p.f * .6 && q.m > p.m * .1 && [2, 3, 4, 5].some(h => near(p.f, q.f * h))), extra = p => P.some(a => a !== p && a.m > p.m && P.some(b => b !== p && b !== a && b.m > p.m && (near(p.f, 2 * a.f - b.f) || near(p.f, Math.abs(a.f - b.f)))));
      const keep = P.filter(p => !P.some(q => q !== p && q.m > p.m && Math.abs(q.f - p.f) < 4.5 * hz)), good = keep.filter(p => was.some(w => Math.abs(cents(p.f, w)) < 6) && !over(p) && !extra(p)); was = P.map(p => p.f); if (!good.length) return; heard++;
      for (const p of good) { const x = 69 + 12 * Math.log2(p.f / 440), n = Math.round(x), L = notes.get(n) || []; L.push([(x - n) * 100, frame]); if (L.length > 24) L.shift(); notes.set(n, L); }
    }
    return {
      feed(x) { for (let i = 0; i < x.length; i++) { acc += x[i]; if (++k < D) continue; const v = acc / D; acc = k = 0; ring[at] = (v + prev) / 2; prev = v; at = (at + 1) % N; if (++fresh >= hop) { fresh = 0; look(); } } },
      verdict(limit = LIMIT) { // '' until it is sure. Only what was heard in the last minute counts
        const S = []; for (const L of notes.values()) { const R = L.filter(l => frame - l[1] < 176); if (R.length < 5) continue; const v = R.map(l => l[0]).sort((a, b) => a - b), mid = v[v.length >> 1], off = v.filter(c => Math.abs(c - mid) < 7).length / v.length; if (off < .6) continue; S.push({ mid, n: R.length, span: R[R.length - 1][1] - R[0][1] }); }
        if (heard < 24) return ''; const bad = S.filter(s => Math.abs(s.mid) >= limit), sure = bad.filter(s => s.span > 18); if (!(sure.length >= 2 || sure.some(s => s.n >= 8 && s.span > 30))) return '';
        const flat = S.filter(s => s.mid < -limit * .6).length, sharp = S.filter(s => s.mid > limit * .6).length; return S.length > 1 && flat >= S.length * .7 ? 'flat' : S.length > 1 && sharp >= S.length * .7 ? 'sharp' : 'string';
      },
      get notes() { return [...notes].map(([n, L]) => [n, +(L.reduce((a, l) => a + l[0], 0) / L.length).toFixed(1), L.length]); }
    };
  }

  // ---- Listening
  let line = null, E = null, id = 0, quiet = false, busy = false, amp = '', via = ''; const on = () => ls.get('intune', true), wants = () => on() && !quiet && !!cur && sec === 'g' && !document.hidden && !hosted && !$('tnote');
  const wobbly = () => { const m = Amp.on && Amp.st.p?.audioGraph.nodes.find(n => n.nodeId === 'mod'), d = m?.dspUnitParameters; return !!m && /Chorus|Vibratone|Flanger|Phaser/.test(m.FenderId) && !d?.bypass; };
  const allowed = async () => { try { return (await navigator.permissions.query({ name: 'microphone' })).state === 'granted'; } catch { return false; } }, find = async () => (await Rec.inputs()).L.find(d => /^Guitar Amp/.test(d.name))?.id || '';
  async function start() { // never makes the browser ask: if the amp's sound was never allowed, it stays off
    if (line || busy || !wants()) return; busy = true;
    try { if (!await allowed()) return; amp = await find(); if (!amp || !wants()) return; line = await Rec.line({ id: amp, raw: true, soft: true }); E = ear(line.rate); id = setInterval(tick, 400); if (!wants()) stop(); } catch { stop(); } finally { busy = false; }
  }
  function stop() { clearInterval(id); id = 0; line?.end(); line = E = null; }
  function tick() {
    if (!wants()) return stop(); const buf = new Float32Array(1024); for (const c of line.tape.splice(0)) { const x = c.length === 1024 ? buf : new Float32Array(c.length); for (let i = 0; i < c.length; i++) x[i] = c[i] / 32768; E.feed(x); }
    const v = E.verdict(wobbly() ? WOBBLY : LIMIT); if (v) tell(v);
  }
  function tell(v) {
    stop(); const n = document.createElement('div'); n.id = 'tnote'; n.className = 'glass'; n.setAttribute('role', 'status'); n.innerHTML = `<span class="grow">${v === 'string' ? 'A string sounds out of tune' : `Your guitar sounds ${v}`}</span><button class="ib" id="tn1">Tune Up</button><button class="ib" id="tn2" aria-label="Dismiss">${ic('x', 18)}</button>`; document.body.append(n);
    const gone = () => { quiet = true; n.remove(); }; $('tn2').onclick = gone; $('tn1').onclick = () => { n.remove(); via = amp; sec = 'g'; setNow = null; go('tuner'); $('mic')?.click(); };
    let x0 = null; n.onpointerdown = e => { if (!e.target.closest('button')) { x0 = e.clientX; n.setPointerCapture(e.pointerId); } }; n.onpointermove = e => { if (x0 !== null) { n.style.translate = `${e.clientX - x0}px`; n.style.opacity = Math.max(.2, 1 - Math.abs(e.clientX - x0) / 220); } }; n.onpointerup = n.onpointercancel = e => { if (x0 === null) return; const d = e.type === 'pointerup' ? Math.abs(e.clientX - x0) : 0; x0 = null; if (d > 70) gone(); else n.style.translate = n.style.opacity = ''; };
  }
  function song() { $('tnote')?.remove(); E = E && line ? ear(line.rate) : E; start(); } // each song starts afresh, since the last one may have been in another tuning
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); }); navigator.mediaDevices?.addEventListener?.('devicechange', () => setTimeout(start, 1500));
  async function set(v) { ls.set('intune', v); quiet = false; if (!v) { $('tnote')?.remove(); return stop(); } if (await allowed()) { if (!await find()) toast('It will listen when the amp is plugged in'); return start(); } try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach(t => t.stop()); start(); } catch (e) { toast(Rec.why(e)); } }
  return { ear, song, set, stop, on, left() { $('tnote')?.remove(); stop(); }, get via() { return via; }, set via(v) { via = v; }, get live() { return !!line; } };
})();

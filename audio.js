// Sound: sampled piano and guitar, microphone listening, metronome engine.
window.Snd = (() => {
// Drawing waits for the next frame, so it can never hold up a sound. Asking twice draws once.
const Q = new Set(); window.nextFrame = fn => { if (!Q.size) requestAnimationFrame(() => { const L = [...Q]; Q.clear(); L.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }); Q.add(fn); };
const M = window.Music, bufs = {}; let ac, out, live, tap, smp = null;
const ses = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch {} };
function audio() {
  if (!ac) { ses('playback'); ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 0 }); out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.connect(ac.destination);
    const pre = ac.createGain(), w = ac.createWaveShaper(); pre.gain.value = 1.1 / 4; w.curve = Float32Array.from({ length: 4097 }, (_, i) => { const x = (i - 2048) / 512, a = Math.abs(x); return a < .6 ? x : Math.sign(x) * (.6 + .38 * Math.tanh((a - .6) / .38)); }); pre.connect(w).connect(ac.destination); live = pre; tap = ac.createGain(); } // a compressor holds everything back 6 ms, so pads played by hand skip it
  if (ac.state !== 'running') ac.resume().catch(() => {}); load(); return ac;
}
// Browsers only let sound start from a touch or key, and iPads pause it after a call or an app switch. Wake it on the very next touch, so the first pad isn't the one that waits.
const wake = () => { if (ac ? ac.state !== 'running' : typeof Gear !== 'undefined' && Gear.live) audio(); };
for (const e of ['pointerdown', 'pointerup', 'keydown', 'touchend']) addEventListener(e, wake, { capture: true, passive: true });
const scripts = {};
const script = u => scripts[u] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete scripts[u]; no(new Error('Could not load part of the app. Check your connection.')); }; document.head.append(s); });
const bytes = b => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
let ld; function load() { return ld ||= script('samples.js').then(() => { const S = window.SAMPLES, b = bytes(S.sf2); smp = { ...S, pcm: new Int16Array(b.buffer.slice(S.off, S.off + ((b.length - S.off) & ~1))) }; ready(); }).catch(() => { ld = null; }); }
function sample(kind, midi) {
  const m = smp.map[kind].reduce((a, b) => Math.abs(b[0] - midi) < Math.abs(a[0] - midi) ? b : a), b = decode(kind, m);
  return [b, 2 ** ((midi - m[0]) / 12)];
}
function decode(kind, m) {
  const id = kind + m[0];
  if (!bufs[id]) { const b = new AudioBuffer({ length: m[2], sampleRate: smp.rate, numberOfChannels: 1 }), d = b.getChannelData(0); for (let i = 0; i < m[2]; i++) d[i] = smp.pcm[m[1] + i] / 32768; let p = 0, i = 0; for (const x of d) p = Math.max(p, Math.abs(x)); while (i < m[2] && Math.abs(d[i]) < p * .03) i++; b.from = Math.max(0, i / smp.rate - .001); bufs[id] = b; } // recordings start with a few ms of near silence, which would feel late
  return bufs[id];
}
// Every recording is made ready ahead of time, a little at a time, so no note has to be prepared as it is played
function ready() { const L = Object.entries(smp.map).flatMap(([k, A]) => A.map(m => [k, m])), go = () => { const x = L.shift(); if (!x) return; decode(...x); setTimeout(go, 4); }; go(); }
function play(midi, kind = 'p', t = 0, v = .6, dur = 0, hand = false, to = null) {
  audio(); const at = ac.currentTime + t, g = ac.createGain(); g.gain.value = v; g.connect(to || (hand ? live : out)); if (!to) g.connect(tap);
  let s, from = 0; if (smp) { s = ac.createBufferSource(); const [b, r] = sample(kind, midi); s.buffer = b; from = b.from; s.playbackRate.value = r; }
  else { s = ac.createOscillator(); s.type = 'triangle'; s.frequency.value = 440 * 2 ** ((midi - 69) / 12); g.gain.setValueAtTime(v * .5, at); g.gain.exponentialRampToValueAtTime(.001, at + 1.2); }
  smp ? s.start(at, from) : s.start(at); if (dur) { g.gain.setValueAtTime(v, at + dur); g.gain.linearRampToValueAtTime(.0001, at + dur + .18); s.stop(at + dur + .2); }
  s.connect(g); if (!smp && !dur) s.stop(at + 1.3); return { stop() { try { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, ac.currentTime, .06); s.stop(ac.currentTime + .4); } catch {} } };
}
// Notes played on a USB piano, as sound: [{ m, v, a, z }], v from 0 to 1, a and z in seconds. Made all at once, not played.
async function bake(N, secs) {
  await load(); if (!smp) throw new Error('No piano sound'); const o = new OfflineAudioContext(1, Math.max(1, Math.ceil(secs * 48000)), 48000);
  for (const n of N) { const s = o.createBufferSource(), g = o.createGain(), [b, r] = sample('p', n.m), a = Math.max(0, n.a), z = Math.max(a + .05, n.z); s.buffer = b; s.playbackRate.value = r; g.gain.setValueAtTime(n.v, 0); g.gain.setValueAtTime(n.v, z); g.gain.linearRampToValueAtTime(.0001, z + .18); s.connect(g).connect(o.destination); s.start(a, b.from + (a - n.a) * r); s.stop(z + .2); }
  return (await o.startRendering()).getChannelData(0);
}
const strum = (fr, t = 0, dur = 0, hand, to) => { let n = 0; return fr.map((f, i) => f >= 0 && play(M.TUNING[i] + f, 'g', t + n++ * .028, .42, dur, hand, to)); }; // starts with the first string that sounds

// ---- Microphone ----
function yin(x, sr) {
  let e = 0; for (const v of x) e += v * v; if (e / x.length < 1e-5) return 0;
  const hi = Math.floor(sr / 60), lo = Math.floor(sr / 1500), W = x.length - hi, d = new Float32Array(hi + 1); let sum = 0;
  for (let t = 1; t <= hi; t++) { let s = 0; for (let i = 0; i < W; i += 2) { const q = x[i] - x[i + t]; s += q * q; } sum += s; d[t] = sum ? s * t / sum : 1; }
  for (let t = lo; t < hi; t++) if (d[t] < .14) { while (t + 1 < hi && d[t + 1] < d[t]) t++; const a = d[t - 1], b = d[t], c = d[t + 1], k = a + c - 2 * b; return sr / (t + (k ? (a - c) / (2 * k) : 0)); }
  return 0;
}
// Is each expected note present? Compares harmonics with the neighbouring semitones.
function present(x, sr, midis) {
  const n = x.length, w = (present.w && present.w.length === n) ? present.w : present.w = Float32Array.from({ length: n }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / n));
  const mag = f => { const k = 2 * Math.cos(2 * Math.PI * f / sr); let a = 0, b = 0; for (let i = 0; i < n; i++) { const c = x[i] * w[i] + k * a - b; b = a; a = c; } return Math.sqrt(Math.max(0, a * a + b * b - k * a * b)) / n * 4; };
  const fq = m => 440 * 2 ** ((m - 69) / 12);
  return midis.map(m => { const f = fq(m), l = f < 150 ? [3, 4, 5, 6, 7, 8] : f < 240 ? [2, 3, 4] : [1, 2, 3]; let sum = 0, votes = 0; for (const h of l) { if (f * h > sr / 2.2) continue; const a = mag(f * h); sum += a; if (a > .0004 && a > 1.6 * Math.max(mag(fq(m - 1) * h), mag(fq(m + 1) * h))) votes++; } return sum > .0022 && votes >= (l.length > 4 ? 3 : 2); });
}
let mic = null;
async function listen(cb, dev) { // dev: a certain input, such as the amp. That one is quiet, so it is turned up
  if (mic) mic(); if (!navigator.mediaDevices?.getUserMedia) throw new Error('nomic');
  ses('play-and-record'); audio();
  let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, latency: 0, ...(dev ? { deviceId: { exact: dev } } : {}) } }); } catch (e) { ses('playback'); throw e; }
  const src = ac.createMediaStreamSource(st), an = ac.createAnalyser(); an.fftSize = 8192; if (dev) { const g = ac.createGain(); g.gain.value = 8; src.connect(g).connect(an); } else src.connect(an); const x = new Float32Array(8192);
  const id = setInterval(() => { an.getFloatTimeDomainData(x); const tail = x.subarray(4096); let r = 0; for (let i = 6144; i < 8192; i++) r += x[i] * x[i]; cb({ hz: yin(tail, ac.sampleRate), rms: Math.sqrt(r / 2048), has: m => present(x, ac.sampleRate, m) }); }, 60);
  return mic = () => { clearInterval(id); st.getTracks().forEach(t => t.stop()); src.disconnect(); mic = null; ses('playback'); };
}
const unlisten = () => mic && mic();
return { audio, play, bake, strum, get tap() { return tap; }, /* everything the app plays, except clicks and recordings */ listen, unlisten, yin, present, script, bytes, get ac() { return ac; }, get out() { return out; }, get live() { return live; }, get ms() { return ac?.state === 'running' ? [ac.baseLatency || 0, ac.outputLatency].map(x => x == null ? null : x * 1000) : null; }, get delay() { return ac?.state === 'running' ? Math.round((ac.outputLatency || ac.baseLatency || 0) * 1000) : 0; }, warm: load };
})();

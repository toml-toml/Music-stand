// Sound: sampled piano and guitar, microphone listening, metronome engine.
window.Snd = (() => {
const M = window.Music, bufs = {}; let ac, out, smp = null;
const ses = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch {} };
function audio() {
  if (!ac) { ses('playback'); ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.connect(ac.destination); }
  if (ac.state !== 'running') ac.resume(); load(); return ac;
}
const scripts = {};
const script = u => scripts[u] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete scripts[u]; no(new Error('Could not load part of the app. Check your connection.')); }; document.head.append(s); });
const bytes = b => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
let ld; function load() { return ld ||= script('samples.js').then(() => { const S = window.SAMPLES, b = bytes(S.sf2); smp = { ...S, pcm: new Int16Array(b.buffer.slice(S.off, S.off + ((b.length - S.off) & ~1))) }; }).catch(() => { ld = null; }); }
function sample(kind, midi) {
  const m = smp.map[kind].reduce((a, b) => Math.abs(b[0] - midi) < Math.abs(a[0] - midi) ? b : a), id = kind + m[0];
  if (!bufs[id]) { const b = ac.createBuffer(1, m[2], smp.rate), d = b.getChannelData(0); for (let i = 0; i < m[2]; i++) d[i] = smp.pcm[m[1] + i] / 32768; bufs[id] = b; }
  return [bufs[id], 2 ** ((midi - m[0]) / 12)];
}
function play(midi, kind = 'p', t = 0, v = .6, dur = 0) {
  audio(); const at = ac.currentTime + t, g = ac.createGain(); g.gain.value = v; g.connect(out);
  let s; if (smp) { s = ac.createBufferSource(); const [b, r] = sample(kind, midi); s.buffer = b; s.playbackRate.value = r; }
  else { s = ac.createOscillator(); s.type = 'triangle'; s.frequency.value = 440 * 2 ** ((midi - 69) / 12); g.gain.setValueAtTime(v * .5, at); g.gain.exponentialRampToValueAtTime(.001, at + 1.2); }
  s.start(at); if (dur) { g.gain.setValueAtTime(v, at + dur); g.gain.linearRampToValueAtTime(.0001, at + dur + .18); s.stop(at + dur + .2); }
  s.connect(g); if (!smp && !dur) s.stop(at + 1.3); return { stop() { try { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, ac.currentTime, .06); s.stop(ac.currentTime + .4); } catch {} } };
}
const strum = (fr, t = 0, dur = 0) => fr.map((f, i) => f >= 0 && play(M.TUNING[i] + f, 'g', t + i * .028, .42, dur));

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
async function listen(cb) {
  if (mic) mic(); if (!navigator.mediaDevices?.getUserMedia) throw new Error('nomic');
  ses('play-and-record'); audio();
  let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { ses('playback'); throw e; }
  const src = ac.createMediaStreamSource(st), an = ac.createAnalyser(); an.fftSize = 8192; src.connect(an); const x = new Float32Array(8192);
  const id = setInterval(() => { an.getFloatTimeDomainData(x); const tail = x.subarray(4096); let r = 0; for (let i = 6144; i < 8192; i++) r += x[i] * x[i]; cb({ hz: yin(tail, ac.sampleRate), rms: Math.sqrt(r / 2048), has: m => present(x, ac.sampleRate, m) }); }, 60);
  return mic = () => { clearInterval(id); st.getTracks().forEach(t => t.stop()); src.disconnect(); mic = null; ses('playback'); };
}
const unlisten = () => mic && mic();
return { audio, play, strum, listen, unlisten, yin, present, script, bytes, get ac() { return ac; }, get out() { return out; }, warm: load };
})();

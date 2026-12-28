// Listening to an input exactly: a guitar amp or interface over USB, or any microphone. Loops, recordings and the tab writer all use this.
// Every sample is kept with the time it arrived, so what was played can be lined up with what was heard to within a few milliseconds.
const Rec = (() => {
  const KEEP = 100; let st = null, node = null, src = null, ring = null, last = 0, rate = 48000, opening = null, level = 0, noise = .004, quietT = 0, tape = null, gain = 1, top = 0; const users = new Set(), ears = new Set();
  const WORK = `registerProcessor('ms-rec', class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(1024); this.n = 0; } process(I) { const c = I[0], k = c.length; for (let i = 0; i < 128; i++) { if (!this.n) this.f = currentFrame + i; let v = 0; for (let j = 0; j < k; j++) v += c[j][i]; this.b[this.n++] = k ? v / k : 0; if (this.n === 1024) { this.port.postMessage([this.f, this.b]); this.n = 0; } } return true; } });`;
  const nudge = () => ls.get('recnudge', 0), inLag = () => (st?.getAudioTracks()[0]?.getSettings?.().latency || .01) + nudge() / 1000;
  // Boost, in decibels, is kept for each input: an amp's USB can be very quiet when a microphone is not
  const idOf = s => s?.getAudioTracks()[0]?.getSettings?.().deviceId || 'default', boostOf = s => ls.get('recboost', {})[idOf(s)] || 0, times = db => 10 ** (db / 20), soft = v => { const a = Math.abs(v); return a < .8 ? v : Math.sign(v) * (.8 + .19 * Math.tanh((a - .8) / .19)); }; // loud peaks bend instead of cracking
  function setBoost(db) { if (!st) return; db = Math.max(0, Math.min(40, Math.round(db))); ls.set('recboost', { ...ls.get('recboost', {}), [idOf(st)]: db }); gain = times(db); noise = .004; }
  const AMP = /mustang|fender/i, called = l => AMP.test(l) ? `Guitar Amp (${(l.match(/\(([^()]*(?:mustang|fender)[^()]*)\)/i) || [, l])[1]})` : l; // Windows calls the amp “Internal AUX Jack”
  const why = e => /NotAllowed|Permission|denied/i.test(e?.name + e?.message) ? 'The browser is blocking the microphone. Allow it for this site, then try again.' : /NotFound|Overconstrained/i.test(e?.name) ? 'No microphone or guitar input found. Plug it in and try again.' : /NotReadable/i.test(e?.name) ? 'Another app is using that input. Close it and try again.' : 'This browser can’t record here.';
  const sound = (id, more = {}) => ({ echoCancellation: false, noiseSuppression: false, autoGainControl: false, latency: 0, ...(id ? { deviceId: { exact: id } } : {}), ...more });
  async function stream(video, want = ls.get('mic', '')) { // the chosen input, or the usual one when it isn't plugged in
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('none'); const id = want, get = a => navigator.mediaDevices.getUserMedia({ audio: a, ...(video ? { video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } } : {}) });
    if (!id) { const s = await get(sound('')), a = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).find(d => d.kind === 'audioinput' && AMP.test(d.label)); if (!a || idOf(s) === a.deviceId) return s; s.getTracks().forEach(t => t.stop()); try { const x = await get(sound(a.deviceId)); ls.set('mic', a.deviceId); return x; } catch { return get(sound('')); } } // nothing chosen yet: a plugged-in amp is the likely one
    try { return await get(sound(id)); } catch (e) { if (!id || !/Overconstrained|NotFound/.test(e.name)) throw e; return get(sound('')); }
  }
  async function film(id) { // camera and sound, with the boost added to the sound
    const s = id === null ? await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } }) : await stream(true, id), db = boostOf(s); s.end = () => s.getTracks().forEach(t => t.stop()); if (!db || id === null) return s; const c = Snd.audio(), a = c.createMediaStreamSource(s), g = c.createGain(), w = c.createWaveShaper(), d = c.createMediaStreamDestination(); g.gain.value = times(db) / 4; w.curve = Float32Array.from({ length: 4097 }, (_, i) => soft((i - 2048) / 512)); a.connect(g).connect(w).connect(d);
    const o = new MediaStream([...s.getVideoTracks(), ...d.stream.getAudioTracks()]); o.end = () => { s.end(); a.disconnect(); }; return o;
  }
  async function ear(ac, cb) { // a node that hands over what flows into it, with the exact moment of each piece
    let n; if (ac.audioWorklet && window.AudioWorkletNode) { await (ear.ok ||= (async () => { const u = URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' })); try { await ac.audioWorklet.addModule(u); } finally { URL.revokeObjectURL(u); } })().catch(e => { ear.ok = null; throw e; })); n = new AudioWorkletNode(ac, 'ms-rec', { numberOfOutputs: 1 }); n.port.onmessage = e => cb(e.data[0], e.data[1]); }
    else { n = ac.createScriptProcessor(2048, 1, 1); n.onaudioprocess = e => cb(Math.round((e.playbackTime - 4096 / ac.sampleRate) * ac.sampleRate), new Float32Array(e.inputBuffer.getChannelData(0))); }
    const mute = ac.createGain(); mute.gain.value = 0; n.connect(mute).connect(ac.destination); return n;
  }
  // One of several things being recorded at once: an input, or a sound the app makes. All are stamped by the same clock, so they can't drift apart.
  const lines = new Set(), short = l => called(l).replace(/^Default - /, '').replace(/\s*\(.*$/, '').trim() || 'Take';
  async function line({ id, from, raw, soft: gentle }) {
    const ac = Snd.audio(), L = { app: !!from, rate: ac.sampleRate, tape: [], f: null }; lines.add(L); let s = null, src = from, n = null, g = 1;
    L.end = () => { if (!lines.delete(L)) return; s?.getTracks().forEach(t => t.stop()); try { if (n) { src.disconnect(n); n.disconnect(); if (n.port) n.port.onmessage = null; } } catch {} if (!st && !lines.size) try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} };
    try { if (!from) { if (!gentle) Snd.unlisten(); try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch {} s = await stream(false, id); g = raw ? 1 : times(boostOf(s)); src = ac.createMediaStreamSource(s); L.name = short(s.getAudioTracks()[0]?.label || ''); L.lag = (s.getAudioTracks()[0]?.getSettings?.().latency || .01) + nudge() / 1000; }
      n = await ear(ac, (f, x) => { L.f ??= f; for (let i = 0; i < x.length; i++) x[i] = soft(x[i] * g); L.tape.push(pcm(x)); }); src.connect(n); return L; } catch (e) { L.end(); throw e; }
  }
  // Inputs that can be ticked, and which of them is the usual one. Without permission they have no names yet, so there is just one.
  async function inputs() {
    const A = (await navigator.mediaDevices?.enumerateDevices().catch(() => []) || []).filter(d => d.kind === 'audioinput'), named = A.some(d => d.label), real = A.filter(d => !/^(default|communications)$/.test(d.deviceId)), L = real.length ? real : A; if (!named) return { L: [{ id: '', name: 'Microphone or Guitar' }], usual: '' };
    const m = ls.get('mic', ''), def = A.find(d => d.deviceId === 'default'), u = L.find(d => d.deviceId === m) || (m ? null : L.find(d => AMP.test(d.label))) || L.find(d => def?.groupId && d.groupId === def.groupId) || L[0]; return { L: L.map((d, i) => ({ id: d.deviceId, name: called(d.label) || 'Input ' + (i + 1) })), usual: u.deviceId };
  }
  async function open(who) {
    users.add(who); if (st) return; return opening ||= (async () => {
      Snd.unlisten(); try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch {} const ac = Snd.audio(); st = await stream(); gain = times(boostOf(st)); rate = ac.sampleRate; ring = new Float32Array(rate * KEEP); last = 0; noise = .004; quietT = 0; src = ac.createMediaStreamSource(st);
      node = await ear(ac, block); src.connect(node); if (!users.size) shut(); // left before it was ready
    })().catch(e => { users.delete(who); shut(); throw e; }).finally(() => { opening = null; });
  }
  function shut() { st?.getTracks().forEach(t => t.stop()); try { src?.disconnect(); node?.disconnect(); if (node?.port) node.port.onmessage = null; } catch {} st = node = src = ring = null; level = 0; if (!lines.size) try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} }
  function close(who) { users.delete(who); if (!users.size && !opening) shut(); }
  function block(f, x) {
    if (!ring) return; const n = ring.length; let p = 0; for (let i = 0; i < x.length; i++) { const r = Math.abs(x[i]); if (r > top) top = r; if (gain !== 1) x[i] = soft(x[i] * gain); ring[(f + i) % n] = x[i]; const a = Math.abs(x[i]); if (a > p) p = a; } last = f + x.length; level = Math.max(p, level * .85); if (tape) { tape.f ??= f; tape.push(pcm(x)); }
    const bar = Math.max(.012, noise * 5); if (p > bar) { if (last - quietT > 0) { let i = 0; while (i < x.length && Math.abs(x[i]) < bar * .5) i++; const at = (f + i) / rate - .006, late = Snd.ac.currentTime - at + inLag(); for (const fn of ears) fn(late); } } else noise += (p - noise) * (p < noise ? .3 : .03);
  }
  function grab(at, secs) { const n = Math.max(1, Math.round(secs * rate)), o = new Float32Array(n), a = Math.round(at * rate); if (!ring) return o; const from = Math.max(0, last - ring.length); for (let i = 0; i < n; i++) { const f = a + i; if (f >= from && f < last) o[i] = ring[f % ring.length]; } return o; }
  const pcm = x => { const o = new Int16Array(x.length); for (let i = 0; i < x.length; i++) o[i] = Math.max(-1, Math.min(1, x[i])) * 32767; return o; };
  const buffer = (x, r) => { const b = Snd.audio().createBuffer(1, Math.max(1, x.length), r), d = b.getChannelData(0); if (x instanceof Int16Array) for (let i = 0; i < x.length; i++) d[i] = x[i] / 32768; else d.set(x); return b; };
  // Choosing the input: the amp's USB, an interface, a microphone. Names only show once the browser has been allowed to listen.
  async function picker(E, hint = '') {
    const L = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter(d => d.kind === 'audioinput' && d.deviceId !== 'communications'), now = st?.getAudioTracks()[0]?.getSettings?.().deviceId || ls.get('mic', ''); if (!E.isConnected) return;
    E.innerHTML = `<div class="list pl2" style="margin-top:12px"><label class="r"><span class="grow">Input</span><select class="rin">${L.map((d, i) => `<option value="${esc(d.deviceId)}" ${d.deviceId === now ? 'selected' : ''}>${esc(called(d.label) || 'Input ' + (i + 1))}</option>`).join('')}</select></label><div class="r"><span class="grow">Level</span><span class="gv rlv" style="margin:0"><i></i></span></div><div class="r"><span class="grow">Boost<br><button class="txt rba">Set It for Me</button></span><span class="st2"><button class="rb1" aria-label="Less boost">−</button><b class="rbv"></b><button class="rb2" aria-label="More boost">+</button></span></div><div class="r"><span class="grow">Timing<br><span class="mute sm">Raise it if recordings play back late</span></span><span class="st2"><button class="rn1" aria-label="Earlier">−</button><b class="rnv">${nudge()} ms</b><button class="rn2" aria-label="Later">+</button></span></div></div>${hint ? `<p class="mute sm">${esc(hint)}</p>` : ''}`;
    E.querySelector('.rin').onchange = async e => { ls.set('mic', e.target.value); const who = [...users]; shut(); try { for (const w of who) await open(w); } catch (x) { toast(why(x)); } tell(); }; const nd = d => { ls.set('recnudge', Math.max(-200, Math.min(300, nudge() + d))); E.querySelector('.rnv').textContent = nudge() + ' ms'; }; E.querySelector('.rn1').onclick = () => nd(-5); E.querySelector('.rn2').onclick = () => nd(5);
    const tell = () => { const b = E.querySelector('.rbv'); if (b) b.textContent = `${boostOf(st)} dB`; }, auto = E.querySelector('.rba'), need = f => () => { if (st) f(); else toast('Allow the microphone first'); }; tell(); E.querySelector('.rb1').onclick = need(() => { setBoost(boostOf(st) - 3); tell(); }); E.querySelector('.rb2').onclick = need(() => { setBoost(boostOf(st) + 3); tell(); });
    auto.onclick = need(async () => { auto.disabled = true; top = 0; for (let s = 5; s && auto.isConnected; s--) { auto.textContent = `Play your loudest… ${s}`; await new Promise(k => setTimeout(k, 1000)); } if (!auto.isConnected || !st) return; auto.disabled = false; auto.textContent = 'Set It for Me'; if (top < .0015) return toast('Nothing was heard. Check the input'); setBoost(20 * Math.log10(.6 / top)); tell(); toast('Level set'); });
    const bar = E.querySelector('.rlv i'), id = setInterval(() => { if (!bar.isConnected) { clearInterval(id); return; } bar.style.width = Math.min(100, Math.sqrt(level) * 100) + '%'; }, 60);
  }
  // Leaving the page lets go of the input, so the browser's recording light never stays on
  setInterval(() => { if (users.has('loops') && !$('lsi') && Loops.src === 'mic' && !(Gear.LP.kind && Loops.on)) Loops.source('pads'); }, 1000);
  return { open, close, stream, film, line, inputs, short, called, setBoost, get boost() { return boostOf(st); }, grab, pcm, buffer, picker, why, sound, on: f => ears.add(f), tape(on) { const t = tape; tape = on ? [] : null; return t; }, get lag() { return inLag(); }, get level() { return level; }, get live() { return !!st; }, get rate() { return rate; }, get last() { return last; }, get name() { return called(st?.getAudioTracks()[0]?.label || ''); } };
})();

// A count-in and a click on the sound clock, for playing something in time. t0 is when beat 1 of bar 1 sounds.
const Count = {
  start({ bpm: b, bar = 4, click = true, bars = 1, beat }) {
    const ac = Snd.audio(), d = 60 / b, first = ac.currentTime + .25, t0 = first + bars * bar * d; let k = 0; const say = (n, t) => setTimeout(() => { if (id) beat?.(n); }, Math.max(0, (t + (ac.outputLatency || ac.baseLatency || 0) - ac.currentTime) * 1000));
    let id = setInterval(run, 25); function run() { while (first + k * d < ac.currentTime + .15) { const t = first + k * d, n = k - bars * bar; if (n < 0 || click) tick(t, k % bar ? 1 : 2); say(n, t); k++; } } run();
    return { t0, d, now: (late = 0) => (ac.currentTime - (ac.outputLatency || ac.baseLatency || 0) - late - t0) / d, stop() { clearInterval(id); id = 0; } };
  }
};

// Tempo lookup. First Spotify's own figure for the recording, then the open AcousticBrainz database, then a listen to the song's short public preview, worked out on this device. Leaves it blank if unsure.
const Tempo = (() => {
  const wait = t => new Promise(r => setTimeout(r, t)), DAY = 864e5, N = Art.norm, clean = s => String(s || '').replace(/["\\]/g, ' ').trim();
  const sealed = Art.sealed;
  const json = async (url, seal) => { try { const r = await fetch(url); if (r.ok) return await r.json(); throw new Error(r.status); } catch (e) { if (!seal) throw e; return sealed(url); } };

  // ---- Working out a tempo from sound
  function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } for (let l = 2; l <= n; l <<= 1) { const a = -2 * Math.PI / l, wr = Math.cos(a), wi = Math.sin(a), h = l >> 1; for (let i = 0; i < n; i += l) { let cr = 1, ci = 0; for (let k = 0; k < h; k++) { const p = i + k, q = p + h, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } }
  function listen(x, sr) { // returns {bpm, sure}
    const W = 1024, H = Math.round(sr / 86), F = Math.floor((x.length - W) / H); if (F < 400) return null; const fps = sr / H, win = Float32Array.from({ length: W }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / W)), B = 26, ed = Array.from({ length: B + 1 }, (_, i) => Math.max(1, Math.round(40 * (sr / 2.2 / 40) ** (i / B) / sr * W))); let on = new Float32Array(F), pr = new Float32Array(B); const re = new Float32Array(W), im = new Float32Array(W);
    for (let f = 0; f < F; f++) { for (let i = 0; i < W; i++) { re[i] = x[f * H + i] * win[i]; im[i] = 0; } fft(re, im); let s = 0; for (let b = 0; b < B; b++) { let e = 0; const z = Math.max(ed[b] + 1, ed[b + 1]); for (let k = ed[b]; k < z; k++) e += Math.hypot(re[k], im[k]); const v = Math.log1p(e / (z - ed[b]) * 12); if (f) s += Math.max(0, v - pr[b]); pr[b] = v; } on[f] = s; }
    const R = Math.round(fps * .35), o2 = new Float32Array(F); let acc = 0; for (let i = 0; i < Math.min(F, R); i++) acc += on[i]; for (let i = 0; i < F; i++) { const a = i - R - 1, b = i + R; if (b < F && i) acc += on[b]; if (a >= 0) acc -= on[a]; o2[i] = Math.max(0, on[i] - acc / (Math.min(F - 1, b) - Math.max(0, a + 1) + 1)); } on = o2;
    const L = Math.min(F - 200, Math.round(fps * 14)), ac = new Float32Array(L + 2); for (let l = 0; l <= L; l++) { let s = 0; for (let i = 0; i + l < F; i++) s += on[i] * on[i + l]; ac[l] = s / (F - l); } const mean = on.reduce((a, b) => a + b, 0) / F, z = ac[0] - mean * mean; if (!(z > 0)) return null; for (let l = 0; l <= L; l++) ac[l] = (ac[l] - mean * mean) / z;
    const at = l => { const i = Math.floor(l), f = l - i; return i + 1 <= L ? ac[i] * (1 - f) + ac[i + 1] * f : 0; }, peak = l => Math.max(at(l - .7), at(l), at(l + .7)); let best = null; for (let b = 52; b <= 200; b += .25) { const l = fps * 60 / b, s = (peak(l) + .8 * peak(2 * l) + .5 * peak(3 * l) + .9 * peak(4 * l) + .5 * peak(8 * l)) / 3.7 * Math.exp(-.5 * (Math.log2(b / 108) / .62) ** 2); if (!best || s > best[0]) best = [s, b]; }
    const bar = b => { const l = fps * 60 / b; return peak(2 * l) + peak(4 * l) + peak(8 * l); }; if (best[1] * 1.5 <= 170 && bar(best[1] * 1.5) >= bar(best[1]) * .97 && peak(fps * 40 / best[1]) >= peak(fps * 60 / best[1]) * .75) best[1] *= 1.5; // three quick notes can pass for one slow beat
    let fine = best[1], fs = -1; for (let b = best[1] * .975; b <= best[1] * 1.025; b += .04) { let s = 0, n = 0; for (let k = 4; k <= 24; k += 4) { const l = fps * 60 / b * k; if (l < L) { s += at(l) * k; n += k; } } if (n && s / n > fs) { fs = s / n; fine = b; } } return { bpm: fine, sure: best[0] };
  }
  async function preview(s, K) { // Apple's 30 seconds of it, else Deezer's
    const t = Art.tidyT(s.title), j = await json(`https://itunes.apple.com/search?term=${encodeURIComponent(clean(s.artist) + ' ' + clean(t))}&media=music&entity=song&limit=25`, true).catch(e => { if (K?.prev) return {}; throw e; }), odd = /\b(live|remix|acoustic|karaoke|instrumental|cover|sped|slowed|demo|version|mix|edit)\b/i, L = (j.results || []).filter(r => { const a = N(r.artistName), b = N(s.artist), x = N(Art.tidyT(r.trackName)); return r.previewUrl && (a === b || b.length > 3 && a.includes(b)) && (x === N(t) || x.startsWith(N(t)) && N(t).length > 4); }).sort((a, b) => odd.test(a.trackName + a.collectionName) - odd.test(b.trackName + b.collectionName)); const u = L[0]?.previewUrl || K?.prev; if (!u) return null;
    const r = await fetch(u); if (!r.ok) return null; const buf = await r.arrayBuffer(); let c; try { c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 22050, 22050); } catch { c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 44100, 44100); }
    const a = await new Promise((ok, no) => c.decodeAudioData(buf, ok, no)), x = new Float32Array(a.length); for (let k = 0; k < a.numberOfChannels; k++) { const d = a.getChannelData(k); for (let i = 0; i < x.length; i++) x[i] += d[i] / a.numberOfChannels; } await wait(0); const g = listen(x, a.sampleRate); return g && g.sure > .13 ? g.bpm : null;
  }
  const fold = b => { while (b < 70) b *= 2; while (b >= 140) b /= 2; return b; };
  async function known(s) { // tempos other people's copies of this recording were measured at; the most common one wins
    const ids = await Art.recs(s); if (!ids.length) return null; const j = await json(`https://acousticbrainz.org/api/v1/low-level?recording_ids=${ids.slice(0, 20).join(';')}&features=rhythm.bpm`), V = []; for (const k in j) if (k !== 'mbid_mapping') for (const i in j[k]) { const b = j[k][i]?.rhythm?.bpm; if (b > 30 && b < 260) V.push(b); } if (!V.length) return null;
    const near = V.map(v => V.filter(w => Math.abs(fold(w) / fold(v) - 1) < .025)), top = near.sort((a, b) => b.length - a.length)[0]; if (top.length < Math.max(1, V.length * .4)) return null; top.sort((a, b) => a - b); return { bpm: top[top.length >> 1], n: top.length };
  }
  const agree = (a, b) => { const r = fold(a) / fold(b); return Math.abs(r - 1) < .035 || Math.abs(r - 2) < .07 || Math.abs(r - .5) < .018; };
  async function find(s) {
    let miss = false; const tr = async f => { try { return await f(); } catch { miss = true; return null; } }, K = await tr(() => Art.link(s)), V = K?.bpm || []; let r = null;
    if (V.length) { const near = V.map(v => V.filter(w => agree(v, w))).sort((a, b) => b.length - a.length)[0].sort((a, b) => a - b); r = { bpm: near[(near.length - 1) >> 1], n: near.length }; if (V.length === near.length) return r.bpm; }
    const a = await tr(() => known(s)); if (r && a) { if (agree(r.bpm, a.bpm)) return r.bpm; } else if (a?.n > 1) return a.bpm;
    const p = await tr(() => preview(s, K)); if (r) return p && a && agree(p, a.bpm) ? a.bpm : r.bpm; if (p && a) return agree(p, a.bpm) ? a.bpm : p; if (p || a) return p || a.bpm; if (miss) throw new Error('tempo busy'); return null;
  }

  const since = ls.get('tlib') || (ls.set('tlib', Date.now()), Date.now()); // songs that came up empty before this bigger library was added get another try
  let busy = false, again = false; const need = s => s && !(+s.tempo > 0) && !s.id.startsWith('st-') && s.kind !== 'score' && Art.real(s.artist) && s.title && (!s.bt || s.bt < since || Date.now() - s.bt > 30 * DAY), on = () => !hosted && navigator.onLine !== false && ls.get('tempo', true);
  async function sweep() {
    if (busy) { again = true; return; } if (!on()) return; busy = true; again = false; let late = false;
    for (const q of Store.songs().filter(need).sort((a, b) => Store.addedOf(b) - Store.addedOf(a))) { if (!on()) break; const s = Store.get(q.id); if (!need(s)) continue; let b = null; try { b = await find(s); } catch { late = true; continue; }
      const f = Store.get(s.id); if (!need(f) || f.title !== s.title || f.artist !== s.artist) continue; if (b > 150) b /= 2; else if (b < 56) b *= 2; /* the count people actually play to */ const n = b ? { ...f, tempo: Math.round(b) } : { ...f, bt: Date.now() }; if (cur?.id === n.id) { cur = n; if (b && !mt) setBpm(n.tempo); } Store.save(n); if (b) dispatchEvent(new Event('artwork')); await wait(400); }
    busy = false; if (again) sweep(); else if (late) setTimeout(sweep, sweep.d = Math.min(36e5, (sweep.d || 3e4) * 2)); else sweep.d = 0;
  }
  addEventListener('online', () => sweep()); return { sweep, listen, find };
})();

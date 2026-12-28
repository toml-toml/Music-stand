// Scores that play (alphaTab, MPL-2.0), a mode that waits for the right note, and PDF or photo pages (pdf.js, Apache-2.0).
let api = null, run = 0, hand = 'both', waiting = null, builder = false, KB = null;
const barBoxes = () => (api?.boundsLookup?.staffSystems || []).flatMap(s => s.bars.map(b => ({ i: b.index, x: b.visualBounds.x, w: b.visualBounds.w, y: b.visualBounds.y, h: b.visualBounds.h })));
const noteName = (m, fl) => Mu.name(m, fl).replace('#', '♯').replace(/b$/, '♭');
const SW = {}; // per-song practice state
// Scores play from an audio worklet, off the main thread. It is checked first; where it can't load, the older way still plays.
async function workletFile() { if (hosted || !window.isSecureContext || !window.AudioWorkletNode) return ''; let u = ''; try { u = URL.createObjectURL(new Blob([await (await fetch('alphatab.js')).text()], { type: 'text/javascript' })); await new OfflineAudioContext(1, 128, 44100).audioWorklet.addModule(u); return u; } catch { if (u) URL.revokeObjectURL(u); return ''; } }
let eng = null, gm = false, snd = null, pt = 0;
// The engine is built once, off screen, soon after the app opens. Notes draw first; sound loads behind them.
function engine() {
  return eng ||= Promise.all(['alphatab.js', 'bravura.js'].map(Snd.script)).then(workletFile).then(file => {
    const A = window.alphaTab, a = api = new A.AlphaTabApi($('score'), { core: { ...(file ? { scriptFile: file } : {}), useWorkers: false, engine: 'svg', smuflFontSources: new Map([[A.FontFileFormat.Woff2, window.BRAVURA]]) }, display: { scale: 1, staveProfile: A.StaveProfile.Default }, notation: { elements: new Map(['ScoreTitle', 'ScoreSubTitle', 'ScoreArtist', 'ScoreAlbum', 'ScoreWords', 'ScoreMusic', 'ScoreWordsAndMusic'].map(k => [A.NotationElement[k], false])) }, player: { playerMode: A.PlayerMode.EnabledSynthesizer, scrollElement: $('sv'), scrollOffsetY: -90, outputMode: file ? A.PlayerOutputMode.WebAudioAudioWorklets : A.PlayerOutputMode.WebAudioScriptProcessor, soundFont: null } });
    a.error.on(x => { console.error(x); SW.fail?.(); }); a.scoreLoaded.on(s => SW.loaded?.(s)); a.postRenderFinished.on(() => SW.drawn?.()); a.playerReady.on(() => { if (snd === true) ready(); });
    a.playerStateChanged.on(s => { const b = $('t1'), q = $('lpl'); if (q) { q.innerHTML = ic(s.state === 1 ? 'pause' : 'play'); q.setAttribute('aria-label', s.state === 1 ? 'Pause' : 'Play the loop'); } if (!b || $('sv').classList.contains('off') || b.disabled) return; const on = s.state === 1; b.innerHTML = ic(on ? 'pause' : 'play'); b.classList.toggle('on', on); document.body.classList.toggle('quiet', on || !!waiting); if (on) awake(); else if (KB && !waiting) KB.light({}); });
    a.activeBeatsChanged.on(e => { if (!KB || waiting || $('kbd').hidden) return; const m = {}; e.activeBeats.forEach(b => { if (b.voice.bar.staff.track.index === a._t && heardHand(b.voice.bar.staff.index)) b.notes.forEach(n => m[n.realValue] = b.voice.bar.staff.index ? 'lh2' : 'rh'); }); KB.light(m); });
    a.playerPositionChanged.on(e => { if (builder && a.isLooping && a.playerState === 1 && e.currentTick < pt - 400 && a.playbackSpeed < 1) SW.speed(.05); pt = e.currentTick; });
    return a;
  }).catch(e => { eng = null; throw e; });
}
// Piano and guitar use recorded samples. The full sound bank is only fetched for other instruments, drums and the click.
async function sound(all) {
  if (snd && (!all || gm)) return; snd = snd || 'loading'; await Promise.all(['samples.js', ...(all ? ['soundfont.js'] : [])].map(Snd.script)); if (all && !gm) { gm = true; api.loadSoundFont(Snd.bytes(window.SOUNDFONT), false); api.loadSoundFont(Snd.bytes(window.SAMPLES.sf2), true); } else if (snd !== true) api.loadSoundFont(Snd.bytes(window.SAMPLES.sf2), false); snd = true; if (api.isReadyForPlayback) ready();
}
const ready = () => { const b = $('t1'); if (cur?.kind === 'score' && b && b.disabled && SW.score) { b.disabled = false; b.style.opacity = ''; } };
const needsAll = s => s.tracks.some(t => t.isPercussion || t.playbackInfo.primaryChannel === 9 || ![0, 1, 24, 25].includes(t.playbackInfo.program));
async function warm() { try { const a = await engine(); if (!cur) a.tex(`\\title "Warm up" \\tempo 90 .
\\track "Piano" \\staff{score} \\tuning piano \\instrument acousticgrandpiano \\clef G2 \\ts 4 4
c4.4 d4 e4.8 f4 g4.4
\\staff{score} \\tuning piano \\clef F4
(c3 e3 g3).1`); // draw a bar out of sight so the first real one is quick
    } catch (e) { console.error(e); } }
async function scoreView() {
  const my = ++run, P = sec === 'p', pl = $('sv'); hand = 'both'; builder = false; pt = 0; SW.score = null; SW.moved = false; $('play').hidden = true; $('score').style.opacity = 0; $('sh').innerHTML = head(cur, [cur.level && `<span>Level <b>${cur.level}</b></span>`, cur.tempo && `<span>Tempo <b>${esc(cur.tempo)}</b></span>`].filter(Boolean).join('')); pl.classList.remove('off'); pl.scrollTop = 0; KB = null; LP = null; loopPick(false);
  leave = () => { if (LP) loopSave(); LP = null; loopPick(false); drawLoop(); run++; scroll(false); stopWait(); try { api?.stop(); } catch {} SW.score = null; pl.classList.add('off'); if (lock) { lock.release().catch(() => {}); lock = null; } };
  const T = $('tools'); T.hidden = false; T.className = 'glass'; T.style.bottom = '';
  T.innerHTML = `<span id="lp" class="keep" hidden></span><span id="tp" class="keep" hidden><button id="t1" disabled aria-label="Play" style="opacity:.4;padding:0">${ic('play')}</button><button id="t0" aria-label="Back to start" style="padding:0">${ic('rew')}</button><button id="t4" aria-label="Slower">−</button><span class="lbl" id="t5">100%</span><button id="t6" aria-label="Faster">+</button><button id="tx" aria-label="Close playback" style="padding:0">${ic('x', 20)}</button></span><span id="rd" class="keep"><button id="s1">${scr()}</button><button id="s2" hidden aria-label="Slower">−</button><span class="lbl" id="s3" hidden></span><button id="s4" hidden aria-label="Faster">+</button></span>${P ? `<span class="sp"></span><button id="t2" aria-label="Wait for Me">Wait<span class="lng">&nbsp;for Me</span></button><button id="t3" hidden>Both<span class="lng">&nbsp;Hands</span></button>` : ''}<button id="lo" aria-label="Loop bars">${ic('loop')}<span>Loop</span></button><span class="sp"></span>${Ink.btn()}<button id="t7" aria-label="Options" style="padding:0">${ic('more')}</button>`;
  const auto = on => { scroll(on); $('s1').classList.toggle('on', on); $('s1').innerHTML = on ? ic('check') : scr(); ['s2', 's3', 's4'].forEach(i => $(i).hidden = !on); $('s3').textContent = 'Speed ' + (cur.speed || 8); }, sp = d => { patch({ speed: Math.max(1, Math.min(40, (cur.speed || 8) + d)) }); $('s3').textContent = 'Speed ' + cur.speed; }; SW.auto = auto;
  $('lo').onclick = () => { if (!SW.score) return; const l = cur.loop, n = SW.score.masterBars.length; l && l[1] <= n ? loopOn(l[0], l[1], l[2]) : loopPick(true); };
  $('s1').onclick = () => auto(!sc); $('s2').onclick = () => sp(-1); $('s4').onclick = () => sp(1);
  SW.load = async () => { Snd.audio(); await sound(needsAll(api.score) || api.metronomeVolume > 0 || api.countInVolume > 0); if (api.isReadyForPlayback) ready(); for (let i = 0; i < 400 && $('t1')?.disabled; i++) await new Promise(r => setTimeout(r, 50)); return !!$('t1') && !$('t1').disabled; };
  SW.listen = async on => { if (LP) loopOff(); $('tp').hidden = !on; $('rd').hidden = on; if (!on) { try { api.stop(); } catch {} return; } auto(false); stopWait(); if (await SW.load() && !$('tp').hidden) api.playPause(); }; $('tx').onclick = () => SW.listen(false);
  const lay = scoreView.lay = () => { const k = P && KB && (ls.get('kbd2', false) || SW.keys); $('kbd').hidden = !k; T.style.bottom = k ? $('kbd').offsetHeight + 10 + 'px' : ''; const c = $('cue'); if (c) c.style.bottom = T.offsetHeight + (k ? $('kbd').offsetHeight + 20 : 26) + 'px'; }; SW.keys = false;
  SW.speed = d => { if (!api) return; api.playbackSpeed = Math.max(.25, Math.min(1.5, Math.round((api.playbackSpeed + d) * 20) / 20)); $('t5').textContent = Math.round(api.playbackSpeed * 100) + '%'; loopLbl(); };
  const err = t => { if (my !== run) return; pl.classList.add('off'); $('play').hidden = false; $('play').innerHTML = `<div class="sheet"><p>${esc(t)}</p></div>`; T.hidden = true; };
  SW.fail = () => { if (my === run && !SW.score) err('This file could not be read. Guitar Pro 3 to 8 and MusicXML (.xml, .musicxml, .mxl) files work.'); };
  SW.drawn = () => { if (my === run && SW.score) { $('score').style.opacity = 1; drawLoop(); Ink.paint(); } };
  SW.loaded = s => {
    if (my !== run) return; const a = api; SW.score = s; if (!cur.artist && s.artist) { patch({ artist: s.artist.trim() }); $('sh').innerHTML = head(cur, ''); Art.sweep(); } a._t = 0; a._solo = false; if ($('t3')) $('t3').hidden = s.tracks[0].staves.length < 2; if (P && ls.get('names', false)) names(true, false); if (s.tempo) setBpm(s.tempo);
    if (P) { let lo = 127, hi = 0; each(s, 'both', b => b.notes.forEach(n => { lo = Math.min(lo, n.realValue); hi = Math.max(hi, n.realValue); })); if (hi) { lo = Math.min(lo, 57); hi = Math.max(hi, lo + 23, 72); } else { lo = 48; hi = 83; } $('kbd').innerHTML = '<div id="kk"></div>'; KB = kb($('kk'), { lo, hi, h: Math.min(150, innerHeight * .18), on: m => waitKey(m) }); lay(); }
    if (!cur.fp && !cur.tex) { const N = []; each(s, 'r', b => { if (N.length < 48 && b.notes.length) N.push(Math.max(...b.notes.map(n => n.realValue))); }); if (N.length > 1) { patch({ fp: N }); hue(Art.print(cur).hue); $('sh').innerHTML = head(cur, ''); } }
    if (!SW.moved) { SW.moved = true; const top = () => { if (api.playerState !== 1 && !waiting && !sc) pl.scrollTop = 0; }; top(); setTimeout(top, 90); setTimeout(top, 300); }
  };
  $('t4').onclick = () => SW.speed(-.05); $('t6').onclick = () => SW.speed(.05); $('t0').onclick = () => { stopWait(); api?.stop(); pl.scrollTo({ top: 0, behavior: 'smooth' }); }; $('t7').onclick = e => options(e.currentTarget, P, lay);
  $('t1').onclick = () => { stopWait(); Snd.audio(); api.playPause(); };
  if (P) { $('t2').onclick = () => waiting ? stopWait() : startWait(); $('t3').onclick = e => pop(e.currentTarget, [['both', 'Both Hands'], ['r', 'Right Hand'], ['l', 'Left Hand']].map(([v, l]) => `<button class="li" data-h="${v}"><span style="width:20px;display:flex;color:var(--ac)">${v === hand ? ic('check', 20) : ''}</span>${l}</button>`).join(''), p => p.onclick = e => { const b = e.target.closest('[data-h]'); if (b) { hand = b.dataset.h; $('t3').innerHTML = { both: 'Both', r: 'Right', l: 'Left' }[hand] + `<span class="lng">&nbsp;${hand === 'both' ? 'Hands' : 'Hand'}</span>`; unpop(); remidi(); if (waiting) { stopWait(); startWait(); } } }, 1); }
  try {
    const f = cur.tex ? null : Store.fileFor(cur), a = await engine(), data = f && await f; if (my !== run) return;
    a.isLooping = false; a.playbackRange = null; a.playbackSpeed = 1; a.metronomeVolume = 0; a.countInVolume = 0; a.settings.display.scale = ls.get('zoom', P ? 1.25 : 1.05); a.settings.display.staveProfile = alphaTab.StaveProfile[P ? 'Score' : ls.get('stave', 'Default')]; a.updateSettings();
    a.settings.notation.elements.set(alphaTab.NotationElement.EffectLetRing, !cur.tab); a.settings.notation.elements.set(alphaTab.NotationElement.GuitarTuning, !cur.tab || !!cur.tab.tun);
    if (cur.tex) a.tex(cur.tex); else a.load(Snd.bytes(data));
  } catch (e) { console.error(e); err(e.message); }
}
const heardHand = i => hand === 'both' || (hand === 'r') === (i === 0);
function each(s, h, fn) { const t = s.tracks[api?._t || 0]; t.staves.forEach((st, i) => { if (h === 'both' || (h === 'r') === (i === 0) || t.staves.length < 2) st.bars.forEach(b => b.voices.forEach(v => v.beats.forEach(x => fn(x, i)))); }); }
// Rebuild playback without the hand being practiced: its notes are lifted out only while the MIDI is made.
function remidi() { if (!api?.score) return; const was = api.tickPosition, keep = []; if (hand !== 'both') each(api.score, hand === 'r' ? 'l' : 'r', b => { keep.push([b, b.notes]); b.notes = []; }); try { api.pause(); api.loadMidiForScore(); } finally { keep.forEach(([b, n]) => b.notes = n); } api.tickPosition = was; }
function names(on, draw = true) { if (!api?.score) return; each(api.score, 'both', b => { const fl = b.voice.bar.keySignature < 0 || b.voice.bar.masterBar?.keySignature < 0; if (on && b.notes.length) b.text = b.notes.map(n => n.realValue).sort((x, y) => x - y).map(m => noteName(m, fl)).join(' '); else if (b.text != null) b.text = null; }); if (draw) api.render(); }
function options(a, P, lay, play = false) {
  const s = api?.score; if (!s) return; const n = s.masterBars.length, st = (id, v) => `<span class="st2"><button id="${id}-">−</button><b id="${id}">${v}</b><button id="${id}+">+</button></span>`;
  const part = s.tracks.length > 1 ? `<label style="margin:4px 10px 8px">Part<select id="o1">${s.tracks.map((t, i) => `<option value="${i}" ${i === api._t ? 'selected' : ''}>${esc(t.name || 'Part ' + (i + 1))}</option>`).join('')}</select></label>` : '';
  pop(a, play ? `<button class="li" id="pb" style="color:var(--ac)">${ic('back', 18)}Playback</button><button class="li" id="pgo">${ic('play', 20)}Listen</button><hr>${part ? tog('o2', 'Only This Part', api._solo) : ''}${tog('o7', 'Click', api.metronomeVolume > 0)}${tog('o8', 'Count In', api.countInVolume > 0)}`
    : `${part}${P ? tog('o9', 'Note Names', ls.get('names', false)) + tog('o10', 'Keyboard', !$('kbd').hidden) : `<label style="margin:4px 10px 8px">Notation<select id="o11">${[['Default', 'Tab and Notes'], ['Tab', 'Tab'], ['Score', 'Notes']].map(([v, l]) => `<option value="${v}" ${v === ls.get('stave', 'Default') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`}<div class="li"><span class="grow">Size</span>${st('o12', Math.round(api.settings.display.scale * 100) + '%')}</div><hr><button class="li" id="pb"><span class="grow">Playback</span>${ic('chev', 16)}</button>`, () => {
    const on = (id, fn) => { if ($(id)) $(id).onclick = fn; };
    on('pb', () => options(a, P, lay, !play)); on('pgo', () => { unpop(); SW.listen(true); });
    onTog('o7', v => { if (v && snd) sound(true); api.metronomeVolume = v ? .7 : 0; }); onTog('o8', v => { if (v && snd) sound(true); api.countInVolume = v ? .7 : 0; });
    onTog('o9', v => { ls.set('names', v); names(v); }); onTog('o10', v => { ls.set('kbd2', v); SW.keys = false; lay(); }); if ($('o11')) $('o11').onchange = e => { ls.set('stave', e.target.value); api.settings.display.staveProfile = alphaTab.StaveProfile[e.target.value]; api.updateSettings(); api.render(); };
    [[-.1, '-'], [.1, '+']].forEach(([d, k]) => on('o12' + k, () => { const z = Math.max(.6, Math.min(2.2, Math.round((api.settings.display.scale + d) * 100) / 100)); ls.set('zoom', z); api.settings.display.scale = z; api.updateSettings(); api.render(); $('o12').textContent = Math.round(z * 100) + '%'; }));
    if ($('o1')) $('o1').onchange = e => { api.changeTrackSolo([s.tracks[api._t]], false); api._t = +e.target.value; if (api._solo) api.changeTrackSolo([s.tracks[api._t]], true); api.renderTracks([s.tracks[api._t]]); }; onTog('o2', v => { api._solo = v; api.changeTrackSolo([s.tracks[api._t]], v); });
  });
}

// ===== Loop a few bars: tap the first and last, drag the ends to adjust. Starts slow and speeds up each time around. =====
let LP = null, lpFrom = 0;
const loopTicks = () => { const m = api.score.masterBars, z = m[LP.b - 1]; return { startTick: m[LP.a - 1].start, endTick: z.start + z.calculateDuration() - 1 }; };
const lpLayer = () => { let v = $('lps'); if (!v) { v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); v.id = 'lps'; $('score').append(v); v.addEventListener('pointerdown', lpDrag); v.addEventListener('click', lpTap); } const f = $('score').querySelector('.at-surface'); if (f) { v.style.left = f.offsetLeft + 'px'; v.style.top = f.offsetTop + 'px'; v.style.width = f.offsetWidth + 'px'; v.style.height = f.offsetHeight + 'px'; } return v; };
const barAt = e => { const r = lpLayer().getBoundingClientRect(), x = e.clientX - r.x, y = e.clientY - r.y; let b = null, d = 1e18; for (const q of barBoxes()) { const dx = Math.max(q.x - x, 0, x - q.x - q.w), dy = Math.max(q.y - y, 0, y - q.y - q.h), k = dx * dx + dy * dy * 6; if (k < d) { d = k; b = q; } } return b ? b.i + 1 : 1; };
function drawLoop() {
  if (!$('score')) return; const pick = document.body.classList.contains('lpick'); if (!LP && !pick) { $('lps')?.remove(); return; } const [a, b] = LP ? [LP.a, LP.b] : lpFrom ? [lpFrom, lpFrom] : [0, 0], R = []; for (const q of barBoxes()) { if (q.i + 1 < a || q.i + 1 > b) continue; const l = R[R.length - 1]; if (l && l.y === q.y) l.w = q.x + q.w - l.x; else R.push({ ...q }); }
  const h = (q, x, k) => `<g class="lph" data-e="${k}" role="slider" aria-label="${k === 'a' ? 'First' : 'Last'} bar" aria-valuenow="${LP[k]}"><rect x="${x - 24}" y="${q.y - 14}" width="48" height="${q.h + 28}" fill="transparent"/><rect x="${x - 2}" y="${q.y - 8}" width="4" height="${q.h + 16}" rx="2"/><circle cx="${x}" cy="${k === 'a' ? q.y - 8 : q.y + q.h + 8}" r="9"/></g>`;
  lpLayer().innerHTML = R.map(q => `<rect class="lpr" x="${q.x}" y="${q.y - 8}" width="${q.w}" height="${q.h + 16}" rx="10"/>`).join('') + (LP && R.length ? h(R[0], R[0].x, 'a') + h(R[R.length - 1], R[R.length - 1].x + R[R.length - 1].w, 'b') : '');
}
function loopPick(on) { // two taps: first bar, last bar
  lpFrom = 0; document.body.classList.toggle('lpick', on); $('lcue')?.remove(); if (!on) return; if (LP) loopOff(); SW.auto(false); stopWait(); try { api.pause(); } catch {} const c = document.createElement('div'); c.id = 'lcue'; c.className = 'glass'; c.innerHTML = `<span>Tap the first bar</span><button aria-label="Cancel" class="ib">${ic('x', 20)}</button>`; c.querySelector('button').onclick = () => { loopPick(false); drawLoop(); }; document.body.append(c); drawLoop();
}
function lpTap(e) { e.stopPropagation(); if (!document.body.classList.contains('lpick')) return; const b = barAt(e); if (!lpFrom) { lpFrom = b; $('lcue').firstChild.textContent = 'Tap the last bar'; return drawLoop(); } const a = Math.min(lpFrom, b), z = Math.max(lpFrom, b); loopPick(false); loopOn(a, z); }
function lpDrag(e) { const h = e.target.closest('.lph'); if (!h || !LP) return; e.preventDefault(); e.stopPropagation(); const k = h.dataset.e, id = e.pointerId, mv = e => { if (e.pointerId !== id || !LP) return; const b = barAt(e), v = k === 'a' ? Math.min(b, LP.b) : Math.max(b, LP.a); if (v !== LP[k]) { LP[k] = v; drawLoop(); loopLbl(); } }, up = e => { if (e.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (LP) { loopSet(); if (waiting) { stopWait(); startWait(); } } }; addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); }
const loopSave = () => { if (LP && cur) { const l = [LP.a, LP.b, api.playbackSpeed]; if (String(cur.loop) !== String(l)) patch({ loop: l }); } };
function loopSet() { const r = loopTicks(); api.isLooping = true; api.playbackRange = r; if (api.tickPosition < r.startTick || api.tickPosition > r.endTick) { pt = 0; api.tickPosition = r.startTick; } loopSave(); }
function loopLbl() { if (!LP || !$('lpb')) return; $('lpb').textContent = LP.a === LP.b ? 'Bar ' + LP.a : `Bars ${LP.a}–${LP.b}`; $('lps2').innerHTML = `${Math.round(api.playbackSpeed * 100)}%<small> · ${Math.round((api.score.tempo || 120) * api.playbackSpeed)} BPM</small>`; }
function loopOn(a, b, sp = .7) {
  stopWait(); SW.auto(false); $('tp').hidden = $('rd').hidden = $('lo').hidden = true; LP = { a, b }; builder = ls.get('ramp', true); api.playbackSpeed = Math.max(.25, Math.min(1.5, sp || .7)); const T = $('lp'); T.hidden = false;
  T.innerHTML = `<button id="lpx" aria-label="Close loop">${ic('x', 20)}</button><button id="lpb" aria-label="Choose other bars"></button><button id="lpl" aria-label="Play the loop">${ic('play')}</button><button id="lp-" aria-label="Slower">−</button><span class="lbl" id="lps2"></span><button id="lp+" aria-label="Faster">+</button><button id="lpr" aria-pressed="${builder}" class="${builder ? 'on' : ''}" aria-label="Speed up each time">${ic('ramp', 20)}<span>Speed Up</span></button>`;
  $('lpx').onclick = loopOff; $('lpb').onclick = () => loopPick(true); $('lp-').onclick = () => { SW.speed(-.05); loopSave(); }; $('lp+').onclick = () => { SW.speed(.05); loopSave(); }; $('lpr').onclick = () => { builder = !builder; ls.set('ramp', builder); $('lpr').classList.toggle('on', builder); $('lpr').setAttribute('aria-pressed', builder); toast(builder ? 'Gets 5% faster each time, up to full speed' : 'Stays at one speed'); };
  $('lpl').onclick = async () => { stopWait(); const my = run; if ($('lpl').disabled) return; $('lpl').disabled = true; $('lpl').style.opacity = .4; const ok = await SW.load(); if (my !== run || !LP) return; $('lpl').disabled = false; $('lpl').style.opacity = ''; if (ok) api.playPause(); }; loopSet(); drawLoop(); loopLbl();
  const f = barBoxes().find(q => q.i === a - 1); if (f) { const y = lpLayer().getBoundingClientRect().y + f.y; if (y < 90 || y + f.h > innerHeight - 130) $('sv').scrollBy({ top: y - 140, behavior: 'smooth' }); }
}
function loopOff() { if (!LP) return; loopSave(); LP = null; builder = false; try { api.pause(); } catch {} api.isLooping = false; api.playbackRange = null; api.playbackSpeed = 1; $('t5').textContent = '100%'; $('lp').hidden = true; $('lp').innerHTML = ''; $('rd').hidden = $('lo').hidden = false; drawLoop(); }

// ===== Wait for me =====
function startWait() {
  if (!api?.score) return; api.pause(); const at = new Map(), tc = api.tickCache;
  each(api.score, hand, (b, i) => { const ns = b.notes.filter(n => !n.isTieDestination); if (!ns.length) return; const t = tc.getBeatStart(b); if (!at.has(t)) at.set(t, []); ns.forEach(n => at.get(t).push([n.realValue, i])); });
  const L = [...at].sort((a, b) => a[0] - b[0]).map(([t, n]) => ({ t, n })).filter(x => { if (!LP) return true; const r = loopTicks(); return x.t >= r.startTick && x.t < r.endTick; }); if (!L.length) return toast('This part has no notes to play.');
  const from = api.tickPosition; let i = L.findIndex(x => x.t >= from - 10); if (i < 0) i = 0;
  waiting = { L, i, got: new Set(), miss: 0, hits: 0, min: 1, last: null, st: 0 }; $('t2').classList.add('on'); SW.auto?.(false); $('rd').classList.remove('keep'); document.body.classList.add('quiet'); $('t2').classList.add('keep'); $('t3').classList.add('keep'); awake();
  const c = document.createElement('div'); c.id = 'cue'; c.className = 'glass'; document.body.append(c); waitShow(); scoreView.lay();
  if (Gear.keys) { waiting.usb = 1; return waitShow(); }
  Snd.listen(waitHear).then(() => { if (waiting) { waiting.mic = 1; waitShow(); } else Snd.unlisten(); }).catch(() => { SW.keys = true; scoreView.lay(); toast(hosted ? 'The microphone is blocked here. Tap the keys below, or open the app from your Home Screen.' : 'No microphone access. Tap the keys below instead, or allow the microphone in Settings.'); });
}
function stopWait() { if (!waiting) return; waiting = null; SW.keys = false; $('rd')?.classList.add('keep'); Snd.unlisten(); setTimeout(() => scoreView.lay?.(), 0); $('cue')?.remove(); document.body.classList.remove('quiet'); $('t2')?.classList.remove('on', 'keep'); $('t3')?.classList.remove('keep'); if (KB) KB.light({}); }
function waitShow() {
  const w = waiting; if (!w) return; const g = w.L[w.i]; if (!g && LP) { w.i = 0; w.last = null; w.laps = (w.laps || 0) + 1; return waitShow(); } if (!g) { const s = w.L.length, m = w.miss; stopWait(); api.tickPosition = 0; return toast(`Finished. ${m || 'No'} wrong ${m === 1 ? 'note' : 'notes'}.`); }
  api.tickPosition = g.t; const m = {}; g.n.forEach(([k, h]) => m[k] = h ? 'lh2' : 'rh'); KB?.light(m);
  $('cue').innerHTML = `Play ${[...g.n].sort((a, b) => a[0] - b[0]).map(x => noteName(x[0])).join(' ')}<small>${w.laps ? `lap ${w.laps + 1}` : w.usb ? 'on your piano' : w.mic ? 'listening' : 'tap the keys'}</small>`;
  setTimeout(() => { const c = document.querySelector('.at-cursor-beat'); if (!c || !waiting) return; const r = c.getBoundingClientRect(), pl = $('sv'), hi = 80, lo = innerHeight - ($('kbd').hidden ? 120 : $('kbd').offsetHeight + 140); if (r.top < hi || r.bottom > lo) pl.scrollBy({ top: r.top - Math.max(hi, (lo - r.height) / 3), behavior: 'smooth' }); }, 60);
}
function advance() { const w = waiting; w.last = new Set(w.L[w.i].n.map(x => x[0])); w.i++; w.got = new Set(); w.min = 1e9; w.st = 0; w.t = performance.now(); const c = $('cue'); c.classList.add('hit'); setTimeout(() => c.classList.remove('hit'), 180); waitShow(); }
function waitKey(m) { const w = waiting; if (!w) return; const g = w.L[w.i].n; if (g.some(x => x[0] === m)) { w.got.add(m); if (g.every(x => w.got.has(x[0]))) advance(); } else { w.miss++; const k = KB?.key(m); k?.classList.add('no'); setTimeout(() => k?.classList.remove('no'), 250); } }
function waitHear(d) {
  const w = waiting; if (!w || !w.L[w.i]) return; const g = [...new Set(w.L[w.i].n.map(x => x[0]))]; w.min = Math.min(w.min, d.rms || 1e-6); const strike = d.rms > w.min * 1.45 && d.rms > .004; if (strike) w.st = performance.now();
  const fresh = performance.now() - w.st < 700; if (w.t && performance.now() - w.t < 90) return;
  if (g.length === 1) { if (!d.hz) return; const m = Math.round(69 + 12 * Math.log2(d.hz / 440)), same = w.last && w.last.has(g[0]); if (m === w.pm) w.pc = (w.pc || 0) + 1; else { w.pm = m; w.pc = 1; } if (w.pc >= 2 && (m === g[0] || Math.abs(m - g[0]) === 12) && (!same || fresh)) advance(); }
  else if (fresh) { const ok = d.has(g); if (ok.filter(Boolean).length >= (g.length > 3 ? g.length - 1 : g.length)) { if (++w.ch >= 2) { w.ch = 0; advance(); } } else w.ch = 0; w.ch ||= 0; }
}

// ===== PDF and photo pages =====
async function pageView() {
  const my = ++run, pl = $('play'); $('sv').classList.add('off'); leave = () => { run++; eye?.disconnect(); scroll(false); }; let mode = ls.get('pages', 'turn'), doc = null, img = null, eye = null; pl.innerHTML = '';
  $('tools').hidden = false; $('tools').className = 'glass'; $('tools').style.bottom = '';
  const page = (n, w, h) => { const d = document.createElement('div'); d.className = 'pgw'; d.dataset.p = n; d.dataset.r = h / w; d.style.aspectRatio = w + '/' + h; d.style.setProperty('--r', h / w); return d; };
  const draw = async () => {
    const id = ++run, turn = mode === 'turn', n = doc ? doc.numPages : 1, two = turn && n > 1 && innerWidth > innerHeight * 1.1; scroll(false); eye?.disconnect();
    $('tools').innerHTML = (turn ? (n > 1 ? `<button id="g1" aria-label="Previous page">${ic('back')}</button><span class="lbl" id="g0">1 of ${n}</span><button id="g2" aria-label="Next page"><span style="transform:scaleX(-1);display:flex">${ic('back')}</span></button>` : '') : `<button id="t1" class="keep">${scr()}</button><button id="t2" class="keep" hidden>−</button><span class="lbl keep" id="t3" hidden></span><button id="t4" class="keep" hidden>+</button>`) + `<button id="g3">${turn ? 'Scroll' : 'Pages'}</button><span class="sp"></span>${Ink.btn()}`;
    $('g3').onclick = () => { mode = turn ? 'long' : 'turn'; ls.set('pages', mode); draw(); };
    pl.innerHTML = `<div class="${turn ? 'pages' + (two ? ' two' : '') : 'long'}" id="pp"></div>`; const box = $('pp'); if (n === 1 || !turn) box.style.justifyContent = 'center';
    if (turn && n > 1) { const at = () => { const L = [...box.children], m = box.scrollLeft + (two ? 30 : box.clientWidth / 2); let k = 0; L.forEach((x, i) => { if (x.offsetLeft <= m) k = i; }); return box.scrollLeft + box.clientWidth > box.scrollWidth - 6 ? (two ? Math.max(k, n - 2) : n - 1) : k; }, g = d => { const st = two ? 2 : 1, k = at(), to = Math.max(0, Math.min(n - 1, (two ? k - k % 2 : k) + d * st)); box.children[to]?.scrollIntoView({ behavior: 'smooth', inline: two ? 'start' : 'center', block: 'nearest' }); }; box.onscroll = () => { const k = at() + 1; if ($('g0')) $('g0').textContent = two && k < n ? `${k}–${k + 1} of ${n}` : `${k} of ${n}`; }; requestAnimationFrame(() => setTimeout(() => box.onscroll?.(), 60)); $('g1').onclick = () => g(-1); $('g2').onclick = () => g(1); box.onclick = e => { const x = e.clientX / innerWidth; if (x > .7) g(1); else if (x < .3) g(-1); }; }
    if (!turn) { const sp = d => { patch({ speed: Math.max(1, Math.min(40, (cur.speed || 8) + d)) }); $('t3').textContent = 'Speed ' + cur.speed; }; $('t1').onclick = () => scroll(!sc); $('t2').onclick = () => sp(-1); $('t4').onclick = () => sp(1); }
    if (img) { const i = new Image(); i.src = img; i.alt = cur.title; await i.decode().catch(() => {}); if (id !== run) return; const w = page(1, i.naturalWidth || 3, i.naturalHeight || 4); w.append(i); box.append(w); Ink.paint(w); return; }
    // Only the pages near you are drawn, so a long songbook doesn't fill the iPad's memory
    const live = new Map(), show = async w => { if (live.has(w)) return; const job = { off: false }; live.set(w, job); const p = await doc.getPage(+w.dataset.p), v0 = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: 1500 / v0.width }); if (job.off || id !== run) return; const c = document.createElement('canvas'); c.width = v.width; c.height = v.height; w.prepend(c); job.c = c; job.r = p.render({ canvasContext: c.getContext('2d'), viewport: v }); await job.r.promise.catch(() => {}); };
    const hide = w => { const j = live.get(w); if (!j) return; j.off = true; j.r?.cancel(); if (j.c) { j.c.width = 0; j.c.remove(); } live.delete(w); };
    eye = new IntersectionObserver(E => E.forEach(e => e.isIntersecting ? show(e.target) : hide(e.target)), { root: turn ? box : pl, rootMargin: turn ? '0px 160%' : '160% 0px' });
    const s1 = (await doc.getPage(1)).getViewport({ scale: 1 }); if (id !== run) return; const P = []; for (let i = 1; i <= n; i++) { const w = page(i, s1.width, s1.height); P.push(w); box.append(w); eye.observe(w); }
    for (const w of P) { if (w !== P[0]) { const v = (await doc.getPage(+w.dataset.p)).getViewport({ scale: 1 }); if (id !== run) return; if (Math.abs(v.height / v.width - s1.height / s1.width) > .004) { w.dataset.r = v.height / v.width; w.style.aspectRatio = v.width + '/' + v.height; w.style.setProperty('--r', v.height / v.width); } } Ink.paint(w); }
  };
  try { const data = await Store.fileFor(cur); if (cur.kind === 'img') img = 'data:image/jpeg;base64,' + data; else { await Snd.script('pdf.js'); await Snd.script('pdfworker.js'); doc = await window.pdfjsLib.getDocument({ data: Snd.bytes(data), isEvalSupported: false }).promise; } if (my !== run) return; await draw(); }
  catch (e) { if (my === run) { console.error(e); pl.innerHTML = `<div class="sheet"><p>${esc(/fil|load|sync/i.test(e.message) ? e.message : 'This file could not be opened.')}</p></div>`; } }
}

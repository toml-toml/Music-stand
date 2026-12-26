{
const M = window.Music, $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem('ms.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ms.' + k, JSON.stringify(v)); } catch {} } };
const hosted = /claude/.test(location.hostname) || !!window.claude;

// ===== Sound =====
let ac, out; const bufs = {};
function audio() {
  if (!ac) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ac = new (window.AudioContext || window.webkitAudioContext)();
    out = ac.createDynamicsCompressor(); out.connect(ac.destination);
  }
  if (ac.state !== 'running') ac.resume();
  return ac;
}
function tone(midi, kind) {
  const id = kind + midi; if (bufs[id]) return bufs[id];
  const sr = ac.sampleRate, f = 440 * 2 ** ((midi - 69) / 12), n = Math.floor(sr * 2.2), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0);
  if (kind === 'g') { // plucked string
    const per = sr / f - .5, N = Math.floor(per), fr = per - N, r = new Float32Array(N + 1);
    let lp = 0; for (let i = 0; i <= N; i++) { lp += .6 * ((Math.random() * 2 - 1) - lp); r[i] = lp; }
    for (let i = 0; i < n; i++) {
      const a = i <= N ? r[i] : 0;
      if (i <= N) d[i] = a; else { const x = d[i - N], y = d[i - N - 1], z = i - N - 2 >= 0 ? d[i - N - 2] : 0; d[i] = .4985 * ((x * (1 - fr) + y * fr) + (y * (1 - fr) + z * fr)); }
    }
  } else {
    for (let h = 1; h <= 7 && f * h < sr / 2.2; h++) {
      const w = 2 * Math.PI * f * h * Math.sqrt(1 + .0003 * h * h) / sr, a = .45 / h ** 1.35, k = (1.4 + h * .7 + midi / 60) / sr;
      for (let i = 0; i < n; i++) d[i] += a * Math.sin(w * i) * Math.exp(-k * i);
    }
    const at = sr * .004; for (let i = 0; i < at; i++) d[i] *= i / at;
  }
  const fo = sr * .08; for (let i = 0; i < fo; i++) d[n - 1 - i] *= i / fo;
  return bufs[id] = b;
}
function play(midi, kind = 'p', t = 0, v = .5) {
  audio(); const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = tone(midi, kind); g.gain.value = v; s.connect(g).connect(out); s.start(ac.currentTime + t); return g;
}
const strum = fr => fr.forEach((f, i) => f >= 0 && play(M.TUNING[i] + f, 'g', i * .035, .45));

// ===== Drawing: guitar diagram and keyboard =====
function diagram(v, label = '', size = 118) {
  const fr = v.fr, p = fr.filter(x => x > 0), lo = p.length ? Math.min(...p) : 1, hi = p.length ? Math.max(...p) : 1, base = hi <= 4 ? 1 : lo;
  const X = i => 22 + i * 15, Y = f => 26 + (f - base) * 21; let s = '';
  for (let i = 0; i < 6; i++) s += `<path d="M${X(i)} 26V110" stroke="currentColor" stroke-width="${1.9 - i * .2}"/>`;
  for (let f = 0; f < 5; f++) s += `<path d="M22 ${26 + f * 21}H97" stroke="currentColor" stroke-width="${f === 0 && base === 1 ? 5 : 1}"/>`;
  if (base > 1) s += `<text x="16" y="${Y(base) + 15}" text-anchor="end" font-size="13" font-weight="700" fill="currentColor">${base}</text>`;
  if (v.barre) s += `<rect x="${X(v.barre[0]) - 6}" y="${Y(v.barre[2]) + 4.5}" width="${(v.barre[1] - v.barre[0]) * 15 + 12}" height="12" rx="6" fill="#d8203f"/>`;
  fr.forEach((f, i) => { s += f > 0 ? `<circle cx="${X(i)}" cy="${Y(f) + 10.5}" r="6.5" fill="#d8203f"/>` : `<text x="${X(i)}" y="18" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">${f ? '×' : '○'}</text>`; });
  return `<button class="dg" data-fr="${fr.join()}" aria-label="${esc(label)} shape ${fr.map(f => f < 0 ? 'x' : f).join(' ')}"><svg width="${size}" viewBox="0 0 108 116" style="display:block">${s}</svg></button>`;
}
document.addEventListener('click', e => { const d = e.target.closest('.dg'); if (d) strum(d.dataset.fr.split(',').map(Number)); });

const BLK = [1, 3, 6, 8, 10];
function keyboard(el, { lo, hi, h = 150, marks = {}, labels = {}, on, off }) {
  const whites = []; for (let m = lo; m <= hi; m++) if (!BLK.includes(m % 12)) whites.push(m);
  const w = 100 / whites.length;
  el.className = 'kb'; el.style.height = h + 'px';
  el.innerHTML = whites.map(m => `<div class="kw ${marks[m] || ''}" data-k="${m}">${labels[m] ?? (m % 12 === 0 ? 'C' + (m / 12 - 1) : '')}</div>`).join('') +
    whites.map((m, i) => BLK.includes((m + 1) % 12) && m + 1 <= hi ? `<div class="kk ${marks[m + 1] || ''}" data-k="${m + 1}" style="left:${(i + 1) * w - w * .3}%;width:${w * .6}%">${labels[m + 1] ?? ''}</div>` : '').join('');
  const held = new Map(), at = e => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && el.contains(t) ? t.closest('[data-k]') : null; };
  const down = (id, k) => { held.set(id, k); if (k) { k.classList.add('dn'); play(+k.dataset.k); on && on(+k.dataset.k, k, keys()); } };
  const up = id => { const k = held.get(id); held.delete(id); if (k) { k.classList.remove('dn'); off && off(keys()); } };
  const keys = () => [...held.values()].filter(Boolean).map(k => +k.dataset.k);
  el.onpointerdown = e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} down(e.pointerId, at(e)); };
  el.onpointermove = e => { if (!held.has(e.pointerId)) return; const k = at(e); if (k !== held.get(e.pointerId)) { up(e.pointerId); down(e.pointerId, k); } };
  el.onpointerup = el.onpointercancel = e => up(e.pointerId);
}

// ===== Storage: on this device first, then synced through the page's database when there is one =====
const own = new Map(); let idb = null, db = null, remoteReady = false;
const open = new Promise(r => { try { const q = indexedDB.open('music-stand', 1); q.onupgradeneeded = () => { q.result.createObjectStore('songs'); q.result.createObjectStore('files'); }; q.onsuccess = () => r(q.result); q.onerror = q.onblocked = () => r(null); } catch { r(null); } });
const tx = (st, fn, mode = 'readwrite') => idb ? new Promise((ok, no) => { const t = idb.transaction(st, mode), q = fn(t.objectStore(st)); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }) : Promise.reject(new Error('no storage'));
const mem = {};
const putFile = (id, v) => { mem[id] = v; return tx('files', s => s.put(v, id)).catch(() => {}); };
const getLocal = id => mem[id] ? Promise.resolve(mem[id]) : tx('files', s => s.get(id), 'readonly').catch(() => null);
const songs = () => [...STARTERS.filter(s => !own.has(s.id)), ...[...own.values()].filter(s => !s.deleted)];
const get = id => { const s = own.get(id); return s ? (s.deleted ? null : s) : STARTERS.find(x => x.id === id); };
const status = t => { $('st').textContent = t; };
const queue = new Map(); let pushing = false, timer;
function save(s, now) {
  s.updated = Date.now(); own.set(s.id, s);
  tx('songs', o => o.put(s, s.id)).catch(() => status(db ? '' : 'Not saving in this browser'));
  if (db && remoteReady) { queue.set(s.id, 1); clearTimeout(timer); timer = setTimeout(flush, now ? 0 : 1200); }
}
async function flush() {
  if (pushing || !queue.size) return; pushing = true; status('Saving');
  try {
    while (queue.size) {
      const id = queue.keys().next().value; queue.delete(id);
      const s = own.get(id); if (!s) continue;
      if (s.parts && !s.deleted) {
        const f = await getLocal(id);
        if (f && !f.synced) {
          for (let i = 0; i < s.parts; i++) await db.doc(`parts/${id}_${i}`).set({ d: f.b64.slice(i * PART, (i + 1) * PART) });
          await putFile(id, { ...f, synced: true });
        }
      }
      await db.doc('songs/' + id).set(JSON.parse(JSON.stringify(s)));
      if (s.deleted && s.parts) for (let i = 0; i < s.parts; i++) await db.doc(`parts/${id}_${i}`).delete();
    }
    status('Saved to your account');
  } catch (e) { status(e && e.code === 'quota_exceeded' ? 'Online storage full' : 'Saved on this device only'); }
  pushing = false;
}
const PART = 200000;
async function fileFor(s) {
  const f = await getLocal(s.id); if (f) return f.b64;
  if (!db) throw new Error('This file is not on this device.');
  let b = ''; for (let i = 0; i < s.parts; i++) { const d = await db.doc(`parts/${s.id}_${i}`).get(); if (!d.exists) throw new Error('The file has not finished syncing. Try again in a minute.'); b += d.data().d; }
  putFile(s.id, { b64: b, synced: true }); return b;
}
async function connect() {
  status('Saved on this device');
  if (!window.claude || !claude.use) return;
  db = await claude.use('db').catch(() => null); if (!db) return;
  db.collection('songs').onSnapshot(sn => {
    const seen = new Set(); let ch = false;
    for (const d of sn.docs) {
      const r = d.data(); seen.add(d.id); const l = own.get(d.id);
      if (!l || (r.updated || 0) > (l.updated || 0)) { const c = JSON.parse(JSON.stringify(r)); c.id = d.id; own.set(d.id, c); tx('songs', o => o.put(c, c.id)).catch(() => {}); ch = true; }
      else if (!sn.metadata.fromCache && l.updated > (r.updated || 0) && !pushing) queue.set(d.id, 1);
    }
    if (!sn.metadata.fromCache) { if (!remoteReady) for (const id of own.keys()) if (!seen.has(id)) queue.set(id, 1); remoteReady = true; status('Saved to your account'); clearTimeout(timer); timer = setTimeout(flush, 1200); }
    if (ch) { list(); const c = cur && get(cur.id); if (cur && !c) show(null); else if (c && c !== cur && !$('ed').open) { if (c.kind === 'chords') show(c.id); else cur = c; } }
  }, () => { db = null; status('Saved on this device'); });
}

// ===== Library =====
let cur = null, tag = 'All';
const keyOf = s => { if (s.kind !== 'chords') return s.kind === 'pdf' ? 'PDF' : 'Score'; const p = M.sheet(s.body || ''), k = M.key(p.seq); if (!k) return 'Tab'; const n = (s.capo || 0) + (s.tr || 0), r = k.root + n; return M.name(r, M.useFlats({ root: r, mode: k.mode })) + k.mode; };
function list() {
  const all = songs(), tags = [...new Set(all.flatMap(s => s.tags || []))].sort();
  if (tag !== 'All' && tag !== 'Favorites' && !tags.includes(tag)) tag = 'All';
  $('tags').innerHTML = ['All', 'Favorites', ...tags].map(t => `<button data-t="${esc(t)}" class="${t === tag ? 'on' : ''}">${esc(t)}</button>`).join('');
  const q = $('q').value.trim().toLowerCase();
  const r = all.filter(s => (tag === 'All' || (tag === 'Favorites' ? s.fav : (s.tags || []).includes(tag))) && (!q || [s.title, s.artist, s.body].join(' ').toLowerCase().includes(q))).sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  $('list').innerHTML = r.map(s => `<button class="s ${cur && s.id === cur.id ? 'on' : ''}" data-s="${esc(s.id)}"><span class="grow"><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></span><i>${s.fav ? '★ ' : ''}${esc(keyOf(s))}</i></button>`).join('') || `<p class="mute" style="padding:10px">${q ? 'No songs match that search.' : 'Nothing here yet. Star a song or add it to a setlist.'}</p>`;
}
$('q').oninput = list;
$('tags').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { tag = b.dataset.t; list(); } };
$('list').onclick = e => { const b = e.target.closest('[data-s]'); if (b) show(b.dataset.s); };

// ===== Song view =====
let inst = ls.get('inst', 'g'), size = ls.get('size', 19), simple = ls.get('simple', false), dock = ls.get('dock', true), seq = [], at = 0, inv = 0, prev = null, flat = false;
const edit = p => { cur = { ...cur, ...p }; save(cur); };
function stop() { scroll(false); killScore(); }
function show(id) {
  stop(); cur = id ? get(id) : null; if (cur) ls.set('last', cur.id);
  $('songs').classList.toggle('open', !!cur); list();
  const pg = $('page'); pg.className = ''; pg.style.fontSize = ''; $('dock').hidden = true;
  if (!cur) { $('bar').innerHTML = ''; pg.innerHTML = '<div class="empty"><h1>Pick a song</h1><p>Choose one from your library, or tap Add to paste a chord sheet or open a file.</p></div>'; return; }
  at = 0; inv = 0; prev = null; pg.scrollTop = 0;
  if (cur.kind === 'chords') chordView(); else if (cur.kind === 'pdf') pdfView(); else scoreView();
}
const head = extra => `<div class="row t" style="flex-wrap:nowrap"><button data-a="back" aria-label="Show or hide song list">☰</button><div class="grow"><h1>${esc(cur.title)}</h1><span class="mute">${esc(cur.artist)}</span></div><button data-a="fav" class="${cur.fav ? 'on' : ''}" aria-label="Favorite">★</button><button data-a="edit">Edit</button></div>${extra}`;
const scrollBtns = () => `<div class="grp"><button data-a="scroll" id="scb">Scroll</button><input type="range" id="spd" min="1" max="40" value="${cur.speed || 10}" aria-label="Scroll speed"></div>`;
const sounding = () => (cur.capo || 0) + (cur.tr || 0);
const capoNow = () => cur.capoNow ?? cur.capo ?? 0;
function chordView() {
  const p = M.sheet(cur.body || ''), k = M.key(p.seq), n = inst === 'g' ? sounding() - capoNow() : sounding();
  const kk = k && { root: M.mod(k.root + n), mode: k.mode }, sk = k && { root: M.mod(k.root + sounding()), mode: k.mode };
  flat = M.useFlats(kk);
  const f = c => { const x = M.shift(c, n, flat); return simple ? M.simplify(x) : x; };
  $('bar').innerHTML = head(`<div class="row">
   <div class="grp"><button data-a="g" class="${inst === 'g' ? 'on' : ''}">Guitar</button><button data-a="p" class="${inst === 'p' ? 'on' : ''}">Piano</button></div>
   <div class="grp"><button data-a="tr-" aria-label="Transpose down">−</button><span>${sk ? 'Key ' + M.name(sk.root, M.useFlats(sk)) + sk.mode : 'Transpose'}${cur.tr ? ` (${cur.tr > 0 ? '+' : '−'}${Math.abs(cur.tr)})` : ''}</span><button data-a="tr+" aria-label="Transpose up">+</button></div>
   ${inst === 'g' ? `<select id="capo" aria-label="Capo">${[...Array(12)].map((_, i) => `<option value="${i}" ${i === capoNow() ? 'selected' : ''}>${i ? 'Capo ' + i : 'No capo'}</option>`).join('')}</select>` : ''}
   ${scrollBtns()}
   <div class="grp"><button data-a="a-" aria-label="Smaller text">A−</button><button data-a="a+" aria-label="Bigger text">A+</button></div>
   <button data-a="simple" class="${simple ? 'on' : ''}">Simplify</button><button data-a="dock" class="${dock ? 'on' : ''}">Shapes</button>${cur.tempo ? `<button data-a="met">${esc(cur.tempo)} bpm</button>` : ''}</div>`);
  let i = 0; const ch = c => c.c ? `<button class="c" data-i="${i++}">${esc(f(c.c))}</button>` : `<span class="x">${esc(c.t)}</span>`;
  const line = b => {
    if (!b.chords.length) return `<div class="l">${esc(b.lyric)}</div>`;
    if (!b.lyric.trim()) return `<div class="l row" style="gap:.2em 1em">${b.chords.map(ch).join('')}</div>`;
    const last = b.chords[b.chords.length - 1].at, t = b.lyric.length <= last ? b.lyric.padEnd(last + 1) : b.lyric;
    let o = '', pos = 0; const cs = b.chords.slice();
    for (const w of t.match(/\S+\s*|\s+/g)) {
      const end = pos + w.length, inside = []; while (cs.length && cs[0].at < end) inside.push(cs.shift());
      const cuts = [...new Set([pos, ...inside.map(c => c.at)])];
      o += '<span class="w">' + cuts.map((c, j) => { const x = inside.filter(q => q.at === c); return `<span class="g">${x.map(ch).join('')}<span>${esc(t.slice(c, cuts[j + 1] ?? end)) || ' '}</span></span>`; }).join('') + '</span>'; pos = end;
    }
    return `<div class="l">${o}</div>`;
  };
  let html = '', openB = false; const wide = p.blocks.some(b => b.type === 'tab');
  for (const b of p.blocks) {
    if (b.type === 'head' || (b.type === 'gap' && openB)) { if (openB) html += '</div>'; openB = false; if (b.type === 'gap') { html += '<div style="height:.7em"></div>'; continue; } }
    if (!openB) { html += '<div class="b">'; openB = true; }
    html += b.type === 'head' ? `<h3>${esc(b.text)}</h3>` : b.type === 'tab' ? `<div class="tab">${esc(b.lines.join('\n'))}</div>` : b.type === 'line' ? line(b) : '';
  }
  const pg = $('page'); pg.style.fontSize = size + 'px';
  pg.innerHTML = (wide && n ? '<p class="mute" style="font-size:15px">Tab lines stay as written. Transpose and capo only change the chord names.</p>' : '') + html + (openB ? '</div>' : '');
  seq = p.seq.map(f); if (at >= seq.length) at = 0; drawDock();
}
function drawDock() {
  const d = $('dock'); if (!dock || !seq.length || !cur || cur.kind !== 'chords') { d.hidden = true; mark(false); return; }
  d.hidden = false; const c = M.parse(seq[at]);
  const nav = x => `<div class="row"><span class="n">${esc(seq[at])}</span>${x}<span class="grow"></span><button data-a="prev" aria-label="Previous chord">◀</button><button data-a="hear">Play</button><button data-a="next" aria-label="Next chord">▶ ${esc(seq[(at + 1) % seq.length])}</button></div>`;
  if (inst === 'g') d.innerHTML = nav('') + `<div id="dg">${M.shapes(seq[at]).map(v => diagram(v, seq[at])).join('') || 'No shape found for this chord.'}</div>`;
  else {
    const r = M.voicing(c, inv), l = 36 + (c.bass ?? c.root), marks = {}, labels = {};
    marks[l] = 'h'; labels[l] = M.name(l, flat); r.forEach(m => { marks[m] = 'r'; labels[m] = M.name(m, flat); });
    d.innerHTML = nav('<button data-a="inv">Inversion</button><span class="mute" style="font-size:15px">Blue: left hand. Red: right hand.</span>') + '<div id="dk"></div>';
    keyboard($('dk'), { lo: 36, hi: 84, h: innerHeight < 700 ? 92 : 128, marks, labels }); d._n = [l, ...r];
  }
  mark(true);
}
const mark = on => document.querySelectorAll('.c').forEach((b, i) => b.classList.toggle('cur', on && i === at));
function step(n, sound) {
  if (!seq.length) return; const p = M.parse(seq[at]); prev = inst === 'p' ? M.voicing(p, inv) : null;
  at = (n + seq.length) % seq.length; inv = M.smooth(M.parse(seq[at]), prev); drawDock(); if (sound) hear();
  const b = document.querySelector('.c.cur'); if (b) { const r = b.getBoundingClientRect(), g = $('page').getBoundingClientRect(); if (r.top < g.top || r.bottom > g.bottom) b.scrollIntoView({ block: 'center' }); }
}
function hear() { if (inst === 'g') { const s = M.shapes(seq[at])[0]; if (s) strum(s.fr); } else $('dock')._n.forEach(m => play(m, 'p', 0, .35)); }
$('page').addEventListener('click', e => { const b = e.target.closest('.c'); if (b) { dock = true; step(+b.dataset.i, true); document.querySelector('[data-a=dock]')?.classList.add('on'); } });

let sc = null, lock = null;
function scroll(on) {
  if (sc) cancelAnimationFrame(sc); sc = null; if (lock) { lock.release().catch(() => {}); lock = null; }
  if (on) {
    const pg = $('page'); let y = pg.scrollTop, t0 = 0, set = y;
    const go = t => { if (Math.abs(pg.scrollTop - set) > 3) y = pg.scrollTop; if (t0) y += (cur.speed || 10) * 2.2 * Math.min(.1, (t - t0) / 1000); t0 = t; pg.scrollTop = y; set = pg.scrollTop; if (y >= pg.scrollHeight - pg.clientHeight) return scroll(false); sc = requestAnimationFrame(go); };
    sc = requestAnimationFrame(go); try { navigator.wakeLock?.request('screen').then(l => sc ? lock = l : l.release()).catch(() => {}); } catch {}
  }
  const b = $('scb'); if (b) { b.classList.toggle('on', on); b.textContent = on ? 'Stop' : 'Scroll'; }
}
$('songs').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  const keep = () => { const y = $('page').scrollTop; chordView(); $('page').scrollTop = y; };
  if (a === 'back') { if (innerWidth <= 820) show(null); else $('songs').classList.toggle('full'); }
  else if (a === 'fav') { edit({ fav: !cur.fav }); b.classList.toggle('on', cur.fav); list(); }
  else if (a === 'edit') editor(cur);
  else if (a === 'g' || a === 'p') { inst = a; ls.set('inst', a); keep(); }
  else if (a === 'tr+' || a === 'tr-') { let t = (cur.tr || 0) + (a === 'tr+' ? 1 : -1); if (Math.abs(t) > 11) t = 0; edit({ tr: t }); keep(); list(); }
  else if (a === 'a+' || a === 'a-') { size = Math.max(13, Math.min(40, size + (a === 'a+' ? 2 : -2))); ls.set('size', size); $('page').style.fontSize = size + 'px'; }
  else if (a === 'simple') { simple = !simple; ls.set('simple', simple); keep(); }
  else if (a === 'dock') { dock = !dock; ls.set('dock', dock); b.classList.toggle('on', dock); drawDock(); }
  else if (a === 'scroll') scroll(!sc);
  else if (a === 'met') { setBpm(+cur.tempo); view('metro'); }
  else if (a === 'next') step(at + 1, true); else if (a === 'prev') step(at - 1, true); else if (a === 'hear') hear();
  else if (a === 'inv') { inv++; drawDock(); hear(); }
  else if (scoreActs[a]) scoreActs[a](b);
});
$('songs').addEventListener('change', e => { if (e.target.id === 'capo') { edit({ capoNow: +e.target.value }); chordView(); } });
$('songs').addEventListener('input', e => { if (e.target.id === 'spd') edit({ speed: +e.target.value }); });
addEventListener('keydown', e => { // page-turner pedals send these keys too
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('ed').open || $('songs').hidden || !cur) return;
  const pg = $('page'), h = pg.clientHeight * .85, k = e.key;
  if (['PageDown', 'ArrowRight', 'ArrowDown'].includes(k)) pg.scrollBy({ top: h, behavior: 'smooth' });
  else if (['PageUp', 'ArrowLeft', 'ArrowUp'].includes(k)) pg.scrollBy({ top: -h, behavior: 'smooth' });
  else if (k === ' ' && e.target.tagName !== 'BUTTON') { if (cur.kind === 'score') scoreActs.play(); else scroll(!sc); } else return;
  e.preventDefault();
});

// ===== Scores: Guitar Pro, MusicXML (alphaTab, MPL-2.0) =====
const loaded = {};
const script = u => loaded[u] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete loaded[u]; no(new Error('Could not load the player. Check your connection.')); }; document.head.append(s); });
const bytes = b => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
let api = null, run = 0;
function killScore() { run++; if (api) { try { api.destroy(); } catch {} api = null; } }
async function scoreView() {
  const my = run, pg = $('page'); let zoom = ls.get('zoom', 1);
  $('bar').innerHTML = head(`<div class="row"><button class="go" data-a="play" id="plb" disabled>Loading</button><button data-a="rew">Restart</button>
   <div class="grp"><button data-a="sp-" aria-label="Slower">−</button><span id="sps">100% speed</span><button data-a="sp+" aria-label="Faster">+</button></div>
   <select id="trk" aria-label="Instrument part" hidden></select><button data-a="solo" id="solo" hidden>Solo</button><button data-a="mutet" id="mutet" hidden>Mute</button>
   <button data-a="click">Click</button><button data-a="count">Count in</button>
   <div class="grp"><span>Loop bars</span><input type="number" id="l1" min="1" style="width:62px" aria-label="Loop from bar"><span>to</span><input type="number" id="l2" min="1" style="width:62px" aria-label="Loop to bar"><button data-a="loop">Loop</button></div>
   <select id="stv" aria-label="Notation"><option value="Default">Tab and notes</option><option value="Tab">Tab only</option><option value="Score">Notes only</option></select>
   <div class="grp"><button data-a="z-" aria-label="Zoom out">A−</button><button data-a="z+" aria-label="Zoom in">A+</button></div></div>`);
  pg.innerHTML = '<div id="score"><p style="padding:20px">Opening the score</p></div>';
  try {
    const data = cur.tex ? null : await fileFor(cur);
    await Promise.all(['alphatab.js', 'bravura.js', 'soundfont.js'].map(script));
    if (my !== run) return; const A = window.alphaTab, host = $('score'); host.innerHTML = '';
    api = new A.AlphaTabApi(host, {
      core: { useWorkers: false, engine: 'svg', smuflFontSources: new Map([[A.FontFileFormat.Woff2, window.BRAVURA]]), enableLazyLoading: true },
      display: { scale: zoom, staveProfile: A.StaveProfile[ls.get('stave', 'Default')] },
      player: { playerMode: A.PlayerMode.EnabledSynthesizer, enableCursor: true, scrollElement: pg, scrollOffsetY: -20, outputMode: A.PlayerOutputMode.WebAudioScriptProcessor, soundFont: null }
    });
    const a = api, bt = () => $('plb');
    $('stv').value = ls.get('stave', 'Default');
    a.error.on(x => { console.error(x); if (!a.score) host.innerHTML = '<p style="padding:20px">This file could not be read. Guitar Pro 3 to 8 and MusicXML (.xml, .musicxml, .mxl) files work.</p>'; });
    a.scoreLoaded.on(s => { const t = $('trk'); if (!t) return; t.innerHTML = s.tracks.map((x, i) => `<option value="${i}">${esc(x.name || 'Part ' + (i + 1))}</option>`).join(''); const many = s.tracks.length > 1; t.hidden = $('solo').hidden = $('mutet').hidden = !many; $('l1').value = 1; $('l2').value = Math.min(4, s.masterBars.length); $('l2').max = $('l1').max = s.masterBars.length; });
    a.playerReady.on(() => { const b = bt(); if (b) { b.disabled = false; b.textContent = 'Play'; } pg.scrollTop = 0; });
    a.playerStateChanged.on(s => { const b = bt(); if (b && !b.disabled) b.textContent = s.state === 1 ? 'Pause' : 'Play'; });
    a.loadSoundFont(bytes(window.SOUNDFONT), false);
    if (cur.tex) a.tex(cur.tex); else a.load(bytes(data));
    $('trk').onchange = () => { a.renderTracks([a.score.tracks[+$('trk').value]]); };
    $('stv').onchange = e => { ls.set('stave', e.target.value); a.settings.display.staveProfile = A.StaveProfile[e.target.value]; a.updateSettings(); a.render(); };
  } catch (e) { if (my === run) { console.error(e); $('score').innerHTML = `<p style="padding:20px">${esc(e.message)}</p>`; $('plb').textContent = 'Play'; } }
}
const flip = b => b.classList.toggle('on');
const solo = new WeakSet(), muted = new WeakSet();
const speed = d => { if (!api) return; api.playbackSpeed = Math.max(.25, Math.min(1.5, Math.round((api.playbackSpeed + d) * 20) / 20)); $('sps').textContent = Math.round(api.playbackSpeed * 100) + '% speed'; };
const zoomBy = d => { if (!api) return; const z = Math.max(.6, Math.min(2, Math.round((api.settings.display.scale + d) * 10) / 10)); ls.set('zoom', z); api.settings.display.scale = z; api.updateSettings(); api.render(); };
const scoreActs = {
  play() { if (api && !$('plb').disabled) { audio(); api.playPause(); } }, rew() { if (api) { api.stop(); $('page').scrollTop = 0; } },
  'sp-'() { speed(-.05); }, 'sp+'() { speed(.05); }, 'z-'() { zoomBy(-.1); }, 'z+'() { zoomBy(.1); },
  click(b) { if (api) api.metronomeVolume = flip(b) ? .8 : 0; }, count(b) { if (api) api.countInVolume = flip(b) ? .8 : 0; },
  loop(b) {
    if (!api || !api.score) return; const mb = api.score.masterBars, on = flip(b); api.isLooping = on;
    if (!on) { api.playbackRange = null; return; }
    let x = Math.max(1, Math.min(mb.length, +$('l1').value || 1)), y = Math.max(1, Math.min(mb.length, +$('l2').value || x)); if (y < x) [x, y] = [y, x]; $('l1').value = x; $('l2').value = y;
    api.playbackRange = { startTick: mb[x - 1].start, endTick: mb[y - 1].start + mb[y - 1].calculateDuration() - 1 }; api.tickPosition = mb[x - 1].start;
  },
  solo(b) { if (api) { const t = api.score.tracks[+$('trk').value], on = !solo.has(t); on ? solo.add(t) : solo.delete(t); api.changeTrackSolo([t], on); b.classList.toggle('on', on); } },
  mutet(b) { if (api) { const t = api.score.tracks[+$('trk').value], on = !muted.has(t); on ? muted.add(t) : muted.delete(t); api.changeTrackMute([t], on); b.classList.toggle('on', on); } }
};
$('songs').addEventListener('change', e => { if (e.target.id === 'trk' && api) { const t = api.score.tracks[+e.target.value]; $('solo').classList.toggle('on', solo.has(t)); $('mutet').classList.toggle('on', muted.has(t)); } });

// ===== PDFs (pdf.js, Apache-2.0) =====
async function pdfView() {
  const my = run, pg = $('page'); $('bar').innerHTML = head(`<div class="row">${scrollBtns()}<div class="grp"><button data-a="pz-">A−</button><button data-a="pz+">A+</button></div><span class="mute" id="pp"></span></div>`);
  pg.innerHTML = '<div id="pdf"><p>Opening the PDF</p></div>';
  const box = $('pdf'); box.style.width = ls.get('pdfw', 100) + '%'; box.style.marginInline = 'auto';
  scoreActs['pz-'] = () => pw(-15); scoreActs['pz+'] = () => pw(15); const pw = d => { const w = Math.max(40, Math.min(220, ls.get('pdfw', 100) + d)); ls.set('pdfw', w); $('pdf').style.width = w + '%'; };
  try {
    const data = bytes(await fileFor(cur)); await script('pdf.js'); await script('pdfworker.js');
    const doc = await window.pdfjsLib.getDocument({ data, isEvalSupported: false }).promise; if (my !== run) return;
    box.innerHTML = ''; $('pp').textContent = doc.numPages + (doc.numPages === 1 ? ' page' : ' pages');
    for (let i = 1; i <= doc.numPages; i++) {
      const p = await doc.getPage(i), v0 = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: Math.min(1600, Math.max(900, pg.clientWidth * Math.min(2, devicePixelRatio))) / v0.width });
      if (my !== run) return; const c = document.createElement('canvas'); c.width = v.width; c.height = v.height; box.append(c);
      await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
    }
  } catch (e) { if (my === run) { console.error(e); box.innerHTML = `<p>${esc(/fil|load/i.test(e.message) ? e.message : 'This PDF could not be opened.')}</p>`; } }
}

// ===== Editor and files =====
let editing = null; const F = ['title', 'artist', 'tags', 'capo', 'tempo', 'body'];
const uid = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function editor(s) {
  editing = s; const d = !s && ls.get('draft', null) || {};
  $('edh').textContent = s ? 'Edit song' : 'Add a song'; $('edf').hidden = !!s; $('e-del').hidden = !s; $('e-bak').hidden = !!s; $('e-bw').hidden = !!s && s.kind !== 'chords';
  F.forEach(k => { $('e-' + k).value = s ? (k === 'tags' ? (s.tags || []).join(', ') : s[k] ?? '') : d[k] ?? ''; });
  $('ed').showModal();
}
$('add').onclick = () => editor(null);
$('ed').addEventListener('input', e => { if (!editing && e.target.id !== 'file') ls.set('draft', Object.fromEntries(F.map(k => [k, $('e-' + k).value]))); });
$('e-body').addEventListener('change', () => { if (editing) return; const m = M.sheet($('e-body').value).meta; for (const k of ['title', 'artist', 'capo', 'tempo']) if (m[k] && !$('e-' + k).value) $('e-' + k).value = m[k]; });
$('e-x').onclick = () => $('ed').close();
$('e-ok').onclick = () => {
  const v = Object.fromEntries(F.map(k => [k, $('e-' + k).value]));
  if (!editing && !v.body.trim()) return toast('Paste a chord sheet or open a file first.');
  const m = M.sheet(v.body).meta, num = x => x === '' ? undefined : Math.max(0, +x || 0);
  const s = { ...(editing || { id: uid(), kind: 'chords' }), title: v.title.trim() || m.title || 'Untitled', artist: v.artist.trim() || m.artist || '', tags: [...new Set(v.tags.split(',').map(x => x.trim()).filter(Boolean))], capo: num(v.capo) ?? (editing ? 0 : m.capo ?? 0), tempo: num(v.tempo) ?? m.tempo ?? 0 };
  if (s.kind === 'chords') s.body = v.body; if (editing && s.capo !== editing.capo) delete s.capoNow;
  save(s, true); if (!editing) ls.set('draft', null); $('ed').close(); show(s.id);
};
$('e-del').onclick = () => { const s = editing; $('ed').close(); save({ ...s, deleted: true }); show(null); toast(`Deleted ${s.title}`, 'Undo', () => { const f = { ...s }; delete f.deleted; getLocal(s.id).then(x => { if (x) putFile(s.id, { ...x, synced: false }); save(f, true); show(s.id); }); }); };
$('pickf').onclick = () => $('file').click();
$('file').onchange = e => { const f = [...e.target.files]; e.target.value = ''; take(f); };
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) take([...e.dataTransfer.files]); });
const b64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(f); });
async function take(files) {
  let last = null, n = 0; const bad = [];
  for (const f of files) {
    const ext = (f.name.match(/\.([^.]+)$/) || ['', ''])[1].toLowerCase(), base = f.name.replace(/\.[^.]+$/, ''), [ar, ti] = / - /.test(base) ? base.split(/ - (.*)/) : ['', base];
    try {
      if (ext === 'json') { n += await restore(JSON.parse(await f.text())); continue; }
      if (/^(gp|gp3|gp4|gp5|gpx|xml|musicxml|mxl|pdf)$/.test(ext)) {
        if (f.size > 12e6) { bad.push(f.name + ' (over 12 MB)'); continue; }
        const b = await b64(f), s = { id: uid(), title: ti, artist: ar, kind: ext === 'pdf' ? 'pdf' : 'score', tags: [], parts: Math.ceil(b.length / PART) };
        await putFile(s.id, { b64: b }); save(s, true); last = s.id; n++;
      } else if (/^(txt|cho|chopro|chordpro|pro|crd|tab)$/.test(ext)) {
        const t = await f.text(), m = M.sheet(t).meta, s = { id: uid(), title: m.title || ti, artist: m.artist || ar, kind: 'chords', body: t, tags: [], capo: m.capo || 0, tempo: m.tempo || 0 };
        save(s, true); last = s.id; n++;
      } else bad.push(f.name);
    } catch (e) { console.error(e); bad.push(f.name); }
  }
  if (n) $('ed').close(); list(); if (last) { view('songs'); show(last); }
  toast((n ? `Added ${n} ${n === 1 ? 'song' : 'songs'}.` : '') + (bad.length ? ` Could not open ${bad.join(', ')}.` : ''));
}
async function restore(j) { let n = 0; if (!j || !Array.isArray(j.songs)) throw new Error('not a backup'); for (const s of j.songs) { if (!s || typeof s.id !== 'string' || !/^[\w-]+$/.test(s.id)) continue; const { file, ...r } = s; if (file) await putFile(r.id, { b64: file }); save(r); n++; } return n; }
$('e-bak').onclick = async () => {
  const o = []; for (const s of own.values()) if (!s.deleted) { const c = { ...s }; if (s.parts) try { c.file = await fileFor(s); } catch {} o.push(c); }
  if (!o.length) return toast('Nothing to back up yet. Add a song first.');
  const data = JSON.stringify({ app: 'music-stand', songs: o }), filename = 'music-stand-backup.json';
  try { const d = window.claude && claude.use ? await claude.use('downloads') : null; if (d) await d.save({ filename, data }); else if (!hosted) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = filename; a.click(); } else toast('Downloads are not available here.'); } catch { toast('Backup was not saved.'); }
};
let tt; function toast(t, act, fn) { const el = $('toast'); if (!t.trim()) return; ($('ed').open ? $('ed') : document.body).append(el); el.textContent = t; if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { el.hidden = true; fn(); }; el.append(b); } el.hidden = false; clearTimeout(tt); tt = setTimeout(() => el.hidden = true, 7000); }

// ===== Chord finder =====
let cr = ls.get('cr', 0), cq = ls.get('cq', 'm7'); const Q = ['', 'm', '7', 'maj7', 'm7', 'sus2', 'sus4', 'add9', '6', 'm6', '9', 'm9', 'maj9', '13', 'dim', 'dim7', 'm7b5', 'aug', '7#9', '7b9', '5'];
function finder() {
  const RN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], nm = RN[cr] + cq, c = M.parse(nm), fl = /b/.test(RN[cr]) || (cr === 5) || (/^(m|dim)/.test(cq) && !/^maj/.test(cq) && [0, 2, 5, 7].includes(cr));
  $('croot').innerHTML = RN.map((n, i) => `<button data-r="${i}" class="${i === cr ? 'on' : ''}">${n}</button>`).join('');
  $('cq').innerHTML = Q.map(q => `<button data-q="${q}" class="${q === cq ? 'on' : ''}">${q || 'major'}</button>`).join('');
  $('cname').textContent = nm; $('cnotes').textContent = 'Notes: ' + c.iv.map(i => M.name(c.root + i, fl)).join(', ') + '. Tap a shape to hear it.';
  $('cg').innerHTML = M.shapes(nm).map(v => diagram(v, nm, 150)).join('');
  const marks = {}, labels = {}; c.iv.forEach((i, j) => { const m = 48 + c.root + i; marks[m] = j ? 'r' : 'h'; labels[m] = M.name(m, fl); });
  keyboard($('ck'), { lo: 48, hi: 84, h: 170, marks, labels }); $('cplay').onclick = () => c.iv.forEach(i => play(48 + c.root + i, 'p', 0, .35));
  ls.set('cr', cr); ls.set('cq', cq);
}
$('croot').onclick = e => { const b = e.target.closest('button'); if (b) { cr = +b.dataset.r; finder(); } };
$('cq').onclick = e => { const b = e.target.closest('button'); if (b) { cq = b.dataset.q; finder(); } };

// ===== Piano practice =====
let pm = ls.get('pm', 'read'), clef = ls.get('clef', 'treble'), target = null, streak = 0, miss = ls.get('miss', {}), ks = ls.get('ks', 0), kt = ls.get('kt', 'Major');
const SC = { Major: [[0, 2, 4, 5, 7, 9, 11, 12]], 'Natural minor': [[0, 2, 3, 5, 7, 8, 10, 12]], 'Harmonic minor': [[0, 2, 3, 5, 7, 8, 11, 12]], 'Major pentatonic': [[0, 2, 4, 7, 9, 12]], 'Minor pentatonic': [[0, 3, 5, 7, 10, 12]], Blues: [[0, 3, 5, 6, 7, 10, 12]], Dorian: [[0, 2, 3, 5, 7, 9, 10, 12]], Mixolydian: [[0, 2, 4, 5, 7, 9, 10, 12]] };
const RNG = { treble: [60, 81], bass: [40, 60] }, isW = m => !BLK.includes(m % 12);
const stepOf = m => Math.floor(m / 12) * 7 + [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][m % 12];
async function clefFont() { try { await script('bravura.js'); if (!clefFont.f) { clefFont.f = new FontFace('BravuraUI', `url(${window.BRAVURA})`); document.fonts.add(await clefFont.f.load()); } } catch {} }
function staff(m) {
  const base = stepOf(clef === 'treble' ? 64 : 43), y = s => 130 - (s - base) * 8, s = stepOf(m), n = y(s); let g = '';
  for (let i = 0; i < 5; i++) g += `<path d="M20 ${130 - i * 16}H340" stroke="currentColor" stroke-width="1.6"/>`;
  for (let l = base - 2; l >= s; l -= 2) g += `<path d="M192 ${y(l)}H248" stroke="currentColor" stroke-width="1.6"/>`;
  for (let l = base + 10; l <= s; l += 2) g += `<path d="M192 ${y(l)}H248" stroke="currentColor" stroke-width="1.6"/>`;
  const up = s < base + 4;
  return `<svg viewBox="0 0 360 200" style="width:min(100%,520px);display:block;margin:auto" role="img" aria-label="Note on the ${clef} staff">${g}<text x="28" y="${clef === 'treble' ? 114 : 82}" font-family="BravuraUI" font-size="64" fill="currentColor">${clef === 'treble' ? '\uE050' : '\uE062'}</text><ellipse cx="220" cy="${n}" rx="11" ry="7.6" transform="rotate(-20 220 ${n})" fill="#d8203f"/><path d="M${up ? 230 : 210} ${n}v${up ? -54 : 54}" stroke="#d8203f" stroke-width="2.4"/></svg>`;
}
function nextNote() { const [a, b] = RNG[clef], c = []; for (let m = a; m <= b; m++) if (isW(m) && m !== target) for (let i = 0; i <= Math.min(4, miss[m] || 0); i++) c.push(m); target = c[Math.floor(Math.random() * c.length)]; }
function piano() {
  document.querySelectorAll('#pm button').forEach(b => b.classList.toggle('on', b.dataset.m === pm)); const top = $('ptop'), h = Math.min(230, Math.max(150, innerHeight * .28)), small = innerWidth < 700;
  if (pm === 'read') {
    if (!target || target < RNG[clef][0] || target > RNG[clef][1]) nextNote(); clefFont();
    const draw = msg => { top.innerHTML = `<div class="row"><div class="grp"><button data-c="treble" class="${clef === 'treble' ? 'on' : ''}">Treble</button><button data-c="bass" class="${clef === 'bass' ? 'on' : ''}">Bass</button></div><span class="grow">${msg}</span><b>${streak} in a row</b></div>${staff(target)}`; };
    draw('Play the note you see.');
    const [a, b] = RNG[clef]; let wait = false;
    keyboard($('pk'), { lo: clef === 'treble' ? 60 : 40, hi: clef === 'treble' ? 83 : 60, h, on(m, el) {
      if (wait) return;
      if (m === target) { wait = true; streak++; if (miss[m]) miss[m]--; el.classList.add('ok'); draw('Yes, that is ' + M.name(m) + '.'); const el2 = el; setTimeout(() => { wait = false; el2.classList.remove('ok'); if (pm !== 'read') return; nextNote(); draw('Play the note you see.'); }, 550); }
      else { streak = 0; miss[target] = Math.min(4, (miss[target] || 0) + 2); draw(M.mod(m) === M.mod(target) ? 'Right letter, wrong octave.' : `That was ${M.name(m)}. The note is ${m > target ? 'lower' : 'higher'}.`); }
      ls.set('miss', miss);
    } });
  } else if (pm === 'scale') {
    const iv = SC[kt][0], fl = M.useFlats({ root: ks, mode: /minor|Blues|Dorian/i.test(kt) ? 'm' : '' }), marks = {}, labels = {}, ns = iv.map(i => 60 + ks + i);
    ns.forEach((m, i) => { marks[m] = i === 0 || i === ns.length - 1 ? 'h' : 'r'; labels[m] = M.name(m, fl); });
    top.innerHTML = `<div class="row"><select id="ks" aria-label="Key">${[...Array(12)].map((_, i) => `<option value="${i}" ${i === ks ? 'selected' : ''}>${M.name(i, [1, 3, 8, 10].includes(i))}</option>`).join('')}</select><select id="kt" aria-label="Scale">${Object.keys(SC).map(k => `<option ${k === kt ? 'selected' : ''}>${k}</option>`).join('')}</select><button class="go" id="kp">Play it</button></div><div class="n" style="font-size:clamp(28px,6vw,60px);font-weight:700;margin:40px 0 10px">${ns.map(m => M.name(m, fl)).join('  ')}</div><p class="mute">Blue is the home note.</p>`;
    keyboard($('pk'), { lo: small ? 60 : 48, hi: 84, h, marks, labels }); $('kp').onclick = () => ns.forEach((m, i) => play(m, 'p', i * .32, .45));
    $('ks').onchange = e => { ks = +e.target.value; ls.set('ks', ks); piano(); }; $('kt').onchange = e => { kt = e.target.value; ls.set('kt', kt); piano(); };
  } else {
    top.innerHTML = '<p>Hold three or more keys to name the chord.</p><div class="n" id="fc" style="font-size:min(22vw,120px);font-weight:700;min-height:1.1em"></div><p id="fn" class="mute"></p>';
    keyboard($('pk'), { lo: small ? 60 : 48, hi: 84, h, on(m, el, k) { $('fc').textContent = M.identify(k) || (k.length < 3 ? k.map(x => M.name(x)).join(' ') : '?'); $('fn').textContent = [...k].sort((a, b) => a - b).map(x => M.name(x) + (Math.floor(x / 12) - 1)).join('  '); } });
  }
}
$('pm').onclick = e => { const b = e.target.closest('button'); if (b) { pm = b.dataset.m; ls.set('pm', pm); piano(); } };
$('ptop').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { clef = b.dataset.c; ls.set('clef', clef); target = null; piano(); } };

// ===== Tuner =====
const TN = { Standard: [40, 45, 50, 55, 59, 64], 'Half step down': [39, 44, 49, 54, 58, 63], 'Drop D': [38, 45, 50, 55, 59, 64], DADGAD: [38, 45, 50, 55, 57, 62], 'Open G': [38, 43, 50, 55, 59, 62], 'Open D': [38, 45, 50, 54, 57, 62], Chromatic: [] };
let mic = null; $('tun').innerHTML = Object.keys(TN).map(k => `<option>${k}</option>`).join(''); $('tun').value = ls.get('tun', 'Standard');
function strings(hot) { const f = /down/.test($('tun').value), t = TN[$('tun').value]; $('strs').innerHTML = (t.length ? t : [57, 60, 64, 69]).map(m => `<button data-m="${m}" class="${m === hot ? 'on' : ''}">${M.name(m, f)}${Math.floor(m / 12) - 1}</button>`).join(''); }
$('tun').onchange = () => { ls.set('tun', $('tun').value); strings(); };
$('strs').onclick = e => { const b = e.target.closest('button'); if (b) play(+b.dataset.m, 'g', 0, .8); };
function pitch(x, sr) { // YIN
  let e = 0; for (const v of x) e += v * v; if (e / x.length < 1e-5) return 0;
  const hi = Math.floor(sr / 60), lo = Math.floor(sr / 1100), W = x.length - hi, d = new Float32Array(hi + 1); let sum = 0;
  for (let t = 1; t <= hi; t++) { let s = 0; for (let i = 0; i < W; i++) { const q = x[i] - x[i + t]; s += q * q; } sum += s; d[t] = sum ? s * t / sum : 1; }
  for (let t = lo; t < hi; t++) if (d[t] < .13) { while (t + 1 < hi && d[t + 1] < d[t]) t++; const a = d[t - 1], b = d[t], c = d[t + 1], k = a + c - 2 * b; return sr / (t + (k ? (a - c) / (2 * k) : 0)); }
  return 0;
}
window.__pitch = pitch;
async function micOn() {
  if (!navigator.mediaDevices?.getUserMedia) throw 0;
  try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch {}
  audio(); const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  const src = ac.createMediaStreamSource(st), an = ac.createAnalyser(); an.fftSize = 4096; src.connect(an); const x = new Float32Array(4096); let hist = [], lastHot = -1;
  const id = setInterval(() => {
    an.getFloatTimeDomainData(x); const f = pitch(x, ac.sampleRate); if (!f) return;
    hist.push(69 + 12 * Math.log2(f / 440)); if (hist.length > 5) hist.shift(); const m = [...hist].sort((a, b) => a - b)[hist.length >> 1];
    const t = TN[$('tun').value], near = t.length ? t.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a) : Math.round(m), c = Math.round((m - near) * 100), ok = Math.abs(c) <= 4;
    $('note').textContent = M.name(near, /down/.test($('tun').value)); $('nd').style.left = 50 + Math.max(-50, Math.min(50, c)) + '%'; $('nd').className = ok ? 'ok' : '';
    $('tmsg').textContent = ok ? 'In tune' : `${Math.abs(c)} cents ${c < 0 ? 'flat, tighten' : 'sharp, loosen'}`; if (near !== lastHot) strings(lastHot = near);
  }, 70);
  mic = () => { clearInterval(id); st.getTracks().forEach(t => t.stop()); src.disconnect(); mic = null; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} $('mic').textContent = 'Start listening'; $('tmsg').textContent = 'Pluck one string at a time, or tap a string below to hear its pitch.'; };
  $('mic').textContent = 'Stop listening'; $('tmsg').textContent = 'Listening. Pluck a string.';
}
$('mic').onclick = () => mic ? mic() : micOn().catch(() => { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} $('tmsg').textContent = 'The microphone is not available here. In the Claude app it is blocked, so open this page in Safari. You can still tap a string and tune by ear.'; });

// ===== Metronome =====
let bpm = ls.get('bpm', 90), mt = null, nt = 0, bi = 0, taps = [];
function setBpm(v) { bpm = Math.max(30, Math.min(240, Math.round(v))); $('bpm').textContent = bpm; $('mr').value = bpm; ls.set('bpm', bpm); }
const beats = () => { $('beats').innerHTML = '<i></i>'.repeat(+$('mb').value); };
function click(t, lvl) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = [1000, 1500, 2100][lvl]; g.gain.setValueAtTime([.18, .4, .6][lvl], t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(g).connect(out); o.start(t); o.stop(t + .06); }
function metro(on) {
  clearInterval(mt); mt = null; $('mgo').textContent = on ? 'Stop' : 'Start'; if (!on) { document.querySelectorAll('#beats i').forEach(x => x.className = ''); return; }
  audio(); nt = ac.currentTime + .1; bi = 0;
  mt = setInterval(() => { const sub = +$('ms').value, n = +$('mb').value; if (nt < ac.currentTime - .5) nt = ac.currentTime + .05; while (nt < ac.currentTime + .15) { const b = Math.floor(bi / sub) % n, main = bi % sub === 0; click(nt, main ? (b === 0 ? 2 : 1) : 0); if (main) setTimeout(() => { if (mt) document.querySelectorAll('#beats i').forEach((x, i) => x.className = i === b ? 'a' : ''); }, (nt - ac.currentTime) * 1000); nt += 60 / bpm / sub; bi++; } }, 25);
}
$('mgo').onclick = () => metro(!mt); $('mr').oninput = e => setBpm(+e.target.value); $('mb').onchange = () => { bi = 0; beats(); }; $('ms').onchange = () => { bi = 0; };
$('metro').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) setBpm(bpm + +b.dataset.d); });
$('tap').onpointerdown = () => { const t = performance.now(); if (taps.length && t - taps[taps.length - 1] > 2000) taps = []; taps.push(t); if (taps.length > 6) taps.shift(); if (taps.length > 1) setBpm(60000 * (taps.length - 1) / (t - taps[0])); };

// ===== Tabs and start =====
function view(v) {
  document.querySelectorAll('main>section').forEach(s => s.hidden = s.id !== v); document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); ls.set('view', v);
  if (v !== 'songs') { scroll(false); if (api) api.pause(); } if (v !== 'tuner' && mic) mic();
  if (v === 'chords') finder(); if (v === 'piano') piano(); if (v === 'tuner') strings();
}
$('nav').onclick = e => { const b = e.target.closest('[data-v]'); if (b) view(b.dataset.v); };
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; if (!$('piano').hidden) piano(); if (!$('songs').hidden) drawDock(); });
setBpm(bpm); beats(); view(ls.get('view', 'songs'));
open.then(async d => {
  idb = d; if (d) try { (await tx('songs', o => o.getAll(), 'readonly')).forEach(s => own.has(s.id) || own.set(s.id, s)); } catch {}
  const last = ls.get('last', 'st-rising-sun'); if (!cur) show(get(last) && innerWidth > 820 ? last : innerWidth > 820 && get('st-rising-sun') ? 'st-rising-sun' : null); connect();
});
if (!hosted && 'serviceWorker' in navigator && location.protocol !== 'file:') { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.json'; document.head.append(l); const i = document.createElement('link'); i.rel = 'apple-touch-icon'; i.href = 'icon.png'; document.head.append(i); navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.storage?.persist?.(); }
}

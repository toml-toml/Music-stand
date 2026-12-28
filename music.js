// Pure music logic: chords, transposing, guitar shapes, chord-sheet parsing. No DOM in here.
(function (root) {
const SHARP = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const FLAT = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const LET = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const mod = n => ((n % 12) + 12) % 12;
const pc = s => mod(LET[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0));
const name = (p, flat) => (flat ? FLAT : SHARP)[mod(p)];

const RE = /^([A-G])([#b]?)((?:maj|min|dim|aug|sus|add|omit|no|alt|m|M|\d+|#|b|\+|-|°|ø|Δ|\(|\)|,)*)(?:\/([A-G][#b]?))?$/;

function intervals(q) {
  let s = q.replace(/[(),]/g, '').replace(/Δ7?/, 'maj7').replace(/^min/, 'm').replace(/^-/, 'm').replace(/^°/, 'dim').replace(/^ø7?/, 'm7b5').replace(/^M(?=\d|$)/, 'maj').replace('mM7', 'mmaj7');
  let third = 4, fifth = 7; const ext = new Set();
  if (/^m(?!aj)/.test(s)) { third = 3; s = s.slice(1); }
  if (s === '5') return [0, 7];
  let dim = false;
  if (/^dim/.test(s)) { dim = true; third = 3; fifth = 6; s = s.slice(3); }
  if (/^(aug|\+)/.test(s)) { fifth = 8; s = s.replace(/^(aug|\+)/, ''); }
  if (/alt/.test(s)) { ext.add(10); ext.add(13); fifth = 8; s = s.replace('alt', ''); s = s.replace(/^7/, ''); }
  let sus = s.match(/sus(2|4)?/); s = s.replace(/sus(2|4)?/, '');
  const adds = [...s.matchAll(/add([#b]?)(\d+)/g)]; s = s.replace(/add[#b]?\d+/g, '');
  const no = [...s.matchAll(/(?:no|omit)(\d)/g)].map(m => m[1]); s = s.replace(/(?:no|omit)\d/g, '');
  const maj = /^maj/.test(s); s = s.replace(/^maj/, '');
  const deg = {2:14,4:17,6:9,9:14,11:17,13:21};
  const n = (s.match(/^\d+/) || [''])[0]; s = s.slice(n.length);
  if (n === '6' || n === '69') { ext.add(9); if (n === '69') ext.add(14); }
  else if (['7','9','11','13'].includes(n)) {
    ext.add(maj ? 11 : dim ? 9 : 10);
    if (n !== '7') ext.add(14);
    if (n === '11') ext.add(17);
    if (n === '13') ext.add(21);
  } else if (deg[n]) ext.add(deg[n]);
  for (const m of s.matchAll(/([#b+-])(\d+)/g)) {
    const d = /[#+]/.test(m[1]) ? 1 : -1;
    if (m[2] === '5') fifth = 7 + d; else if (deg[m[2]]) { ext.delete(deg[m[2]]); ext.add(deg[m[2]] + d); }
  }
  if (/\+$/.test(s)) fifth = 8;
  for (const a of adds) if (deg[a[2]]) ext.add(deg[a[2]] + (a[1] === '#' ? 1 : a[1] === 'b' ? -1 : 0));
  const out = [0];
  if (sus) out.push(sus[1] === '2' ? 2 : 5); else if (!no.includes('3')) out.push(third);
  if (!no.includes('5')) out.push(fifth);
  return [...out, ...[...ext].sort((a, b) => a - b)];
}

function parse(sym) {
  const m = RE.exec(sym);
  if (!m) return null;
  const q = m[3];
  if ((q.match(/\(/g) || []).length !== (q.match(/\)/g) || []).length) return null;
  return { sym, root: pc(m[1] + m[2]), q, bass: m[4] ? pc(m[4]) : null, iv: intervals(q) };
}
const isMinor = c => c.iv.includes(3);

function shift(sym, n, flat) {
  if (!n) return sym;
  const c = parse(sym);
  if (!c) return sym;
  return name(c.root + n, flat) + c.q + (c.bass != null ? '/' + name(c.bass + n, flat) : '');
}
function simplify(sym) {
  const c = parse(sym);
  if (!c) return sym;
  const r = sym.match(/^[A-G][#b]?/)[0];
  if (c.iv.includes(3) && c.iv.includes(6)) return r + 'dim';
  if (c.iv.includes(8) && !c.iv.includes(7)) return r + 'aug';
  return r + (isMinor(c) ? 'm' : '');
}

// Best-fitting key from the chords used
function key(syms) {
  const cs = syms.map(parse).filter(Boolean);
  if (!cs.length) return null;
  let best = null;
  const maj = {0:0,2:1,4:1,5:0,7:0,9:1}, min = {0:1,3:0,5:1,7:1,8:0,10:0};
  for (let k = 0; k < 12; k++) for (const [mode, map] of [['', maj], ['m', min]]) {
    let s = 0;
    for (const c of cs) {
      const d = mod(c.root - k);
      if (d in map) s += (isMinor(c) ? 1 : 0) === map[d] ? 1 : 0.2;
      if (mode && d === 7 && !isMinor(c)) s += 0.7;
      if (d === 0 && isMinor(c) === !!mode) s += 0.15;
    }
    s /= cs.length;
    const f = cs[0], l = cs[cs.length - 1];
    if (f.root === k && isMinor(f) === !!mode) s += 0.12;
    if (l.root === k && isMinor(l) === !!mode) s += 0.12;
    if (!best || s > best.s) best = { s, root: k, mode };
  }
  return best;
}
const useFlats = k => !!k && [5, 10, 3, 8, 1].includes(mod(k.root + (k.mode ? 3 : 0)));

// ---- Guitar shapes ----
const TUNING = [40, 45, 50, 55, 59, 64];
const COMMON = {
  'C':'x32010','D':'xx0232','E':'022100','F':'133211','G':'320003','A':'x02220','B':'x24442',
  'Am':'x02210','Bm':'x24432','Cm':'x35543','Dm':'xx0231','Em':'022000','Fm':'133111','Gm':'355333',
  'C7':'x32310','D7':'xx0212','E7':'020100','F7':'131211','G7':'320001','A7':'x02020','B7':'x21202',
  'Cmaj7':'x32000','Dmaj7':'xx0222','Emaj7':'021100','Fmaj7':'xx3210','Gmaj7':'320002','Amaj7':'x02120','Bmaj7':'x24342',
  'Am7':'x02010','Bm7':'x20202','Dm7':'xx0211','Em7':'022030','F#m':'244222','F#':'244322','Bb':'x13331','C#m':'x46654','G#m':'466444',
  'Dsus4':'xx0233','Dsus2':'xx0230','Asus4':'x02230','Asus2':'x02200','Esus4':'022200','Cadd9':'x32030','G/B':'x20003','D/F#':'2x0232','C/G':'332010','Am/G':'3x2210','C/B':'x22010'
};
// Movable shapes as frets relative to the root fret on the low E, A or D string
const MOVE = [
  [0, {'':'0 2 2 1 0 0',m:'0 2 2 0 0 0','7':'0 2 0 1 0 0',m7:'0 2 0 0 0 0',maj7:'0 x 1 1 0 x',sus4:'0 2 2 2 0 0','6':'0 x 2 1 2 x','9':'0 2 0 1 0 2',m9:'0 2 0 0 0 2','13':'0 x 0 1 2 2',m7b5:'0 x 0 0 -1 x','7sus4':'0 2 0 2 0 0','5':'0 2 2 x x x',aug:'0 x 2 1 1 x'}],
  [1, {'':'x 0 2 2 2 0',m:'x 0 2 2 1 0','7':'x 0 2 0 2 0',m7:'x 0 2 0 1 0',maj7:'x 0 2 1 2 0',sus4:'x 0 2 2 3 0',sus2:'x 0 2 2 0 0','6':'x 0 2 2 2 2',m7b5:'x 0 1 0 1 x',dim7:'x 0 1 -1 1 x','9':'x 0 -1 0 0 0','7#9':'x 0 -1 0 1 x','7b9':'x 0 -1 0 -1 x',dim:'x 0 1 2 1 x',m9:'x 0 -2 0 0 x',maj9:'x 0 -1 1 0 x','7sus4':'x 0 2 0 3 0','5':'x 0 2 2 x x',aug:'x 0 3 2 2 x',m6:'x 0 2 2 1 2'}],
  [2, {'':'x x 0 2 3 2',m:'x x 0 2 3 1','7':'x x 0 2 1 2',m7:'x x 0 2 1 1',maj7:'x x 0 2 2 2',dim7:'x x 0 1 0 1',sus4:'x x 0 2 3 3',sus2:'x x 0 2 3 0',m7b5:'x x 0 1 1 1'}]
];
// no open strings hiding between fretted ones above the 3rd fret, no wide low stretches
const tidy = v => { const p = v.fr.filter(x => x > 0), lo = Math.min(...p), hi = Math.max(...p); return !(v.fr.includes(0) && hi > 3) && !(lo < 3 && hi - lo > 2); };
function barreOf(fr) {
  const press = fr.filter(v => v > 0);
  if (press.length < 4) return null;
  const lo = Math.min(...press), a = fr.indexOf(lo), b = fr.lastIndexOf(lo);
  return a < b && fr.slice(a, b + 1).every(v => v >= lo) ? [a, b, lo] : null;
}
const cache = {};
function shapes(sym) {
  if (cache[sym]) return cache[sym];
  const c = parse(sym);
  if (!c) return [];
  const pcs = [...new Set(c.iv.map(i => mod(c.root + i)))];
  const bass = c.bass != null ? c.bass : c.root;
  const need = c.iv.filter((v, i) => !(c.iv.length > 3 && v === 7) && !(c.iv.length > 4 && (v === 17 || (v === 14 && c.iv.length > 5)))).map(i => mod(c.root + i));
  const found = new Map();
  for (let f = 1; f <= 10; f++) {
    const opts = TUNING.map(t => {
      const o = [-1];
      for (const fr of [0, f, f + 1, f + 2, f + 3]) if (pcs.includes(mod(t + fr)) || mod(t + fr) === bass) o.push(fr);
      return o;
    });
    const cur = [];
    const go = s => {
      if (s === 6) { consider(cur.slice()); return; }
      for (const o of opts[s]) {
        if (o < 0 && cur.some(x => x >= 0) && s < 5) continue;
        cur.push(o); go(s + 1); cur.pop();
      }
    };
    go(0);
  }
  function consider(fr) {
    const id = fr.join();
    if (found.has(id)) return;
    const on = fr.map((v, i) => [v, i]).filter(x => x[0] >= 0);
    if (on.length < Math.min(4, 3 + (need.length > 3 ? 1 : 0))) return;
    if (mod(TUNING[on[0][1]] + on[0][0]) !== bass) return;
    const have = new Set(on.map(([v, i]) => mod(TUNING[i] + v)));
    if (!need.every(p => have.has(p))) return;
    const press = on.filter(x => x[0] > 0);
    const lo = press.length ? Math.min(...press.map(x => x[0])) : 0;
    const hi = press.length ? Math.max(...press.map(x => x[0])) : 0;
    if (hi - lo > 3) return;
    const atLo = press.filter(x => x[0] === lo).map(x => x[1]);
    let fingers = press.length, barre = null;
    if (atLo.length > 1 && press.length > 3) {
      const a = atLo[0], b = atLo[atLo.length - 1];
      if (fr.slice(a, b + 1).every(v => v >= lo)) { barre = [a, b, lo]; fingers = press.length - atLo.length + 1; }
    }
    if (fingers > 4) return;
    const opens = on.length - press.length;
    if (opens && lo > 4) return;
    found.set(id, { fr, barre, score: lo * 1.6 + fingers * 1.1 + (hi - lo) * 0.9 + (barre ? 1.5 : 0) + (6 - on.length) * 1.8 - (opens ? 1 : 0) });
  }
  let list = [...found.values()].sort((a, b) => a.score - b.score);
  // keep the best couple per position so alternatives feel different
  const seen = {}, out = [];
  for (const v of list) {
    const p = Math.min(...v.fr.filter(x => x > 0), 99);
    if ((seen[p] = (seen[p] || 0) + 1) <= 2) out.push(v);
    if (out.length >= 9) break;
  }
  const canon = name(c.root) + c.q + (c.bass != null ? '/' + name(c.bass) : '');
  const k = COMMON[sym] || COMMON[canon] || COMMON[canon.replace('A#', 'Bb')];
  if (k) {
    const fr = [...k].map(x => x === 'x' ? -1 : +x), id = fr.join();
    const hit = found.get(id);
    const rest = out.filter(v => v.fr.join() !== id);
    out.length = 0; out.push(hit || { fr, barre: null, score: 0 }, ...rest);
  }
  if (c.bass == null || c.bass === c.root) {
    const q = {'min':'m','maj':'','M7':'maj7','min7':'m7','+':'aug'}[c.q] ?? c.q, mv = [];
    for (const [st, set] of MOVE) if (set[q]) {
      const rel = set[q].split(' ');
      let r = mod(c.root - TUNING[st]);
      if (Math.min(...rel.filter(x => x !== 'x').map(Number)) + r < 0) r += 12;
      if (r > 11) continue;
      const fr = rel.map(x => x === 'x' ? -1 : +x + r);
      mv.push({ fr, barre: barreOf(fr) });
    }
    mv.sort((a, b) => Math.max(...a.fr) - Math.max(...b.fr));
    const ids = new Set(), first = k ? out.slice(0, 1) : [];
    const all = [...first, ...mv, ...out.slice(first.length).filter(tidy)].filter(v => !ids.has(v.fr.join()) && ids.add(v.fr.join()));
    if (all.length) { out.length = 0; out.push(...all); }
  }
  return cache[sym] = out.slice(0, 6);
}

// ---- Piano voicings: right-hand notes, inversion n, near middle C ----
function voicing(c, inv) {
  let iv = [...new Set(c.iv.map(mod))].sort((a, b) => a - b);
  if (iv.length > 4) iv = iv.filter(v => v !== 7);
  let notes = iv.map(v => 60 + c.root + v);
  for (let i = 0; i < mod12(inv, notes.length); i++) notes.push(notes.shift() + 12);
  while (notes[0] > 66) notes = notes.map(n => n - 12);
  while (notes[0] < 55) notes = notes.map(n => n + 12);
  return notes;
}
const mod12 = (n, m) => ((n % m) + m) % m;
function smooth(c, prev) { // inversion that moves the hand least
  if (!prev) return 0;
  const n = Math.min(4, new Set(c.iv.map(mod)).size), avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  let b = 0, bd = 1e9;
  for (let i = 0; i < n; i++) {
    const v = voicing(c, i), d = Math.abs(avg(v) - avg(prev)) + v.filter(x => !prev.includes(x)).length * 0.5;
    if (d < bd) { bd = d; b = i; }
  }
  return b;
}

function identify(midis) {
  const p = [...new Set(midis.map(mod))];
  if (p.length < 3) return '';
  const low = mod(Math.min(...midis)); let best = '';
  let bs = 99;
  for (const q of ['','m','7','maj7','m7','dim','aug','sus4','sus2','6','m6','dim7','m7b5','add9','9','maj9','m9','mmaj7','7sus4'])
    for (const r of p) {
      const s = new Set(intervals(q).map(i => mod(r + i)));
      if (s.size === p.length && p.every(x => s.has(x))) {
        const sc = (r === low ? 0 : 5) + q.length * 0.5;
        if (sc < bs) { bs = sc; best = name(r) + q + (r === low ? '' : '/' + name(low)); }
      }
    }
  return best;
}

// ---- Chord-sheet parser: chords over lyrics, ChordPro, or plain tab ----
const SKIP = /^(\||\|\||:|\|:|:\||-+|–|%|\*|x\d+|\d+x|\(x?\d+x?\)|N\.?C\.?|\.{2,}|\/+|,)$/i;
const clean = t => t.replace(/^[(|]+|[)|,*]+$/g, m => m === ')' ? ')' : '');
const tok = t => { if (parse(t)) return t; const u = clean(t); return parse(u) ? u : t.startsWith('(') && parse(t.slice(1).replace(/\)$/, '')) ? t.slice(1).replace(/\)$/, '') : null; };
function isChordLine(l) {
  const t = l.trim().split(/\s+/).filter(Boolean);
  if (!t.length) return false;
  let n = 0;
  for (const x of t) { if (tok(x)) n++; else if (!SKIP.test(x)) return false; }
  return n > 0;
}
const isTab = l => /^\s*(?:[A-Ga-g][#b]?\s*)?[|:]?[-–]*[\w\-–|\/\\~^()<>.*:=\s]*$/.test(l) && (l.match(/[-–]/g) || []).length >= 6 && /[|]|^\s*[A-Ga-g][#b]?\s*-/.test(l);
const SECT = /^\s*\[([^\]]{2,40})\]\s*(.*)$/;

function sheet(text) {
  const meta = {}, out = [];
  const lines = text.replace(/\r/g, '').replace(/\t/g, '    ').replace(/\u00a0/g, ' ').replace(/\[\/?tab\]/gi, '').replace(/\[ch\](.*?)\[\/ch\]/gi, '$1').split('\n');
  const chordAt = l => [...l.matchAll(/\S+/g)].map(m => {
    const c = tok(m[0]);
    return { at: m.index, t: m[0], c };
  });
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].replace(/\s+$/, '');
    let m = /^\s*\{\s*([\w-]+)\s*(?::\s*(.*?))?\s*\}\s*$/.exec(l);
    if (m) {
      const k = m[1].toLowerCase(), v = m[2] || '';
      if (k === 't' || k === 'title') meta.title = v;
      else if (['st', 'subtitle', 'artist'].includes(k)) meta.artist = v;
      else if (k === 'capo') meta.capo = parseInt(v) || 0;
      else if (k === 'tempo') meta.tempo = parseInt(v) || 0;
      else if (/^(soc|start_of_chorus)$/.test(k)) out.push({ type: 'head', text: v || 'Chorus' });
      else if (/^(sov|start_of_verse)$/.test(k)) out.push({ type: 'head', text: v || 'Verse' });
      else if (/^(sob|start_of_bridge)$/.test(k)) out.push({ type: 'head', text: v || 'Bridge' });
      else if (/^(c|comment|ci|cb)$/.test(k)) out.push({ type: 'head', text: v });
      continue;
    }
    if (!l.trim()) { if (out.length && out[out.length - 1].type !== 'gap') out.push({ type: 'gap' }); continue; }
    m = SECT.exec(l);
    if (m && !parse(m[1]) && !/\[/.test(m[2])) {
      out.push({ type: 'head', text: m[1] });
      if (!m[2].trim()) continue;
      lines[i] = m[2]; i--; continue;
    }
    if (isTab(l)) {
      const last = out[out.length - 1];
      if (last && last.type === 'tab') last.lines.push(l); else out.push({ type: 'tab', lines: [l] });
      continue;
    }
    if (/\[[^\]]+\]/.test(l) && [...l.matchAll(/\[([^\]]+)\]/g)].some(x => parse(x[1]))) { // ChordPro
      let lyr = ''; const ch = [];
      l.split(/(\[[^\]]+\])/).forEach(p => {
        const b = /^\[([^\]]+)\]$/.exec(p);
        if (b && parse(b[1])) ch.push({ at: lyr.length, t: b[1], c: b[1] }); else lyr += p;
      });
      out.push({ type: 'line', lyric: lyr, chords: ch }); continue;
    }
    if (isChordLine(l)) {
      const nx = lines[i + 1] || '';
      const pair = nx.trim() && !isChordLine(nx) && !isTab(nx) && !SECT.test(nx) && !/^\s*\{/.test(nx);
      out.push({ type: 'line', lyric: pair ? nx.replace(/\s+$/, '') : '', chords: chordAt(l) });
      if (pair) i++;
      continue;
    }
    m = /^\s*(?:capo)\s*[:=]?\s*(?:on\s*)?(\d+)/i.exec(l);
    if (m && meta.capo == null) { meta.capo = +m[1]; if (/^\s*capo\s*[:=]?\s*(on\s*)?\d+(st|nd|rd|th)?\s*(fret)?\s*$/i.test(l)) continue; }
    out.push({ type: 'line', lyric: l, chords: [] });
  }
  while (out.length && out[out.length - 1].type === 'gap') out.pop();
  const seq = [];
  out.forEach(b => (b.chords || []).forEach(c => c.c && seq.push(c.c)));
  return { meta, blocks: out, seq };
}

// ---- Theory: interval names, correct spelling, chord families ----
const LAB = {0:'1',1:'♭2',2:'2',3:'♭3',4:'3',5:'4',6:'♭5',7:'5',8:'♯5',9:'6',10:'♭7',11:'7',13:'♭9',14:'9',15:'♯9',17:'11',18:'♯11',20:'♭13',21:'13'};
const NAT = ['C','D','E','F','G','A','B'];
function tones(sym) { // [{iv, lab, note, role}]
  const c = parse(sym); if (!c) return [];
  const r = sym.match(/^[A-G][#b]?/)[0], dim7 = c.iv.includes(6) && c.iv.includes(9) && c.iv.includes(3) && c.iv.length === 4;
  return c.iv.map(iv => {
    const lab = dim7 && iv === 9 ? '♭♭7' : LAB[iv], deg = +lab.replace(/\D/g, '');
    const L = NAT[(NAT.indexOf(r[0]) + deg - 1) % 7]; let d = mod(c.root + iv - LET[L]); if (d > 6) d -= 12;
    return { iv, lab, pc: mod(c.root + iv), note: L + (d > 0 ? '♯'.repeat(d) : '♭'.repeat(-d)), role: deg === 1 ? 'r1' : [3, 2, 4].includes(deg) ? 'r3' : deg === 5 ? 'r5' : [7, 6].includes(deg) ? 'r7' : 'r9' };
  });
}
const FAMILIES = [
  ['Triads', 'Three notes. Everything else is built on these.', [['', 'Major', 'Bright, settled', 'Root, 3rd and 5th of the major scale.'], ['m', 'Minor', 'Sad, serious', 'A major chord with the 3rd lowered one fret.'], ['dim', 'Diminished', 'Tense, wants to move', 'A minor chord with the 5th lowered too.'], ['aug', 'Augmented', 'Dreamy, unsettled', 'A major chord with the 5th raised.'], ['5', 'Power chord', 'Neutral, heavy', 'Root and 5th only, no 3rd.']]],
  ['Sevenths', 'A triad plus one more note stacked on top.', [['7', 'Dominant 7', 'Bluesy, pulls home', 'Major chord plus the flat 7. Resolves up a 4th.'], ['maj7', 'Major 7', 'Warm, jazzy', 'Major chord plus the natural 7, one fret below the root.'], ['m7', 'Minor 7', 'Smooth, mellow', 'Minor chord plus the flat 7.'], ['m7b5', 'Half diminished', 'Dark, unresolved', 'Diminished chord plus the flat 7. The ii chord in minor keys.'], ['dim7', 'Diminished 7', 'Suspenseful', 'Diminished chord plus the double-flat 7. Every note is three frets apart.'], ['mmaj7', 'Minor major 7', 'Mysterious', 'Minor chord with the natural 7.']]],
  ['Suspended and added', 'Swap the 3rd out, or add a color note without a 7th.', [['sus2', 'Sus 2', 'Open, airy', 'The 3rd is replaced by the 2nd.'], ['sus4', 'Sus 4', 'Waiting to land', 'The 3rd is replaced by the 4th. Resolves to major.'], ['7sus4', '7 sus 4', 'Floating', 'Dominant 7 with the 4th in place of the 3rd.'], ['add9', 'Add 9', 'Sparkly', 'Major chord plus the 9th, which is the 2nd an octave up.'], ['madd9', 'Minor add 9', 'Wistful', 'Minor chord plus the 9th.'], ['6', 'Six', 'Sweet, vintage', 'Major chord plus the 6th.'], ['m6', 'Minor 6', 'Smoky', 'Minor chord plus the 6th.'], ['69', 'Six nine', 'Lush ending', 'Major chord plus the 6th and 9th.']]],
  ['Extended', 'Keep stacking 3rds past the 7th. Guitarists drop the 5th to reach them.', [['9', 'Nine', 'Funky', 'Dominant 7 plus the 9th.'], ['maj9', 'Major 9', 'Lush', 'Major 7 plus the 9th.'], ['m9', 'Minor 9', 'Silky', 'Minor 7 plus the 9th.'], ['11', 'Eleven', 'Suspended, wide', 'Dominant 9 plus the 11th.'], ['m11', 'Minor 11', 'Spacious', 'Minor 9 plus the 11th.'], ['13', 'Thirteen', 'Big, jazzy', 'Dominant 9 plus the 13th.']]],
  ['Altered', 'Dominant 7 chords with a bent note, for extra pull.', [['7b9', '7 flat 9', 'Dramatic', 'Dominant 7 plus a lowered 9th.'], ['7#9', '7 sharp 9', 'Gritty, the Hendrix chord', 'Dominant 7 plus a raised 9th.'], ['7b5', '7 flat 5', 'Sour, sliding', 'Dominant 7 with a lowered 5th.'], ['7#5', '7 sharp 5', 'Stretched', 'Dominant 7 with a raised 5th.'], ['maj7#11', 'Major 7 sharp 11', 'Floating, bright', 'Major 7 plus the raised 11th.']]]
];
// Names for the 12 roots, as they are usually written
const ROOTS = ['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'], MROOTS = ['C','C#','D','Eb','E','F','F#','G','G#','A','Bb','B'];
const rootName = (p, minor) => (minor ? MROOTS : ROOTS)[mod(p)];
// The seven chords of a key: [numeral, symbol]
function inKey(root, minor) {
  const k = minor ? [[0,'m','i'],[2,'dim','ii°'],[3,'','III'],[5,'m','iv'],[7,'m','v'],[8,'','VI'],[10,'','VII']] : [[0,'','I'],[2,'m','ii'],[4,'m','iii'],[5,'','IV'],[7,'','V'],[9,'m','vi'],[11,'dim','vii°']];
  const T = tones(rootName(root, minor) + (minor ? 'm' : '')), r = rootName(root, minor), deg = minor ? ['1','2','♭3','4','5','♭6','♭7'] : ['1','2','3','4','5','6','7'];
  return k.map(([n, q, num], i) => { const L = NAT[(NAT.indexOf(r[0]) + i) % 7]; let d = mod(root + n - LET[L]); if (d > 6) d -= 12; const nm = L + (d > 0 ? '#' : d < 0 ? 'b' : ''); return { num, sym: (Math.abs(d) > 1 ? rootName(root + n, q === 'm') : nm) + q, n }; });
}
// Every playable shape, grouped the way a player thinks about them
const every = {};
function allShapes(sym) {
  if (every[sym]) return every[sym];
  const c = parse(sym); if (!c) return [];
  const pcs = [...new Set(c.iv.map(i => mod(c.root + i)))], n = c.iv.length;
  const need = c.iv.filter(v => !(n > 3 && v === 7) && !(n > 4 && v === 17 && n > 5) && !(n > 5 && v === 14)).map(i => mod(c.root + i));
  const map = new Map();
  for (let f = 1; f <= 12; f++) {
    const opts = TUNING.map(t => { const o = [-1]; for (const fr of f <= 4 ? [0, f, f + 1, f + 2, f + 3] : [f, f + 1, f + 2, f + 3]) if (pcs.includes(mod(t + fr))) o.push(fr); return o; });
    const cur = [], go = (s, st) => { // st: 0 before the first sounding string, 1 sounding, 2 after
      if (s === 6) { add(cur.slice()); return; }
      for (const o of opts[s]) { if (o >= 0 && st === 2) continue; cur.push(o); go(s + 1, o >= 0 ? 1 : st === 1 ? 2 : st); cur.pop(); }
    }; go(0, 0);
  }
  function add(fr) {
    const id = fr.join(); if (map.has(id)) return;
    const on = fr.map((v, i) => [v, i]).filter(x => x[0] >= 0); if (on.length < 3 || (n > 3 && on.length < 4)) return;
    const have = new Set(on.map(([v, i]) => mod(TUNING[i] + v))); if (!need.every(p => have.has(p))) return;
    const press = on.filter(x => x[0] > 0).map(x => x[0]), lo = press.length ? Math.min(...press) : 0, hi = press.length ? Math.max(...press) : 0;
    if (hi - lo > 3 || (lo < 3 && lo > 0 && hi - lo > 3)) return;
    const barre = barreOf(fr), fingers = barre ? press.length - press.filter(x => x === lo).length + 1 : press.length;
    if (fingers > 4 || (fr.includes(0) && hi > 4)) return;
    map.set(id, { fr, barre, lo, hi, strings: on.length, bass: mod(TUNING[on[0][1]] + on[0][0]), first: on[0][1], hard: fingers + (hi - lo) + (barre ? 1 : 0) });
  }
  let all = [...map.values()];
  // drop a shape that is just another one with strings left off
  const big = all.filter(v => v.strings > (n > 3 ? 4 : 3)).sort((a, b) => b.strings - a.strings), keep = [];
  for (const v of big) if (!keep.some(k => k.strings > v.strings && k.bass === v.bass && v.fr.every((x, i) => x < 0 || x === k.fr[i]))) keep.push(v);
  const small = all.filter(v => v.strings === (n > 3 ? 4 : 3) && !v.fr.includes(0));
  const info = v => { const f = v.fr.findIndex(x => x >= 0), p = v.fr.filter(x => x > 0), lo = p.length ? Math.min(...p) : 0; return { ...v, barre: v.barre || barreOf(v.fr), lo, first: f, bass: mod(TUNING[f] + v.fr[f]) }; };
  const start = shapes(sym).map(info).filter(v => v.bass === c.root || c.bass != null).slice(0, 4), ids = new Set(start.map(v => v.fr.join()));
  const by = (a, b) => (a.fr.includes(0) ? 0 : a.lo) - (b.fr.includes(0) ? 0 : b.lo) || a.hard - b.hard;
  const cap = (l, m) => { const s = {}; return l.sort((a, b) => a.hard - b.hard).filter(v => (s[v.lo] = (s[v.lo] || 0) + 1) <= m).sort(by); };
  const rootpos = cap(keep.filter(v => v.bass === c.root && !ids.has(v.fr.join())), 4);
  const inv = pcs.filter(p => p !== c.root).map(p => [p, cap(keep.filter(v => v.bass === p), 2)]);
  return every[sym] = { start, rootpos, inv, small: cap(small, 5), total: start.length + rootpos.length + inv.reduce((a, x) => a + x[1].length, 0) + cap(small, 5).length };
}
// Chord sheet or tab?
function kindOf(text) {
  const b = sheet(text || '').blocks; let t = 0, c = 0;
  b.forEach(x => { if (x.type === 'tab') t += x.lines.length; else if (x.chords && x.chords.length) c++; });
  return t > c * 2.5 ? 'Tab' : 'Chords';
}
// The key of a tab, from its fret numbers. Notes that ring longer, bass notes and the last note count for more, and the key whose notes fit best wins.
// It is a good guess, not a certainty: a key and its relative minor share the same notes. Too few notes gives null.
const FIT = { '': [.75, .06, .49, .08, .67, .46, .1, .72, .1, .37, .1, .36], m: [.75, .08, .47, .62, .05, .46, .1, .72, .4, .09, .33, .2] };
const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, pcOf = l => mod(LETTER[l[0].toUpperCase()] + (l[1] === '#' ? 1 : l[1] === 'b' ? -1 : 0));
function tabKey(text, blocks) {
  const head = /tuning\s*[:=-]?\s*((?:[A-G][#b]?[\s,-]*){6})(?![a-z])/i.exec(text), tuned = head ? head[1].match(/[A-G][#b]?/gi).map(pcOf) : null, down = !tuned && /(half|1\/2)[ -]?step (down|lower)|tuned? down (a )?(half|1\/2)/i.test(text) ? 1 : 0;
  const w = Array(12).fill(0), seq = [], lab = l => /^\s*([A-Ga-g][#b]?)?\s*(?=[|:\-–])/.exec(l); let count = 0, lastLow = null;
  for (const b of blocks) if (b.type === 'tab') for (let at = 0; at < b.lines.length;) {
    const left = b.lines.length - at, size = left >= 6 ? 6 : left, G = b.lines.slice(at, at + size), hits = new Map(); at += size; if (size < 4 || G.some(l => !lab(l))) continue;
    const open = G.map((l, i) => { if (tuned && size === 6) return tuned[5 - i]; const m = lab(l)[1]; return mod((m ? pcOf(m) : [4, 11, 7, 2, 9, 4][size === 6 ? i : i + 2]) - down); });
    G.forEach((l, i) => { const from = lab(l)[0].length, end = l.lastIndexOf('|'), to = end > from ? end : l.length; for (const m of l.slice(from, to).matchAll(/\d{1,2}/g)) { if (+m[0] > 24) continue; const c = from + m.index; hits.has(c) || hits.set(c, []); hits.get(c).push([i, mod(open[i] + +m[0])]); } });
    const C = [...hits.keys()].sort((x, y) => x - y);
    C.forEach((c, k) => { const N = hits.get(c), ring = Math.sqrt(Math.min(12, Math.max(1, (C[k + 1] ?? c + 6) - c))), low = N.reduce((x, y) => y[0] > x[0] ? y : x); for (const [, p] of N) { w[p] += ring; count++; } if (low[0] >= size - 3) { w[low[1]] += ring * .6; lastLow = low[1]; } seq.push(low[1]); });
  }
  if (count < 12 || w.filter(Boolean).length < 4) return null; const sum = w.reduce((x, y) => x + y); w[seq[seq.length - 1]] += sum * .05; w[seq[0]] += sum * .02; if (lastLow != null) w[lastLow] += sum * .02;
  const best = bestKey(w); return best.v < .55 ? null : { root: best.root, mode: best.mode, tab: true, seq, v: best.v };
}
function bestKey(w) { // w: how much each of the twelve notes is heard
  const fit = (P, r) => { const a = w.map((_, i) => w[mod(i + r)]), ma = a.reduce((x, y) => x + y) / 12, mp = P.reduce((x, y) => x + y) / 12; let n = 0, da = 0, dp = 0; for (let i = 0; i < 12; i++) { const x = a[i] - ma, y = P[i] - mp; n += x * y; da += x * x; dp += y * y; } return n / Math.sqrt(da * dp || 1); };
  let best = null; for (let r = 0; r < 12; r++) for (const mode of ['', 'm']) { const v = fit(FIT[mode], r); if (!best || v > best.v) best = { root: r, mode, v }; }
  return best;
}
// The key of anything written as text: the chords decide, unless it is a tab with hardly any
function keyOf(text) { const p = sheet(text || ''); if (p.seq.length < 4 && kindOf(text) === 'Tab') { const k = tabKey(text, p.blocks); if (k) return k; } return key(p.seq); }

root.Music = { keyOf, bestKey, tones, FAMILIES, inKey, allShapes, kindOf, rootName, ROOTS, MROOTS,  mod, pc, name, parse, shift, simplify, key, useFlats, shapes, voicing, smooth, identify, sheet, intervals, TUNING };
})(typeof window === 'undefined' ? globalThis : window);

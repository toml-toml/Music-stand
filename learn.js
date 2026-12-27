// Learning to read music, keyboard and scales, tuner.
const nat = (a, b) => { const o = []; for (let m = a; m <= b; m++) if (isW(m)) o.push({ m }); return o; };
const LESSONS = [
  { id: 'keys', t: 'The Keys', d: 'Find C D E F G A B', clef: 'none', q: nat(60, 71), lo: 60, hi: 83, x: 'C is the white key just left of each pair of black keys. The white keys go up C D E F G A B, then repeat.' },
  { id: 'rh', t: 'Right Hand Position', d: 'Treble staff, C to G', clef: 'treble', q: nat(60, 67), lo: 60, hi: 72, x: 'The note on its own line below the staff is middle C. Right thumb on middle C, one finger per white key.' },
  { id: 'treble', t: 'Treble Staff', d: 'Lines E G B D F, spaces F A C E', clef: 'treble', q: nat(60, 79), lo: 60, hi: 84, x: 'Lines from the bottom: E G B D F. Spaces: F A C E.' },
  { id: 'lh', t: 'Left Hand Position', d: 'Bass staff, C to G', clef: 'bass', q: nat(48, 55), lo: 48, hi: 60, x: 'Little finger on the C below middle C, one finger per white key.' },
  { id: 'bass', t: 'Bass Staff', d: 'Lines G B D F A, spaces A C E G', clef: 'bass', q: nat(41, 60), lo: 41, hi: 60, x: 'Lines from the bottom: G B D F A. Spaces: A C E G. Middle C sits one line above.' },
  { id: 'grand', t: 'Grand Staff', d: 'Treble and bass together', clef: 'grand', q: nat(43, 77), lo: 43, hi: 77, x: 'The top staff is usually the right hand, the bottom staff the left. Middle C sits between them.' },
  { id: 'acc', t: 'Sharps and Flats', d: 'Black keys', clef: 'treble', q: [61, 63, 66, 68, 70, 73, 75].flatMap(m => [{ m, s: 1 }, { m, f: 1 }]).concat(nat(60, 74)), lo: 60, hi: 76, x: '♯ is the next key up. ♭ is the next key down. C♯ and D♭ are the same key.' },
  { id: 'beat', t: 'Note Lengths', d: 'Whole, half, quarter, eighth', clef: 'beat', x: 'A dot adds half the note’s length again.' }
];
const GOAL = 12; let prog = ls.get('prog', {}), nextL = () => LESSONS.find(l => (prog[l.id] || 0) < GOAL);
function learnPage() {
  
  $('view').innerHTML = `<h1>Learn to Read</h1><div class="list">${LESSONS.map((l, i) => { const n = Math.min(GOAL, prog[l.id] || 0); return `<button class="r" data-l="${i}"><span class="pie" style="--p:${n / GOAL * 100}%">${n >= GOAL ? ic('check', 17) : ''}</span><span class="grow">${l.t}<br><span class="mute sm">${l.d}</span></span>${ic('chev', 16)}</button>`; }).join('')}</div><div class="list"><button class="r" data-l="mix"><span class="grow">Mixed Practice</span>${ic('chev', 16)}</button></div>`;
  $('view').onclick = e => { const l = e.target.closest('[data-l]'); if (l && tabOf.p === 'learn' && sec === 'p') lesson(l.dataset.l === 'mix' ? null : LESSONS[+l.dataset.l]); };
}
const bf = async () => { try { await Snd.script('bravura.js'); if (!bf.f) { bf.f = new FontFace('BravuraUI', `url(${window.BRAVURA})`); document.fonts.add(await bf.f.load()); } } catch {} };
const stepN = m => Math.floor(m / 12) * 7 + { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 }[m % 12];
function staffSvg(clef, q) {
  const G = clef === 'grand', tr = clef === 'treble' || (G && q.m >= 60), y0 = tr ? 118 : G ? 232 : 118, base = stepN(tr ? 64 : 43), s = stepN(q.s ? q.m - 1 : q.f ? q.m + 1 : q.m), n = y0 - (s - base) * 8; let g = '';
  const st = (y, c) => { for (let i = 0; i < 5; i++) g += `<path d="M20 ${y - i * 16}H400" stroke="currentColor" stroke-width="1.6"/>`; g += `<text x="30" y="${c === 't' ? y - 16 : y - 48}" font-family="BravuraUI" font-size="64" fill="currentColor">${c === 't' ? '\uE050' : '\uE062'}</text>`; };
  if (G) { st(118, 't'); st(232, 'b'); g += `<path d="M20 54V232M400 54V232" stroke="currentColor" stroke-width="2"/>`; } else st(118, tr ? 't' : 'b');
  for (let l = base - 2; l >= s; l -= 2) g += `<path d="M232 ${y0 - (l - base) * 8}h48" stroke="currentColor" stroke-width="1.6"/>`; for (let l = base + 10; l <= s; l += 2) g += `<path d="M232 ${y0 - (l - base) * 8}h48" stroke="currentColor" stroke-width="1.6"/>`;
  const up = s < base + 4; if (q.s || q.f) g += `<text x="212" y="${n}" font-family="BravuraUI" font-size="64" fill="var(--ac)">${q.s ? '\uE262' : '\uE260'}</text>`;
  return `<svg viewBox="0 0 420 ${G ? 290 : 180}" role="img" aria-label="A note on the ${tr ? 'treble' : 'bass'} staff">${g}<g class="nt"><ellipse cx="256" cy="${n}" rx="11" ry="7.600" transform="rotate(-20 256 ${n})" fill="var(--ac)"/><path d="M${up ? 266 : 246} ${n}v${up ? -54 : 54}" stroke="var(--ac)" stroke-width="2.4"/></g></svg>`;
}
const BEATS = [['\uE1D2', 4, 'Whole note'], ['\uE1D3', 2, 'Half note'], ['\uE1D5', 1, 'Quarter note'], ['\uE1D7', .5, 'Eighth note'], ['\uE1D3\u2009\uE1E7', 3, 'Dotted half'], ['\uE1D5\u2009\uE1E7', 1.5, 'Dotted quarter'], ['\uE4E5', 1, 'Quarter rest'], ['\uE4E4', 2, 'Half rest'], ['\uE4E3', 4, 'Whole rest']];
async function lesson(L) {
  stage('Lessons'); leave = () => { Gear.note = null; Snd.unlisten(); clearTimeout(lesson.t); }; const my = lesson.id = (lesson.id || 0) + 1; await bf(); if (my !== lesson.id || $('play').hidden) return;
  const mix = !L, miss = ls.get('miss2', {}), pool = mix ? LESSONS.filter(l => l.q && l.clef !== 'none' && (prog[l.id] || l.id === 'rh')).flatMap(l => l.q.map(q => ({ ...q, clef: l.clef }))) : null; let got = 0, q = null, busy = false, KBD = null;
  const beat = L && L.clef === 'beat', key = o => (o.clef || L.clef) + o.m + (o.s ? 's' : o.f ? 'f' : '');
  $('play').innerHTML = `<div class="dr"><div><h2>${mix ? 'Mixed Practice' : L.t}</h2><p class="mute" style="max-width:760px;margin-top:4px">${mix ? '' : L.x}</p></div><div class="st1" id="ls"></div><div class="row"><div class="say grow" id="say"></div>${beat ? '' : `<button class="sec" id="lm" style="display:inline-flex;align-items:center;gap:8px">${ic('ear')}<span>Use Microphone</span></button>`}</div><div class="bar"><i id="lb" style="width:0"></i></div><div id="lk"></div></div>`;
  const say = (t, c = '') => { $('say').textContent = t; $('say').className = 'say grow ' + c; };
  const next = () => {
    busy = false; const P = beat ? BEATS : pool || L.q; let w = P.flatMap(o => o === q ? [] : Array(1 + Math.min(4, beat ? 0 : miss[key(o)] || 0)).fill(o)); q = w[Math.floor(Math.random() * w.length)];
    if (beat) { $('ls').innerHTML = `<div style="font:130px/1.5 BravuraUI;height:220px;display:flex;align-items:center">${q[0]}</div>`; say('How many beats?'); return; }
    const c = q.clef || L.clef; if (c === 'none') { $('ls').innerHTML = `<div class="ask">${Mu.name(q.m)}</div>`; say('Find this key'); } else { $('ls').innerHTML = staffSvg(c, q); say(''); }
    if (mix) { const lo = c === 'treble' ? 60 : 41, hi = c === 'treble' ? 84 : c === 'bass' ? 60 : 79; if (KBD !== lo + '-' + hi) { KBD = lo + '-' + hi; kb($('lk'), { lo, hi, h: Math.min(200, innerHeight * .24), labels: { none: 1 }, on: hit }); } }
  };
  const right = t => { busy = true; got++; if (L) { prog[L.id] = Math.max(prog[L.id] || 0, Math.min(GOAL, got)); ls.set('prog', prog); } $('lb').style.width = Math.min(100, got / GOAL * 100) + '%'; say(t, 'good');
    if (L && got === GOAL) { lesson.t = setTimeout(() => { const n = LESSONS[LESSONS.indexOf(L) + 1]; $('ls').innerHTML = `<div style="text-align:center"><h1 style="margin-bottom:18px">Complete</h1><div class="row" style="justify-content:center"><button class="sec" id="lr">Repeat</button><button class="cta" id="ln">${n ? 'Next: ' + n.t : 'Done'}</button></div></div>`; say(''); $('lr').onclick = next; $('ln').onclick = () => { Snd.unlisten(); n ? lesson(n) : home('learn'); }; }, 700); } else lesson.t = setTimeout(next, 650); };
  const spell = o => o.s ? Mu.name(o.m - 1) + '♯' : o.f ? Mu.name(o.m + 1) + '♭' : Mu.name(o.m);
  function hit(m, el, _, mic) {
    if (busy || !q) return; const free = (q.clef || L?.clef) === 'none', ok = free ? m % 12 === q.m % 12 : m === q.m || (mic && Math.abs(m - q.m) === 12);
    if (ok) { if (miss[key(q)]) miss[key(q)]--; const k = el || $('lk').querySelector(`[data-k="${q.m}"]`); k?.classList.add('ok'); setTimeout(() => k?.classList.remove('ok'), 550); right(spell(q)); }
    else { miss[key(q)] = Math.min(4, (miss[key(q)] || 0) + 2); if (el) { el.classList.add('no'); setTimeout(() => el.classList.remove('no'), 300); } say(m % 12 === q.m % 12 ? 'Wrong octave' : `${Mu.name(m)}. Go ${free ? (Mu.mod(q.m - m) <= 6 ? 'higher' : 'lower') : m < q.m ? 'higher' : 'lower'}`, 'bad'); }
    ls.set('miss2', miss);
  }
  Gear.note = beat ? null : m => hit(m, $('lk').querySelector(`[data-k="${m}"]`)); if (Gear.keys && $('lm')) $('lm').hidden = true;
  if (beat) { $('lk').innerHTML = `<div class="row">${[4, 3, 2, 1.5, 1, .5].map(b => `<button class="cta grow" data-b="${b}" style="font-size:22px;min-height:64px">${b === .5 ? '½' : b === 1.5 ? '1½' : b}</button>`).join('')}</div>`; $('lk').onclick = e => { const b = e.target.closest('[data-b]'); if (!b || busy) return; if (+b.dataset.b === q[1]) { Snd.play(67, 'p', 0, .5, Math.min(2, q[1] * .5)); right(q[2]); } else say(+b.dataset.b > q[1] ? 'Shorter' : 'Longer', 'bad'); }; }
  else { if (!mix) kb($('lk'), { lo: L.lo, hi: L.hi, h: Math.min(200, innerHeight * .24), labels: L.id === 'keys' ? { none: 1 } : {}, on: hit }); $('lm').onclick = () => { if ($('lm').classList.contains('on')) return; micNotes(m => hit(m, null, null, true)).then(() => { $('lm').lastElementChild.textContent = 'Listening'; $('lm').classList.add('on'); }).catch(() => toast(hosted ? 'The microphone is blocked here. Open the app from your Home Screen.' : 'No microphone access. You can allow it in Settings.')); }; }
  next();
}
// Turns the microphone into single note events
function micNotes(cb) { let pm = 0, pc = 0, last = 0, min = 1, at = 0; return Snd.listen(d => { min = Math.min(min * 1.02, d.rms || 1e-6); if (!d.hz) { if (d.rms < .003) last = 0; return; } const m = Math.round(69 + 12 * Math.log2(d.hz / 440)), now = performance.now(); if (m === pm) pc++; else { pm = m; pc = 1; } if (pc === 3 || (pc > 3 && m === last && d.rms > min * 1.6 && now - at > 350)) { if (m !== last || d.rms > min * 1.4) { last = m; at = now; min = d.rms; cb(m); } } }); }

// ===== Tuner =====
const TN = { Standard: [40, 45, 50, 55, 59, 64], 'Half step down': [39, 44, 49, 54, 58, 63], 'Drop D': [38, 45, 50, 55, 59, 64], DADGAD: [38, 45, 50, 55, 57, 62], 'Open G': [38, 43, 50, 55, 59, 62], 'Open D': [38, 45, 50, 54, 57, 62] };
function tunerPage() {
  
  let tn = ls.get('tun', 'Standard'); if (!TN[tn]) tn = 'Standard'; const fl = /down/.test(tn); $('view').onclick = null;
  $('view').innerHTML = `<h1>Tuner</h1><div class="panel tuner"><div class="n" id="note"></div><svg viewBox="0 0 400 120" style="width:100%;max-width:560px">${[...Array(21)].map((_, i) => { const a = (i - 10) * .085, l = i === 10 ? 26 : i % 5 ? 10 : 17; return `<path d="M${200 + Math.sin(a) * 330} ${345 - Math.cos(a) * 330}L${200 + Math.sin(a) * (330 - l)} ${345 - Math.cos(a) * (330 - l)}" stroke="${i === 10 ? 'var(--r5)' : 'currentColor'}" stroke-width="${i === 10 ? 5 : 2}" opacity="${i === 10 ? 1 : .4}" stroke-linecap="round"/>`; }).join('')}<g id="nd" style="transform-origin:200px 345px;transition:transform .14s"><path d="M200 52V112" stroke="var(--ac)" stroke-width="7" stroke-linecap="round"/></g></svg><p id="tm" style="min-height:1.6em"></p><button class="cta" id="mic" style="margin-top:12px;min-width:200px">Start</button><div class="str" id="strs">${TN[tn].map(m => `<button data-m="${m}">${Mu.name(m, fl)}</button>`).join('')}</div><label style="max-width:260px;margin:18px auto 0;text-align:left">Tuning<select id="tun">${Object.keys(TN).map(k => `<option ${k === tn ? 'selected' : ''}>${k}</option>`).join('')}</select></label></div>`;
  leave = () => Snd.unlisten(); $('tun').onchange = e => { ls.set('tun', e.target.value); Snd.unlisten(); tunerPage(); }; $('strs').onclick = e => { const b = e.target.closest('button'); if (b) Snd.play(+b.dataset.m, 'g', 0, .8); };
  let on = false, H = []; $('mic').onclick = () => {
    if (on) { Snd.unlisten(); on = false; $('mic').textContent = 'Start'; $('tm').textContent = ''; $('note').textContent = ''; $('note').style.color = ''; H = []; return; }
    Snd.listen(d => { if (!d.hz || !$('nd')) return; H.push(69 + 12 * Math.log2(d.hz / 440)); if (H.length > 5) H.shift(); const m = [...H].sort((a, b) => a - b)[H.length >> 1], t = TN[tn].reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a), c = Math.round((m - t) * 100), ok = Math.abs(c) <= 4; $('note').textContent = Mu.name(t, fl); $('note').style.color = ok ? 'var(--r5)' : 'var(--ink)'; $('nd').style.transform = `rotate(${Math.max(-50, Math.min(50, c)) * .97}deg)`; $('tm').textContent = ok ? 'In tune' : c < 0 ? `${-c} cents flat` : `${c} cents sharp`; $('strs').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.m === t)); }).then(() => { on = true; $('mic').textContent = 'Stop'; $('tm').textContent = 'Listening'; }).catch(() => { $('tm').textContent = hosted ? 'The microphone is blocked here. Open the app from your Home Screen, or tap a string and tune by ear.' : 'No microphone access. Allow it in Settings, or tap a string and tune by ear.'; });
  };
}

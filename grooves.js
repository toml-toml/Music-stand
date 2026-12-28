// More for the drums: extra beats, extra kits, fills, and quiet background sounds. drums.js plays them.
// To add a beat, add a line to LIB with a new id. Never change or reuse an id: saved beats remember it.
const Groove = (() => {
  // How far into the beat each of its four steps lands
  const FEEL = { Straight: [0, 1, 2, 3], 'Light Swing': [0, 1.13, 2, 3.13], Swing: [0, 1.25, 2, 3.25], Lazy: [0, 1.3, 2.12, 3.34], Shuffle: [0, 4 / 3, 2, 8 / 3] };
  const KITS = ['Studio', 'Electronic', 'Dusty', 'Brushes', 'Campfire', '808'];

  // ---- Beats: group, id, name, tempo, feel, kit, drums, steps in a bar (12 is a waltz, 16 is the usual four beats).
  // X is loud, x a hit, m medium, o soft, g barely there. One bar repeats unless a second is given. In Shuffle, steps 1, 2 and 4 of each beat are its three triplets.
  const LIB = [
    ['Boom Bap', 'nod', 'Head Nod', 88, 'Swing', 2, { kick: ['X..x....x.......', 'X..x...x..x.....'], snare: ['....X.......X...', '....X..o....X...'], closed: 'x.m.x.m.x.m.x.m.' }],
    ['Boom Bap', 'crate', 'Dusty Crate', 92, 'Swing', 2, { kick: ['X.x....x..x.....', 'X.x....x..x..x..'], snare: ['....X..g.g..X...', '....X..g.g..X..o'], closed: 'x.x.x.x.x.x.x...', open: '..............m.' }],
    ['Boom Bap', 'late', 'Late Night', 84, 'Lazy', 2, { kick: ['X......x..m.....', 'X..m...x..x.....'], snare: '....X.......X...', closed: 'x.o.x.o.x.oox.o.' }],
    ['Boom Bap', 'jazzy', 'Jazz Record', 90, 'Swing', 2, { kick: ['X.....x...x.....', 'X.....x..xx.....'], snare: ['....X.......X..g', '....X..g....X...'], ride: 'x...m..ox...m..o', closed: '....m.......m...' }],
    ['Boom Bap', 'stairs', 'Back Stairs', 80, 'Lazy', 2, { kick: ['X.......x..x....', 'X..x....x.......'], rim: '....x.......x...', shaker: 'm.o.m.o.m.o.m.o.', tamb: '............o...' }],
    ['Folk', 'stomp', 'Campfire Stomp', 100, 'Straight', 4, { kick: 'X...x...X...x...', clap: '....x.......x...', tamb: '..m...m...m...m.' }],
    ['Folk', 'porch', 'Front Porch', 88, 'Swing', 4, { kick: ['X.......x.x.....', 'X.......x.....m.'], snare: ['....x.......x..o', '....x..o....x...'], shaker: 'm.o.m.o.m.o.m.o.' }],
    ['Folk', 'train', 'Train Beat', 104, 'Straight', 3, { kick: 'x...m...x...m...', snare: 'ooxoooxoooxoooxo' }],
    ['Folk', 'finger', 'Fingerpicker', 92, 'Light Swing', 3, { kick: ['x.....o.x.......', 'x.....o.x.o.....'], rim: '....m.......m...', shaker: 'o.g.o.g.o.g.o.g.' }],
    ['Folk', 'waltz', 'Folk Waltz', 108, 'Straight', 3, { kick: 'x...........', snare: ['....m...m...', '....m...m.o.'], ride: 'm...o...o...' }, 12],
    ['Folk', 'cabin', 'Cabin Waltz', 84, 'Swing', 4, { kick: ['X.........o.', 'X...........'], rim: '....m...m...', shaker: 'm.o.o.o.o.o.' }, 12],
    ['Folk', 'sway', 'Slow Sway (6/8)', 60, 'Shuffle', 3, { kick: ['x.......x..o....', 'x..o....x.......'], snare: '....x.......x...', closed: 'mo.omo.omo.omo.o' }],
    ['Chill', 'rain', 'Rainy Window', 72, 'Lazy', 2, { kick: ['X.....x...m.....', 'X.....x.........'], rim: '....x.......x...', closed: 'm.o.m.o.m.o.m.o.' }],
    ['Chill', 'tape', 'Bedroom Tape', 80, 'Light Swing', 2, { kick: ['X.......x.......', 'X.......x.x.....'], snare: '....m.......m...', closed: 'o.m.o.m.o.m.o.m.', shaker: 'g.g.g.g.g.g.g.g.' }],
    ['Chill', 'sunday', 'Slow Sunday', 76, 'Swing', 3, { kick: ['x......o..o.....', 'x.........o.....'], snare: '....m..g....m..g', ride: 'm...m..om...m..o' }],
    ['Chill', 'soul', 'Slow Soul (12/8)', 64, 'Shuffle', 0, { kick: ['x.......x.......', 'x......ox.......'], snare: '....m.......m...', closed: 'mo.omo.omo.omo.o' }],
    ['Chill', 'drop', 'One Drop', 74, 'Swing', 0, { kick: '........x.......', rim: ['........x.......', '........x..o..o.'], closed: 'm.o.m.o.m.o.m.o.' }],
    ['Chill', 'drive', 'Night Drive', 72, 'Straight', 5, { kick: ['X.....x.........', 'X.....x...x.....'], clap: '........x.......', closed: ['m.o.m.o.m.o.m.o.', 'm.o.m.o.m.o.mooo'] }],
    ['Chill', 'palm', 'Palm Shade', 96, 'Light Swing', 4, { kick: 'x.....m.x.....m.', conga: ['...m..m....m..m.', '...m..m....m.mm.'], shaker: 'm.oom.oom.oom.oo', rim: '....o.......o...' }],
  ].map(([group, id, name, bpm, feel, kit, h, q = 16]) => ({ group, id, name, bpm, feel, kit, h, q }));

  // ---- Fills, half a bar long, stepping in every few bars. A waltz uses the last six steps.
  const FILLS = [{ snare: 'o.ox.oxx' }, { snare: 'x.o.....', high: '...x.x..', low: '......xx' }, { snare: '....ooxx', kick: 'x.......' }, { kick: 'x..x....', snare: '..x..x.o', open: '......m.' }, { rim: 'x..x..x.', kick: 'x.......' }, { high: 'x.x.....', mid: '...xx...', low: '.....x.x' }];
  const KEEP = /closed|ride|shaker|tamb|bell/; // what carries on under a fill

  // ---- Kits. Some are the recorded drums put through old gear, some are worked out from scratch.
  function treat(ac, [b, off, r], { rate = 1, low = 1e5, drive = 0, crush = 1, bits = 0, fade = 0, max = 1.6 }) { // off is where the sound starts, in seconds
    const R = b.sampleRate, s = b.getChannelData(0), go = r * rate, a = off * R, m = Math.max(1, Math.min(Math.floor((s.length - a - 1) / go), Math.floor(max * R))), o = ac.createBuffer(1, m, R), d = o.getChannelData(0), k = 1 - Math.exp(-2 * Math.PI * low / R), q = 2 ** bits; let y = 0, z = 0, held = 0, p0 = 1e-6, p1 = 1e-6;
    for (let i = 0; i < m; i++) { const x = a + i * go, j = Math.floor(x), v = s[j] + (s[j + 1] - s[j]) * (x - j); p0 = Math.max(p0, Math.abs(v)); if (i % crush === 0) held = bits ? Math.round(v * q) / q : v; let w = drive ? Math.tanh(held * (1 + drive)) : held; y += k * (w - y); z += k * (y - z); w = z * (fade ? Math.exp(-i / R * fade) : 1); d[i] = w * Math.min(1, (m - i) / (R * .02)); p1 = Math.max(p1, Math.abs(d[i])); }
    const g = p0 / p1; for (let i = 0; i < m; i++) d[i] *= g; return [o, 0, 1];
  }
  function make(ac, len, f) { // f(t, noise) is the sound; noise(low, high) is hiss between two pitches
    const R = ac.sampleRate, m = Math.floor(R * len), b = ac.createBuffer(1, m, R), d = b.getChannelData(0); let seed = 11, a = 0, c = 0, p = 1e-6; const K = f => 1 - Math.exp(-2 * Math.PI * f / R), noise = (lo, hi) => { seed = seed * 16807 % 2147483647; const x = seed / 1073741823.5 - 1; a += K(hi) * (x - a); c += K(lo) * (a - c); return a - c; };
    for (let i = 0; i < m; i++) { d[i] = f(i / R, noise) * Math.min(1, (m - i) / (R * .02)); p = Math.max(p, Math.abs(d[i])); } for (let i = 0; i < m; i++) d[i] *= .86 / p; return [[b, 0, 1]];
  }
  const E = Math.exp, sweep = (f, up, fall, t) => Math.sin(2 * Math.PI * (f * t + f * up / fall * (1 - E(-t * fall)))); // a drum's pitch drops as it rings
  const old = (rate, low, drive = 1.2, fade = 0) => ({ rate, low, drive, crush: 2, bits: 7, fade });
  const RECIPE = [null, null,
    { kick: old(.88, 2600, 2, 3), snare: old(.9, 5200, 2, 4), clap: old(.9, 4800), rim: old(.92, 5200), closed: old(.86, 6200, 1, 8), open: old(.86, 5800, 1, 2), shaker: old(.9, 5600), tamb: old(.9, 5600), ride: old(.85, 5200), bell: old(.88, 5200), crash: old(.85, 5000), conga: old(.9, 4200), cowbell: old(.9, 4500), low: old(.88, 3000), mid: old(.88, 3000), high: old(.88, 3200) },
    { kick: { rate: .92, low: 900 }, rim: { low: 4200 }, closed: { low: 6500, fade: 10 }, open: { low: 6000 }, ride: { low: 5200 }, bell: { low: 5000 }, crash: { low: 5500 }, low: { low: 1100 }, mid: { low: 1300 }, high: { low: 1500 }, snare: [.34, (t, n) => n(900, 6500) * (Math.min(1, t * 90) * E(-t * 15) + .7 * E(-t * 90)) + sweep(190, .2, 40, t) * .05 * E(-t * 26)], clap: [.5, (t, n) => n(1200, 6000) * Math.sin(Math.PI * Math.min(1, t / .42)) ** 1.5] },
    { kick: [.5, (t, n) => sweep(66, .7, 45, t) * E(-t * 11) + sweep(132, .3, 40, t) * .22 * E(-t * 24) + n(200, 1400) * .5 * E(-t * 120)], snare: [.3, (t, n) => n(700, 5200) * 1.2 * E(-t * 32) + sweep(205, .3, 60, t) * .32 * E(-t * 30)], closed: [.12, (t, n) => n(1500, 7000) * E(-t * 70)], open: [.3, (t, n) => n(2500, 9000) * Math.min(1, t * 30) * E(-t * 14)], rim: [.2, t => sweep(880, .04, 90, t) * E(-t * 48) + sweep(1420, .02, 90, t) * .4 * E(-t * 80)], low: [.7, (t, n) => sweep(78, .35, 30, t) * E(-t * 8) + n(200, 1600) * .3 * E(-t * 110)], mid: [.45, (t, n) => sweep(205, .12, 40, t) * E(-t * 13) + n(400, 3000) * .35 * E(-t * 100)], high: [.3, (t, n) => sweep(330, .1, 50, t) * .7 * E(-t * 24) + n(800, 5000) * .8 * E(-t * 55)], clap: { low: 5200 }, crash: { low: 5000 } },
    { kick: [1.3, t => Math.tanh(1.5 * sweep(46, 2.2, 42, t) * E(-t * 2.6))], snare: [.3, (t, n) => (sweep(180, .4, 60, t) * .6 + sweep(330, .2, 60, t) * .3) * E(-t * 24) + n(1500, 9000) * .7 * E(-t * 20)], low: [.8, t => sweep(80, .5, 30, t) * E(-t * 5)], mid: [.7, t => sweep(120, .5, 30, t) * E(-t * 6)], high: [.6, t => sweep(170, .5, 30, t) * E(-t * 7)] }];
  // One drum of a kit, or null when the kit borrows it. real is that drum's recording.
  const drum = (ac, kit, k, real) => { const r = RECIPE[kit]?.[k]; return !r ? null : Array.isArray(r) ? make(ac, ...r) : real ? real.map(x => treat(ac, x, r)) : null; };

  // ---- Background: eight seconds that repeat, only while a beat is playing
  const AIR = ['Off', 'Vinyl', 'Rain', 'Fire'], bed = {}; let on = null;
  function airOf(ac, i) {
    if (bed[i]) return bed[i]; const R = ac.sampleRate, m = R * 8, x = Math.floor(R / 2), d = new Float32Array(m + x), rnd = () => Math.random() * 2 - 1; let a = 0, c = 0, pop = 0, amp = 0; const [lo, hi, bedv, rate, size, fall] = [, [.05, .5, .05, 7, .55, .0009], [.02, .3, .5, 60, .22, .0016], [.002, .02, 1.6, 9, .6, .0022]][i];
    for (let j = 0; j < d.length; j++) { const w = rnd(); a += hi * (w - a); c += lo * (a - c); if (Math.random() < rate / R) { amp = size * Math.random() ** 3; pop = 1; } pop *= 1 - 1 / (fall * R); d[j] = (a - c) * bedv + pop * amp * rnd(); }
    const b = ac.createBuffer(1, m, R), o = b.getChannelData(0); for (let j = 0; j < m; j++) o[j] = j < x ? d[j] * Math.sqrt(j / x) + d[m + j] * Math.sqrt(1 - j / x) : d[j]; return bed[i] = b; // the end melts into the start, so the repeat can't be heard
  }
  const air = { get at() { return ls.get('dair', 0); }, get on() { return !!on; },
    play() { this.stop(); const i = this.at, ac = Snd.audio(); if (!i) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = airOf(ac, i); s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime([0, .16, .13, .2][i], ac.currentTime, .4); s.connect(g).connect(Snd.out); g.connect(Snd.tap); s.start(); on = [s, g]; },
    stop() { if (!on) return; const [s, g] = on, t = Snd.ac.currentTime; on = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .15); s.stop(t + 1); } };
  return { FEEL, KITS, LIB, FILLS, KEEP, AIR, drum, air };
})();

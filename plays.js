// Counts plays quietly, and picks what goes on the Stand from them.
// A song counts once it has been on screen for 30 seconds. Everything is kept as numbers that only go up, one set per device, in one record that syncs like lesson progress: the higher number wins, so no device can wipe another's.
// Keys: device|n|song plays, l|song last played, t|song seconds, x|song closed before 30 seconds, m|202612|song plays that month, d|20261228 seconds that day. Months and days are there for a yearly recap.
const Plays = (() => {
  const STEP = 5, ENOUGH = 30, AGAIN = 10 * 6e4, DAY1 = 864e5; let dev = ls.get('dev', ''); if (!dev) ls.set('dev', dev = Math.random().toString(36).slice(2, 7));
  const id = () => 'gear-plays' + (Store.user ? '-' + Store.user : ''), pad = n => String(n).padStart(2, '0'), today = () => { const d = new Date(); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`; };
  let of = 0, sums = null; function all() { const r = Store.own.get(id()); if (sums && of === r) return sums; of = r; sums = { n: new Map(), l: new Map() }; for (const k in r?.prog || {}) { const [, w, s] = k.split('|'), v = r.prog[k]; if (w === 'n') sums.n.set(s, (sums.n.get(s) || 0) + v); else if (w === 'l') sums.l.set(s, Math.max(sums.l.get(s) || 0, v)); } return sums; }
  const count = s => all().n.get(s.id) || 0, last = s => all().l.get(s.id) || 0;

  let on = null, who1 = '', t = 0, counted = false, wait = {}; const more = (k, v) => { wait[k] = (wait[k] || 0) + v; };
  function flush() { if (!Object.keys(wait).length) return; const u = 'gear-plays' + (who1 ? '-' + who1 : ''), prog = { ...Store.own.get(u)?.prog }; for (const k in wait) { const f = `${dev}|${k}`; prog[f] = k.startsWith('l|') ? Math.max(prog[f] || 0, wait[k]) : (prog[f] || 0) + wait[k]; } wait = {}; Store.save({ id: u, kind: 'gear', prog }); }
  function done() { if (on && t && !counted) more('x|' + on, 1); const save = counted; on = null; t = 0; counted = false; if (save) flush(); }
  function tick() {
    const k = cur && !empty(cur) && !cur.tmp ? rootOf(cur).id : null; if (k !== on) { done(); if (Store.user !== who1) { flush(); who1 = Store.user; } on = k; } if (!on || document.hidden || $('dlg').open) return;
    t += STEP; more('t|' + on, STEP); more('d|' + today(), STEP); if (counted || t < ENOUGH) return;
    counted = true; const now = Date.now(); if (now - last({ id: on }) > AGAIN) { more('n|' + on, 1); more(`m|${today().slice(0, 6)}|${on}`, 1); } wait['l|' + on] = now; flush();
  }
  setInterval(tick, STEP * 1e3); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

  // What to put on the Stand: a mix that changes a little every day. Songs you drag stay where you put them.
  const mix = (L, seed) => { const h = s => { let x = 7; for (const c of seed + s.id) x = (x * 31 + c.charCodeAt(0)) >>> 0; return (x * 2654435761) >>> 0; }; return [...L].sort((a, b) => h(a) - h(b)); };
  function deck(L, recent, pins = [], size = 12) {
    const F = L.filter(s => !empty(s)), now = Date.now(), seed = today(), R = [...new Set([...F.filter(last).sort((a, b) => last(b) - last(a)), ...recent.filter(s => F.includes(s))])], known = new Set(R);
    const old = F.filter(s => last(s) && now - last(s) > 21 * DAY1).sort((a, b) => count(b) - count(a)).slice(0, 12), GROUPS = [['Played Recently', R, 3], ['Favorite', mix(F.filter(s => s.fav), seed), 3], ['Not Played Lately', mix(old, seed), 3], ['Just Added', F.filter(s => now - Store.addedOf(s) < 14 * DAY1).sort((a, b) => Store.addedOf(b) - Store.addedOf(a)), 2], ['Most Played', F.filter(s => count(s) > 2).sort((a, b) => count(b) - count(a)), 2]];
    const P = pins.map(([i, at]) => ({ s: F.find(s => s.id === i), at, why: 'Moved by You' })).filter(x => x.s).sort((a, b) => a.at - b.at), used = new Set(P.map(x => x.s)), by = new Map(), out = [], room = size - P.length, names = s => Art.norm(s.artist || '') || s.id;
    const take = (list, why, crowd) => { const s = list.find(s => !used.has(s) && (crowd || (by.get(names(s)) || 0) < 2)); if (!s || out.length >= room) return false; used.add(s); by.set(names(s), (by.get(names(s)) || 0) + 1); out.push({ s, why }); return true; };
    for (let r = 0; r < 3; r++) for (const [why, list, n] of GROUPS) if (r < n) take(list, why);
    const rest = mix(F, seed).sort((a, b) => known.has(a) - known.has(b)); while (take(rest, 'Not Played Lately')); while (take(rest, 'Not Played Lately', true)); // no more than two by one artist, unless there is nothing else
    for (const x of P) out.splice(Math.min(x.at, out.length), 0, x); return out;
  }
  const about = (s, why) => why === 'Most Played' ? count(s) + ' plays' : why === 'Not Played Lately' && last(s) ? 'Last played ' + new Date(last(s)).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
  return { count, last, tick, flush, deck, about };
})();

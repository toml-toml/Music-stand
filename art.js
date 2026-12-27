// Album covers (MusicBrainz + Cover Art Archive) and artist photos (Wikimedia Commons). Everything found is kept on the device.
const Art = (() => {
const M = new Map(), DAY = 864e5, wait = t => new Promise(r => setTimeout(r, t));
const norm = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/^the /, '').replace(/[^\p{L}\p{N}]+/gu, '');
const tidyT = s => String(s || '').replace(/[([].*?[)\]]/g, ' ').replace(/\b(guitar )?(chords?|tabs?|tabbed|ver(sion)?\.? ?\d+|acoustic|live|sheet music|easy piano|piano)\b.*$/i, ' ').replace(/_/g, ' ').replace(/\s+/g, ' ').trim() || String(s || '');
const real = a => a && !/^(traditional|anonymous|unknown|various|trad\.?)$/i.test(a.trim());
const on = () => !hosted && ls.get('art', true) && navigator.onLine !== false;

// ---- Every song has a color (its key, placed on the circle of fifths) and a symbol (its chords, joined in order around that circle) ----
const POS = p => (((p * 7) % 12) + 12) % 12, HUES = [18, 34, 50, 140, 158, 180, 208, 236, 262, 288, 318, 345], HUE = i => HUES[((i % 12) + 12) % 12], TURN = h => h + (h < 95 ? -28 : 28), prints = new WeakMap();
const hex = (L, C, h) => { h *= Math.PI / 180; const a = C * Math.cos(h), b = C * Math.sin(h), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, n = (L - .0894841775 * a - 1.291485548 * b) ** 3; return '#' + [4.0767416621 * l - 3.3077115913 * m + .2309699292 * n, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * n, -.0041960863 * l - .7034186147 * m + 1.707614701 * n].map(v => Math.round(255 * Math.min(1, Math.max(0, v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055))).toString(16).padStart(2, '0')).join(''); };
function texNotes(t) { // opening notes of a built-in score, right hand or guitar melody
  const body = t.split(/\\ts \d+ \d+/)[1]?.split('\\staff')[0] || '', o = []; if (/\\track "Guitar"/.test(t)) for (const m of body.matchAll(/(\d+)\.([1-6])/g)) o.push(Mu.TUNING[6 - m[2]] + +m[1]); else for (const m of body.matchAll(/\b([a-g])(#|b)?(\d)/g)) o.push(({ c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 })[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0) + 12 * (+m[3] + 1)); return o; }
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
function print(s) { // {hue, seq: circle positions in order, notes, key}
  let p = prints.get(s); if (p) return p; let seq = [], notes = s.fp || null, root = null, key = '';
  if (s.kind === 'chords') { const q = Mu.sheet(s.body || '').seq, k = Mu.key(q), n = (s.capo || 0) + (s.tr || 0); seq = q.map(c => Mu.mod(Mu.parse(c).root + n)); if (k) { root = Mu.mod(k.root + n + (k.mode ? 3 : 0)); key = Mu.rootName(k.root + n, !!k.mode) + k.mode; } }
  else { if (!notes && s.tex) notes = texNotes(s.tex); if (notes?.length) { seq = notes.map(m => Mu.mod(m)); let best = -1; for (let k = 0; k < 12; k++) { const S = [0, 2, 4, 5, 7, 9, 11].map(x => Mu.mod(x + k)), v = seq.filter(x => S.includes(x)).length + (seq[seq.length - 1] === k ? .6 : 0) + (seq[0] === k ? .3 : 0); if (v > best) { best = v; root = k; } } key = Mu.rootName(root); } }
  const i = root == null ? hash(s.title || s.id) % 12 : POS(root); if (seq.length < 2) { const h = hash(s.title || s.id); seq = [0, 1, 2, 3, 4, 5].map(k => (i + ((h >>> (k * 4)) % 7) - 3 + 12) % 12).map(x => (x * 7) % 12); }
  prints.set(s, p = { hue: HUE(i), i, seq: seq.map(POS), notes, key }); return p;
}
function symbol(s, cls = '') { // the symbol alone, as inline SVG in the current text color
  const p = print(s), P = (k, r) => [100 + r * Math.sin(k * Math.PI / 6), 100 - r * Math.cos(k * Math.PI / 6)].map(v => v.toFixed(1)), n = Array(12).fill(0), E = new Set(); let d = '';
  p.seq.slice(0, 64).forEach((k, j, a) => { n[k]++; const q = a[j - 1]; if (j && q !== k) { const e = [q, k].sort().join(); if (!E.has(e)) { E.add(e); d += `M${P(q, 78)}Q100 100 ${P(k, 78)}`; } } }); const mx = Math.max(...n, 1);
  return `<svg class="sy ${cls}" viewBox="0 0 200 200" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="100" cy="100" r="78" stroke-width=".8" opacity=".35"/><path d="${d}" stroke-width="2.6" stroke-linecap="round"/>${n.map((v, k) => { const [x, y] = P(k, 78); return v ? `<circle cx="${x}" cy="${y}" r="${(4 + 8 * v / mx).toFixed(1)}" fill="currentColor" stroke="none"/>` : `<circle cx="${x}" cy="${y}" r="1.8" fill="currentColor" stroke="none" opacity=".5"/>`; }).join('')}</svg>`;
}
const gens = new WeakMap();
function drawn(s) {
  if (gens.has(s)) return gens.get(s); const p = print(s), a = hex(.7, .17, p.hue), b = hex(.42, .15, TURN(p.hue)), c = hex(.4, .13, p.hue);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="600" height="600"><defs><linearGradient id="g" x2=".7" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="300" height="300" fill="url(#g)"/><g transform="translate(26 26) scale(1.24)" color="#fff">${symbol(s).replace(/<svg[^>]*>/, '<g fill="none" stroke="#fff">').replace('</svg>', '</g>').replace(/currentColor/g, '#fff')}</g></svg>`;
  const o = { u: 'data:image/svg+xml,' + encodeURIComponent(svg), c }; gens.set(s, o); return o;
}
const own = s => s.art?.d ? { u: s.art.d, c: s.art.c } : s.art?.k ? M.get(s.art.k) : null;
const cover = s => own(s) || drawn(s);
const face = a => { const m = M.get('ar:' + norm(a)); return m && m.u ? m : null; };

// ---- Main color of a picture, dark enough for white text ----
async function color(src) {
  const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 24).data, B = {};
  for (let p = 0; p < d.length; p += 4) { const [r, g, b] = [d[p], d[p + 1], d[p + 2]], mx = Math.max(r, g, b), mn = Math.min(r, g, b), w = .12 + (mx - mn) / 255 * (mx > 40 ? 1 : .3), k = (r >> 5) + '-' + (g >> 5) + '-' + (b >> 5), o = B[k] ||= [0, 0, 0, 0]; o[0] += r * w; o[1] += g * w; o[2] += b * w; o[3] += w; }
  const t = Object.values(B).sort((a, b) => b[3] - a[3])[0]; let v = t.slice(0, 3).map(n => n / t[3]); const lum = v => { const f = v.map(n => (n /= 255) <= .04 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  while (lum(v) > .13) v = v.map(n => n * .93); return '#' + v.map(n => Math.round(n).toString(16).padStart(2, '0')).join('');
}

// ---- Saving ----
async function keep(k, url, extra = {}) {
  let rec; try { const r = await fetch(url); if (r.status === 404) return false; if (r.status === 429 || r.status >= 500) return null; if (!r.ok) throw new Error(r.status); const b = await r.blob(); if (!/^image/.test(b.type)) throw new Error('type'); rec = { ...extra, type: b.type, buf: await b.arrayBuffer() }; const u = URL.createObjectURL(b); rec.c = await color(u).catch(() => '#333338'); M.set(k, { ...rec, buf: 0, u }); }
  catch { // some image servers refuse scripted reads: show the picture directly and let the service worker hold on to it
    if (!await new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth > 1); i.onerror = () => r(false); i.src = url; })) return null; rec = { ...extra, src: url, c: '#333338' }; M.set(k, { ...rec, u: url }); }
  await Store.putImg(k, rec); return true;
}
async function boot() { for (const [k, r] of await Store.imgs()) { if (r.buf) M.set(k, { ...r, buf: 0, u: URL.createObjectURL(new Blob([r.buf], { type: r.type })) }); else if (r.src) M.set(k, { ...r, u: r.src }); else M.set(k, r); } }

// ---- Lookup, one polite request a second ----
let next = 0; async function api(url, tries = 4) { for (let i = 0; ; i++) { const t = Date.now(), at = Math.max(t, next); next = at + 1150; await wait(at - t); try { const r = await fetch(url), j = await r.json(); if (r.ok && !j.error) return j; throw new Error(j.error || r.status); } catch (e) { if (i >= tries - 1 || !navigator.onLine) throw e; await wait(1500 * (i + 1)); } } }
const MB = (p, q) => api(`https://musicbrainz.org/ws/2/${p}?${q}&fmt=json`), lu = s => s.replace(/["\\]/g, ' ').trim(), capt = rg => `https://coverartarchive.org/release-group/${rg}/front-500`;
const same = (cr, a) => (cr || []).some(c => { const x = norm(c.name || c.artist?.name), y = norm(a); return x === y || (y.length > 3 && (x.includes(y) || y.includes(x))); });
const hits = (r, t, a) => same(r['artist-credit'], a) && (norm(tidyT(r.title)) === norm(t) || norm(r.title).startsWith(norm(t))), seen = new Map(), sk = s => norm(tidyT(s.title)) + '|' + norm(s.artist), note = (s, j) => { const t = tidyT(s.title); seen.set(sk(s), [...new Set([...(seen.get(sk(s)) || []), ...(j.recordings || []).filter(r => !r.video && hits(r, t, s.artist)).map(r => r.id)])]); };
async function recs(s) { // ids of this song's recordings, reusing the cover lookup when it already ran
  if (seen.get(sk(s))?.length) return seen.get(sk(s)); note(s, await MB('recording', `query=${encodeURIComponent(`recording:"${lu(tidyT(s.title))}" AND artist:"${lu(s.artist)}" AND status:official`)}&limit=40`)); return seen.get(sk(s)) || []; }
async function find(s) {
  const t = tidyT(s.title), a = s.artist, G = new Map(), exact = cr => (cr || []).some(c => norm(c.name) === norm(a) || norm(c.artist?.name) === norm(a)); let aid = null;
  const add = (g, date, cr, type, rc) => { if (!g?.id) return; aid ||= (cr || []).find(c => same([c], a))?.artist?.id; const pen = ({ Album: 0, EP: 1, Single: 1.5 })[g['primary-type'] || type] ?? 3, p = pen + 5 * (g['secondary-types'] || []).length + (exact(cr) ? 0 : 20) + (rc && !same(rc, a) ? 10 : 0); // an album by "Various Artists" is a hits collection, whatever its label says
    const o = G.get(g.id); if (!o || (date || '9') < o.date) G.set(g.id, { id: g.id, title: g.title, date: date || '9', p }); };
  // Studio albums first: a famous song has hundreds of live and best-of versions that would crowd the real one out
  const ask = `recording:"${lu(t)}" AND artist:"${lu(a)}" AND status:official`, take1 = j => { for (const r of j.recordings || []) if (hits(r, t, a)) for (const x of r.releases || []) add({ ...x['release-group'], title: x['release-group']?.title || x.title }, x.date, r['artist-credit'], null, x['artist-credit']); note(s, j); };
  take1(await MB('recording', `query=${encodeURIComponent(ask + ' AND primarytype:album AND NOT secondarytype:(live OR compilation OR remix OR soundtrack OR demo OR interview)')}&limit=25`)); if (![...G.values()].some(g => g.p < 5)) take1(await MB('recording', `query=${encodeURIComponent(ask)}&limit=60`));
  if (!G.size) { const j = await MB('release-group', `query=${encodeURIComponent(`releasegroup:"${lu(t)}" AND artist:"${lu(a)}"`)}&limit=10`); for (const g of j['release-groups'] || []) if (same(g['artist-credit'], a)) add(g, g['first-release-date'], g['artist-credit']); }
  for (const g of [...G.values()].sort((x, y) => x.p - y.p || x.date.localeCompare(y.date)).slice(0, 5)) { const k = 'rg:' + g.id; let ok = !!M.get(k)?.u; for (let n = 0; !ok && n < 3; n++) { ok = await keep(k, capt(g.id)); if (ok !== null) break; await wait(2500 * (n + 1)); } if (ok === null) throw new Error('cover site busy'); if (ok) return { k, alb: g.title, y: g.date.slice(0, 4).replace('9', '') && /^\d{4}/.test(g.date) ? g.date.slice(0, 4) : '', aid }; }
  return { none: Date.now(), aid };
}
async function findFace(name, aid) {
  const key = 'ar:' + norm(name), no = () => { const r = { none: Date.now() }; M.set(key, r); return Store.putImg(key, r); };
  if (!aid) { const j = await MB('artist', `query=${encodeURIComponent(`artist:"${lu(name)}"`)}&limit=5`); aid = (j.artists || []).find(x => norm(x.name) === norm(name) && x.score > 85)?.id; } if (!aid) return no();
  const R = (await MB('artist/' + aid, 'inc=url-rels')).relations || []; let f = R.find(r => r.type === 'image' && /commons\.wikimedia\.org\/wiki\/File:/.test(r.url?.resource))?.url.resource.split('/wiki/File:')[1];
  if (!f) { const q = R.find(r => r.type === 'wikidata')?.url.resource.match(/Q\d+/)?.[0]; if (q) f = (await api(`https://www.wikidata.org/w/api.php?action=wbgetclaims&entity=${q}&property=P18&format=json&origin=*`)).claims?.P18?.[0]?.mainsnak?.datavalue?.value; } if (!f) return no();
  try { f = decodeURIComponent(f); } catch {} const j = await api(`https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent('File:' + f)}&prop=imageinfo&iiprop=url%7Cextmetadata&iiextmetadatafilter=Artist%7CLicenseShortName&iiurlwidth=1000&format=json&origin=*`), i = Object.values(j.query?.pages || {})[0]?.imageinfo?.[0]; if (!i?.thumburl) return no();
  const m = i.extmetadata || {}, doc = new DOMParser().parseFromString(m.Artist?.value || '', 'text/html'); doc.querySelectorAll('script,style').forEach(x => x.remove()); const by = doc.body.textContent.trim().slice(0, 80);
  const kp = await keep(key, i.thumburl, { by, lic: m.LicenseShortName?.value || '', link: i.descriptionurl }); if (kp === null) throw new Error('cover site busy'); if (!kp) return no();
}
let busy = false, again = false, late = 0; const soft = async f => { try { return await f(); } catch (e) { if (e.message !== 'cover site busy') throw e; late++; return null; } }; // one stubborn picture shouldn't hold up the rest
 const stale = t => t && Date.now() - t > 30 * DAY, changed = () => dispatchEvent(new Event('artwork'));
async function sweep() { // fill in whatever is missing, newest songs first
  if (busy) { again = true; return; } if (!on()) return; busy = true; again = false; late = 0;
  try {
    for (const s of Store.songs().filter(s => !s.id.startsWith('st-') && real(s.artist)).sort((a, b) => Store.addedOf(b) - Store.addedOf(a))) {
      if (!on()) break; const now = Store.get(s.id); if (!now) continue;
      if (now.art?.k && !M.has(now.art.k)) { if (now.art.k.startsWith('rg:') && await keep(now.art.k, capt(now.art.k.slice(3)))) changed(); continue; }
      if (now.art && !stale(now.art.none)) continue;
      const art = await soft(() => find(now)), f = Store.get(s.id); if (art && f && (!f.art || f.art.none) && f.title === now.title && f.artist === now.artist) { const n = { ...f, art }; if (cur?.id === n.id) cur = n; Store.save(n); changed(); }
    }
    const A = new Map(); for (const s of Store.songs()) if (real(s.artist) && (!s.id.startsWith('st-') || /Beethoven/.test(s.artist))) A.set(norm(s.artist), [s.artist, s.art?.aid || A.get(norm(s.artist))?.[1]]);
    for (const [k, [n, id]] of A) { if (!on()) break; const m = M.get('ar:' + k); if (m && (m.u || !stale(m.none))) continue; await soft(() => findFace(n, id)); changed(); }
    if (late) setTimeout(sweep, sweep.d = Math.min(36e5, (sweep.d || 3e4) * 2)); else sweep.d = 0;
  } catch (e) { console.warn('Artwork lookup paused', e.message); again = false; setTimeout(sweep, 6e4); }
  busy = false; if (again) sweep();
}
const search = async q => { const j = await MB('release-group', `query=${encodeURIComponent(lu(q))}&limit=24`); return (j['release-groups'] || []).map(g => ({ id: g.id, t: g.title, a: (g['artist-credit'] || []).map(c => c.name).join(', '), y: (g['first-release-date'] || '').slice(0, 4) })); };
async function pick(s, g) { const k = 'rg:' + g.id; if (!M.get(k)?.u && !await keep(k, capt(g.id))) return false; Store.save({ ...Store.get(s.id), art: { k, alb: g.t, y: g.y } }); return true; }
async function photo(s, file) { const u = URL.createObjectURL(file), i = new Image(); i.src = u; await i.decode(); const n = Math.min(i.width, i.height), c = document.createElement('canvas'); c.width = c.height = 400; c.getContext('2d').drawImage(i, (i.width - n) / 2, (i.height - n) / 2, n, n, 0, 0, 400, 400); URL.revokeObjectURL(u); const d = c.toDataURL('image/jpeg', .82); Store.save({ ...Store.get(s.id), art: { d, c: await color(d) } }); }
addEventListener('online', () => sweep());
return { cover, own, print, symbol, HUE, POS, hex, face, boot, sweep, search, pick, photo, recs, norm, real, drawn, tidyT };
})();

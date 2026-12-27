// Parts: several sheets that belong to one song, like two guitars or two singers. Each part is an ordinary song record of any kind, tied to the first by `of`.
// The library shows the song once; a switch at the top of the song moves between its parts.
const rootOf = s => s?.of && Store.get(s.of) || s, isPart = s => !!(s.of && Store.get(s.of));
let partMap = null; const partsStale = window.partsStale = () => { partMap = null; }; addEventListener('library', partsStale); addEventListener('saved', partsStale);
const kidsOf = id => { if (!partMap) { partMap = new Map(); for (const s of Store.songs()) if (s.of && s.of !== s.id) { const L = partMap.get(s.of) || []; L.push(s); partMap.set(s.of, L); } for (const L of partMap.values()) L.sort((a, b) => (a.pn || Store.addedOf(a)) - (b.pn || Store.addedOf(b))); } return partMap.get(id) || []; };
const partsOf = s => { const r = rootOf(s), K = kidsOf(r.id).map(k => Store.get(k.id)).filter(Boolean); return K.length ? [Store.get(r.id) || r, ...K] : [Store.get(r.id) || r]; };
const partName = (s, i) => s.part || `Part ${i + 1}`, lastPart = () => ls.get('parts', {}), notePart = s => { const r = rootOf(s); if (kidsOf(r.id).length) ls.set('parts', { ...lastPart(), [r.id]: s.id }); };
const partFor = s => { const l = !isPart(s) && Store.get(lastPart()[s.id]); return l && l.of === s.id ? l : s; }; // opening a song goes back to the part used last

function drawSwitch() { // the switch itself
  $('pts')?.remove(); if (!cur) return; const P = partsOf(cur); if (P.length < 2) return; const el = document.createElement('div'); el.id = 'pts'; el.className = 'glass'; el.innerHTML = `<div class="seg flat" id="psw" role="group" aria-label="Part">${'<i></i>'}${P.map((p, i) => `<button data-v="${esc(p.id)}" class="${p.id === cur.id ? 'on' : ''}">${esc(partName(p, i))}</button>`).join('')}</div>`; document.body.append(el);
  onSeg('psw', id => setTimeout(() => cur && toPart(id), 90)); el.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
const toPart = id => { const p = Store.get(id); if (!p) return; notePart(p); openSong(id, setNow, true); };

function twoNames(s, go) { // name both sides the first time, only the new one after that
  const P = partsOf(s), first = P.length < 2, D = $('dlg'); D.onclose = null; D.oninput = null;
  D.innerHTML = `<div class="row"><h2 class="grow">Add a Part</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div><div class="f" style="margin-top:12px">${first ? `<label>This part<input id="pn1" maxlength="24" placeholder="Like Jeremy, or Rhythm" value="${esc(P[0].part || '')}"></label>` : ''}<label>New part<input id="pn2" maxlength="24" placeholder="Like Chelsea, or Lead"></label></div>
  <div class="list" style="margin-top:14px">${go ? '' : `${sec === 'g' ? `<button class="r" data-w="tab">${ic('tab')}<span class="grow">Write a Tab</span></button>` : ''}<button class="r" data-w="paste">${ic('edit')}<span class="grow">Paste or Find Online</span></button><button class="r" data-w="file">${ic('plus')}<span class="grow">Choose a File</span></button><button class="r" data-w="song">${ic('songs')}<span class="grow">Use a Song Already Here</span></button>`}</div>${go ? '<div class="row"><span class="grow"></span><button class="cta" id="pok">Add Part</button></div>' : ''}`; if (!D.open) D.showModal();
  $('ex').onclick = () => D.close(); const name = () => { const r = rootOf(Store.get(s.id) || s); if (first) { const v = $('pn1').value.trim() || 'Part 1', n = { ...r, part: v }; if (Store.get(r.id)) Store.save(n); if (cur?.id === r.id) cur = n; s.part = v; } return $('pn2').value.trim() || `Part ${P.length + 1}`; };
  if (go) { $('pok').onclick = () => { const n = name(); D.close(); go(n); }; return; }
  D.querySelector('.list').onclick = e => { const w = e.target.closest('[data-w]')?.dataset.w; if (!w) return; const n = name(), r = rootOf(Store.get(s.id)), base = { of: r.id, part: n, title: r.title, artist: r.artist || '' };
    if (w === 'song') return pickSong(r, n); D.close(); if (w === 'tab') return Tab.open(null, null, { ...base, like: P.find(p => p.tab)?.tab });
    const x = { id: uid(), kind: 'chords', sec: Store.secOf(r), added: Date.now(), body: '', fav: false, capo: 0, tempo: r.tempo || 0, ...(r.art ? { art: r.art } : {}), ...base, tmp: 1 }; Store.save(x, true); toPart(x.id); if (w === 'file') pickInto(x.id); };
}
function pickSong(r, name) { // tie a song that's already in the library to this one
  const D = $('dlg'), mine = new Set(partsOf(r).map(p => p.id)), A = mineNow().filter(s => !mine.has(s.id)), near = s => (Art.norm(s.title) === Art.norm(r.title) ? 0 : Art.norm(s.title).startsWith(Art.norm(Art.tidyT(r.title))) ? 1 : Art.norm(s.artist || '') === Art.norm(r.artist || '') ? 2 : 3);
  D.innerHTML = `<div class="row"><h2 class="grow">Which song is “${esc(name)}”?</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div><div class="find" style="margin:12px 0 0">${ic('find', 20)}<input type="search" id="pq" aria-label="Search songs" placeholder="Search" style="background:var(--cell)"></div><div class="list flst" id="pl2"></div>`;
  const list = () => { const q = $('pq').value.trim().toLowerCase(); $('pl2').innerHTML = A.filter(s => !q || info(s).hay.includes(q)).sort((a, b) => near(a) - near(b) || (a.title || '').localeCompare(b.title || '')).slice(0, 60).map(s => `<button class="r" data-id="${esc(s.id)}">${img(s, 1)}<span class="grow">${esc(s.title)}<br><span class="mute sm">${esc(subl(s))}</span></span></button>`).join('') || '<p class="mute" style="padding:14px 2px">No results</p>'; };
  list(); $('pq').oninput = list; $('ex').onclick = () => D.close(); $('pl2').onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; D.close(); join(r, Store.get(b.dataset.id), name); };
}
function join(r, s, name) {
  const was = partsOf(s).map(x => ({ ...x })), root = { ...Store.get(r.id) }, F = Store.folders().filter(f => f !== TODO && Store.inFolder(f).some(x => x.id === s.id)).map(f => [f, Store.inFolder(f).map(x => x.id)]);
  if (!root.part) Store.save({ ...root, part: 'Part 1' }); was.forEach((x, i) => Store.save({ ...x, of: r.id, pn: Date.now() + i, part: i ? x.part : name || x.part || `Part ${partsOf(r).length + 1}` })); F.forEach(([f]) => Store.takeOut(f, [s.id])); toPart(s.id);
  toast(`Added to ${r.title}`, 'Undo', () => { Store.save(root); was.forEach(x => Store.save(x)); F.forEach(([f, ids]) => Store.order(f, ids)); openSong(r.id, null, true); });
}
function lift(s) { // take one part out from under the song, handing the lead to the next part if it was the first
  const P = partsOf(s), was = P.map(x => ({ ...x })), F = []; if (P[0].id === s.id && P[1]) { const n = P[1]; P.slice(2).forEach(x => Store.save({ ...x, of: n.id })); const y = { ...n }; delete y.of; if (P.length === 2) delete y.part; Store.save(y); for (const f of Store.folders()) { const I = Store.inFolder(f).map(x => x.id); if (I.includes(s.id)) { F.push([f, I]); Store.order(f, I.map(i => i === s.id ? n.id : i)); } } }
  else if (P.length === 2) { const y = { ...P[0] }; delete y.part; Store.save(y); }
  return { next: P.find(x => x.id !== s.id), undo: () => { was.forEach(x => { delete x.deleted; Store.save(x, true); }); F.forEach(([f, I]) => Store.order(f, I)); } };
}
function partMenu(a, s) {
  const P = partsOf(s); pop(a, `<h2 style="padding:4px 10px 8px">Parts</h2>${P.map((p, i) => `<div class="li prow"><button class="grow" data-go="${esc(p.id)}"><span style="width:26px;display:inline-flex;vertical-align:middle;color:var(--ac)">${p.id === s.id ? ic('check', 20) : ''}</span>${esc(partName(p, i))}</button><button class="ib" data-rn="${esc(p.id)}" aria-label="Rename ${esc(partName(p, i))}">${ic('edit', 18)}</button></div>`).join('')}<hr><button class="li" id="pa1">${ic('plus')}Add a Part</button><button class="li" id="pa2">${ic('move')}Make “${esc(partName(s, P.findIndex(p => p.id === s.id)))}” Its Own Song</button>`, p => {
    p.onclick = e => { const g = e.target.closest('[data-go]'), r = e.target.closest('[data-rn]'); if (g) { unpop(); toPart(g.dataset.go); } else if (r) { unpop(); const x = Store.get(r.dataset.rn), i = P.findIndex(q => q.id === x.id); ask('Part Name', partName(x, i), v => { const n = { ...Store.get(x.id), part: v.slice(0, 24) }; Store.save(n); if (cur?.id === n.id) cur = n; drawSwitch(); }); } };
    $('pa1').onclick = e => { e.stopPropagation(); unpop(); twoNames(s); }; $('pa2').onclick = e => { e.stopPropagation(); unpop(); const u = lift(s), n = { ...Store.get(s.id) }; delete n.of; delete n.part; Store.save(n); openSong(s.id, null, true); toast(`${s.title} is on its own now`, 'Undo', () => { u.undo(); openSong(s.id, null, true); }); }; }, 1);
}
function removePart(s) { const u = lift(s); Store.save({ ...Store.get(s.id), deleted: true }); if (u.next) openSong(u.next.id, setNow, true); else home(); toast(`Deleted ${s.part || 'the part'}`, 'Undo', () => { u.undo(); openSong(s.id, null, true); }); }

// ---- Finding music. Tab sites don't let other apps read their pages, so this finds the song, then opens the right search on each site for it.
const SITES = { ug: ['Ultimate Guitar', q => 'https://www.ultimate-guitar.com/search.php?search_type=title&value=' + q], ss: ['Songsterr', q => 'https://www.songsterr.com/?pattern=' + q], ms: ['MuseScore', q => 'https://musescore.com/sheetmusic?text=' + q], im: ['IMSLP', q => 'https://imslp.org/index.php?title=Special:Search&search=' + q] };
const siteLinks = (s, skip) => { const q = encodeURIComponent([Art.tidyT(s.title), Art.real(s.artist) ? s.artist : ''].filter(Boolean).join(' ')); return (Store.secOf(s) === 'g' ? ['ug', 'ss', 'ms', 'im'] : ['ms', 'im', 'ug', 'ss']).filter(k => k !== skip).map(k => `<a class="chip2" data-site="${k}" href="${esc(SITES[k][1](q))}" target="_blank" rel="noopener">${SITES[k][0]}${ic('chev', 15)}</a>`).join(''); };
let findT = 0;
function findMusic(q0 = '') {
  const D = $('dlg'); D.onclose = null; D.oninput = null; D.innerHTML = `<div class="row"><h2 class="grow">Find Music</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div><form id="ff" class="find" style="margin:12px 0 0">${ic('find', 20)}<input type="search" id="fq" placeholder="Song or artist" aria-label="Song or artist" autocomplete="off" autocorrect="off" style="background:var(--cell)" value="${esc(q0)}"></form><div class="list flst" id="fr"></div>`; if (!D.open) D.showModal(); $('ex').onclick = () => D.close(); $('fq').focus();
  let R = [], n = 0; const row = (r, i) => `<button class="r" data-i="${i}">${r.c ? `<img class="cv" src="${esc(r.c)}" alt="">` : `<span class="cv nocv">${ic('songs', 20)}</span>`}<span class="grow">${esc(r.t)}<br><span class="mute sm">${esc(r.a || 'Search for exactly this')}</span></span>${ic('chev', 16)}</button>`;
  const run = async () => { const q = $('fq')?.value.trim(), my = ++n; if (!q) { R = []; $('fr').innerHTML = ''; return; } const m = /^(.+?)\s+(?:-|–|by)\s+(.+)$/i.exec(q), own = { t: m ? m[1] : q, a: m ? m[2] : '' }; if (!hosted) { if (!R.length) $('fr').innerHTML = '<p class="mute" style="padding:14px 2px">Searching</p>'; try { const L = await Art.songs(q); if (my !== n || !$('fr')) return; R = L; } catch { if (my !== n || !$('fr')) return; R = []; } } R = [...R.filter(r => r !== R.own && r.c !== undefined), own]; $('fr').innerHTML = R.map(row).join(''); };
  $('fq').oninput = () => { clearTimeout(findT); findT = setTimeout(run, 350); }; $('ff').onsubmit = e => { e.preventDefault(); clearTimeout(findT); run(); }; if (q0) run();
  $('fr').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const r = R[+b.dataset.i], have = mineNow().find(s => Art.norm(Art.tidyT(s.title)) === Art.norm(Art.tidyT(r.t)) && Art.norm(s.artist || '') === Art.norm(r.a)); D.close();
    if (have && r.a) { openSong(have.id); if (!empty(cur)) toast('You already have this one', 'Add a Part', () => cur && twoNames(cur)); return; }
    const s = { id: uid(), kind: 'chords', sec, title: r.t, artist: r.a, body: '', added: Date.now(), capo: 0, tempo: 0, fav: false, tmp: 1 }; Store.save(s, true); openSong(s.id); Art.sweep(); Tempo.sweep(); };
}
const keepTmp = () => { if (cur?.tmp) { const n = { ...cur }; delete n.tmp; cur = n; Store.save(n); if (!isPart(n)) Store.addTo(TODO, [n.id]); } }; // you went to look for it, so hold its place
function pickInto(id) { const f = document.createElement('input'); f.type = 'file'; f.accept = $('file').accept; f.onchange = () => f.files[0] && take([f.files[0]], id); f.click(); }

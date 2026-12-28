// Library storage: on this device first, then synced through the page's database when there is one.
{
const M = window.Music;
const own = new Map(); let idb = null, db = null, remoteReady = false;
const open = new Promise(r => { try { const q = indexedDB.open('music-stand', 1); q.onupgradeneeded = () => { q.result.createObjectStore('songs'); q.result.createObjectStore('files'); }; q.onsuccess = () => r(q.result); q.onerror = q.onblocked = () => r(null); } catch { r(null); } });
const tx = (st, fn, mode = 'readwrite') => idb ? new Promise((ok, no) => { const t = idb.transaction(st, mode), q = fn(t.objectStore(st)); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }) : Promise.reject(new Error('no storage'));
const mem = {};
const putFile = (id, v) => { mem[id] = v; return tx('files', s => s.put(v, id)).catch(() => {}); };
const getLocal = id => mem[id] ? Promise.resolve(mem[id]) : tx('files', s => s.get(id), 'readonly').catch(() => null);
// Nothing is built in: every library starts empty. Tom's own records carry no user; a friend's carry `u`.
// Songs saved from Ultimate Guitar have ids that start with ug. They live in the library like any other song, and wait to be filled in.
const listed = id => /^ug[p\d]/.test(id), FILL = 'fugtodo', blank = s => s.kind === 'chords' && !(s.body || '').trim(), HOURS = 3 * 36e5;
// Every device belongs to someone: Tom, unless it was set up for a friend. Anyone else using it is a guest, and it goes back to its owner afterwards.
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, write = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch {} };
let booted = false, O = read('ms-owner'), U = O?.id || ''; { const w = read('ms-user'); if (w && Date.now() - w.at < HOURS) U = w.id; }
let seen = Date.now(); const setUser = id => { U = id; seen = Date.now(); write('ms-user', id === (O?.id || '') ? null : { id, at: seen }); };
const friends = () => { const L = own.get('gear-users')?.list || []; return O && !L.some(u => u.id === O.id) ? [O, ...L] : L; }, setFriends = list => { const o = O && list.find(u => u.id === O.id); if (o) write('ms-owner', O = o); save({ id: 'gear-users', kind: 'gear', list }); };
const setOwner = id => { O = friends().find(u => u.id === id) || null; write('ms-owner', O); setUser(U); };
const song = s => !s.deleted && s.kind !== 'folder' && s.kind !== 'ink' && s.kind !== 'gear', mine = s => (s.u || '') === U;
const songs = () => { const o = []; for (const s of own.values()) if (song(s) && mine(s)) o.push(s); return o; };
// Every song that passes a test, one at a time for slow lookups: ones with music in them first, then the newest. A song added halfway through is picked up next.
function* turns(ok) { const did = new Set(); for (;;) { let b = null; for (const s of songs()) if (!did.has(s.id) && ok(s) && (!b || (blank(s) - blank(b) || addedOf(b) - addedOf(s)) < 0)) b = s; if (!b) return; did.add(b.id); yield b; } }
const DROPPED = ['ugp23852262', 'ugp25212044']; // two unfinished tabs Tom took off his list
const songsOf = u => [...own.values()].filter(s => song(s) && (s.u || '') === u);
function dropFriend(u) { const was = friends(), L = [...own.values()].filter(s => s.u === u && !s.deleted); L.forEach(s => save({ ...s, deleted: true })); setFriends(was.filter(x => x.id !== u)); return () => { L.forEach(s => { getLocal(s.id).then(f => f && putFile(s.id, { ...f, synced: false })); save({ ...s }, true); }); setFriends(was); }; }
const get = id => { const s = own.get(id); return s && !s.deleted ? s : null; };
let state = ''; const status = t => { state = t; };
const queue = new Map(); let pushing = false, timer;
function save(s, now) {
  if (!s.u && own.get(s.id)?.u) s.u = own.get(s.id).u;
  if (U && !own.has(s.id) && s.kind !== 'gear' && s.kind !== 'ink') s.u = U;
  const was = own.get(s.id); // artwork or a tempo found for a listed song nobody has touched is not an edit, so it must never beat a real one from another device
  s.updated = was && listed(s.id) && blank(s) && !s.deleted && !was.deleted && !(was.updated > 1e6) && ['title', 'artist', 'fav', 'capo', 'part', 'of'].every(k => s[k] === was[k]) ? (was.updated || 0) + 1 : Math.max(Date.now(), (was?.updated || 0) + 1); own.set(s.id, s);
  tx('songs', o => o.put(s, s.id)).catch(() => status(db ? '' : 'Not saving in this browser'));
  dispatchEvent(new Event('saved'));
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
  if (!db) { const c = typeof Cloud !== 'undefined' && await Cloud.file(s).catch(() => null); if (c) return c; throw new Error('This file is not on this device yet. Connect to the internet and try again.'); }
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
      if (newer(r, l)) { const c = JSON.parse(JSON.stringify(r)); c.id = d.id; own.set(d.id, c); tx('songs', o => o.put(c, c.id)).catch(() => {}); ch = true; }
      else if (!sn.metadata.fromCache && l.updated !== r.updated && !pushing) queue.set(d.id, 1);
    }
    if (!sn.metadata.fromCache) { if (!remoteReady) for (const id of own.keys()) if (!seen.has(id)) queue.set(id, 1); remoteReady = true; status('Saved to your account'); clearTimeout(timer); timer = setTimeout(flush, 1200); }
    if (ch) window.dispatchEvent(new Event('library'));
  }, () => { db = null; status('Saved on this device'); });
}

// Which copy of a song wins between devices: the newest, except that an unfilled copy never replaces a filled one.
const newer = (r, l) => !l || (listed(r.id) && !r.deleted && !l.deleted && blank(r) !== blank(l) ? blank(l) : (r.updated || 0) > (l.updated || 0));

// For sync: take in another device's copy as is, and list or keep files without holding them all in memory.
const merge = s => { own.set(s.id, s); window.partsStale?.(); tx('songs', o => o.put(s, s.id)).catch(() => {}); };
const wipe = () => { own.clear(); window.partsStale?.(); return tx('songs', o => o.clear()); }; // only for starting the sandbox over
const fileIds = () => tx('files', s => s.getAllKeys(), 'readonly').catch(() => Object.keys(mem));
const keepFile = (id, b64) => tx('files', s => s.put({ b64, synced: true }, id)).catch(() => { mem[id] = { b64, synced: true }; });

// Which side of the app a song belongs to. Older songs have no 'sec', so work it out.
const secOf = s => s.sec || (s.kind === 'chords' ? 'g' : s.kind === 'pdf' || s.kind === 'img' ? 'p' : 'g');
const typeOf = s => s.kind === 'pdf' ? 'PDF' : s.kind === 'img' ? 'Photo' : s.tab ? 'Tab' : s.kind === 'score' ? (secOf(s) === 'p' ? 'Sheet' : 'Score') : s.type || M.kindOf(s.body);
// When a song was added. Older songs carry the time in their id.
const addedOf = s => s.added || (/^s[0-9a-z]{13}$/.test(s.id) && parseInt(s.id.slice(1, -5), 36)) || 0;
// A folder is one record: a name and an ordered list of song ids, from either instrument. A song can be in several.
// Folders made before this had no list; until one is changed, it is read from the 'folder' name (or old setlist tag) on each song.
const folderOf = s => s.folder ?? (s.tags || []).find(t => t !== 'Starters') ?? '';
const toFill = () => ({ id: FILL, kind: 'folder', title: 'To Fill In', updated: 0, ids: songs().filter(s => listed(s.id) && blank(s)).sort((a, b) => byName(a.artist || '', b.artist || '') || byName(a.title || '', b.title || '')).map(s => s.id) }); // worked out from the library, until it is first changed
const recs = f => [...own.values(), ...(!U && booted && !own.has(FILL) ? [toFill()].filter(r => r.ids.length) : [])].filter(s => s.kind === 'folder' && !s.deleted && mine(s) && (f == null || s.title === f)).sort((a, b) => !!b.ids - !!a.ids || b.updated - a.updated);
const byName = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
const folders = () => [...new Set([...recs().map(r => r.title), ...songs().map(folderOf)])].filter(Boolean).sort(byName);
const idsOf = f => { const r = recs(f)[0]; return r?.id === FILL ? r.ids.filter(i => { const x = get(i); return x && blank(x); }) : r?.ids || oldIds(f); }, oldIds = f => songs().filter(s => folderOf(s) === f).sort((a, b) => byName(a.title || '', b.title || '')).map(s => s.id);
const inFolder = f => [...new Set(idsOf(f))].map(get).filter(Boolean);
function setIds(f, ids) { const R = recs(f); save({ ...(R[0] || { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), kind: 'folder', title: f }), ids: [...new Set(ids)] }); R.slice(1).forEach(r => save({ ...r, deleted: true })); }
const addTo = (f, ids) => setIds(f, [...idsOf(f), ...ids]), takeOut = (f, ids) => setIds(f, idsOf(f).filter(i => !ids.includes(i)));
const order = (f, ids) => setIds(f, [...ids, ...idsOf(f).filter(i => !ids.includes(i))]);
const addFolder = f => { if (!folders().includes(f)) setIds(f, []); };
const drop = f => { recs(f).forEach(r => save({ ...r, deleted: true })); songs().filter(s => folderOf(s) === f).forEach(s => save({ ...s, folder: '' })); };
function renameFolder(a, b) { const ids = idsOf(a); drop(a); setIds(b, [...idsOf(b), ...ids]); }
function deleteFolder(f) { const ids = idsOf(f); drop(f); return () => setIds(f, ids); }
// Recordings are kept as plain blobs, on this device only, and never held in memory
const keepBlob = (id, b) => tx('files', s => s.put(b, id)), blob = id => tx('files', s => s.get(id), 'readonly'), dropBlob = id => tx('files', s => s.delete(id)).catch(() => {}), blobIds = pre => fileIds().then(L => L.filter(x => String(x).startsWith(pre)));
const putImg = (k, v) => tx('files', s => s.put(v, 'img:' + k)).catch(() => {});
const imgs = () => idb ? new Promise(ok => { const o = [], q = idb.transaction('files').objectStore('files').openCursor(IDBKeyRange.bound('img:', 'img:\uffff')); q.onsuccess = () => { const c = q.result; if (!c) return ok(o); o.push([c.key.slice(4), c.value]); c.continue(); }; q.onerror = () => ok(o); }) : Promise.resolve([]);
Object.assign(window, { Store: { DROPPED, turns, merge, wipe, newer, friends, setFriends, songsOf, dropFriend, get user() { return U; }, set user(id) { setUser(id); }, get owner() { return O?.id || ''; }, setOwner, lapsed: () => U !== (O?.id || '') && Date.now() - seen > HOURS, fileIds, keepFile, keepBlob, blob, dropBlob, blobIds, putImg, imgs, addedOf, folders, inFolder, addTo, takeOut, order, addFolder, renameFolder, deleteFolder, own, get state() { return state; }, songs, get, save, fileFor, putFile, getLocal, secOf, typeOf, PART,
  ready: null, async boot() { idb = await open; if (idb) try { (await tx('songs', o => o.getAll(), 'readonly')).forEach(s => own.has(s.id) || own.set(s.id, s)); } catch {} booted = true; if (U && !friends().some(u => u.id === U)) setUser(O?.id || ''); for (const id of DROPPED) { const o = own.get(id); if (o && !o.deleted && blank(o)) save({ ...o, deleted: true }); } window.partsStale?.(); connect(); } } });
}

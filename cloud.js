// Sync between devices through a private GitHub repository. Every device keeps its own full copy, so everything works offline.
// songs/<id>.json holds a song or folder, files/<id> holds a PDF, photo or score. The newest edit of a song wins.
const Cloud = (() => {
  let key = ls.get('ckey', ''), repo = ls.get('crepo', ''), S = ls.get('cstate', null) || fresh(), running = null, again = false, timer = 0, note = '', bad = '', at = ls.get('cat', 0);
  function fresh() { return { head: '', base: '', seen: {}, files: {}, done: {} }; } // seen: song file versions already read. done: the edit time last sent or received for each song.
  const on = () => !hosted && !!key && !!repo, keepS = () => ls.set('cstate', S), say = t => { note = t; if ($('cst')) $('cst').textContent = status(); };
  class Err extends Error { constructor(code, m) { super(m); this.code = code; } }
  async function api(path, { method = 'GET', body, raw } = {}) {
    let r; try { r = await fetch('https://api.github.com/repos/' + repo + path, { method, cache: 'no-store', headers: { Authorization: 'Bearer ' + key, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) }); } catch { throw new Err(0, 'Offline'); }
    if (r.ok) return raw ? r : r.json(); throw new Err(r.status, r.headers.get('x-ratelimit-remaining') === '0' ? 'limit' : (await r.json().catch(() => ({}))).message || '');
  }
  const pool = async (L, n, fn) => { let i = 0; await Promise.all([...Array(Math.min(n, L.length))].map(async () => { while (i < L.length) await fn(L[i++]); })); };
  const enc = new TextEncoder(), sha = async t => { const b = enc.encode(t), h = enc.encode(`blob ${b.length}\0`), a = new Uint8Array(h.length + b.length); a.set(h); a.set(b, h.length); return [...new Uint8Array(await crypto.subtle.digest('SHA-1', a))].map(x => x.toString(16).padStart(2, '0')).join(''); };
  const b64of = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(blob); });

  let branch = '';
  async function pull() { // read whatever changed since last time
    let head; branch ||= (await api('')).default_branch || 'main';
    try { head = (await api('/git/ref/heads/' + branch)).object.sha; } catch (e) { if (e.code !== 409 && e.code !== 404) throw e; await api('/contents/README.md', { method: 'PUT', body: { message: 'Start the library', content: btoa('Songs and folders from the Music stand app. The app keeps this up to date.\n') } }); head = (await api('/git/ref/heads/' + branch)).object.sha; }
    if (head === S.head) return 0;
    const base = (await api('/git/commits/' + head)).tree.sha, T = (await api(`/git/trees/${base}?recursive=1`)).tree, files = {}, L = []; let n = 0;
    for (const t of T) { const m = /^(songs|files)\/([\w-]+)(\.json)?$/.exec(t.path); if (!m || t.type !== 'blob') continue; if (m[1] === 'files') files[m[2]] = t.sha; else if (S.seen[m[2]] !== t.sha) L.push([m[2], t.sha]); }
    await pool(L, 6, async ([id, v]) => { let r; try { r = JSON.parse(await (await api('/git/blobs/' + v, { raw: true })).text()); } catch (e) { if (e instanceof Err) throw e; return; } if (!r || r.id !== id) return; const l = Store.own.get(id); if (Store.newer(r, l)) { Store.merge(r); if (cur?.id === id && !r.deleted) cur = r; S.done[id] = r.updated; n++; } else if (r.updated === l.updated) S.done[id] = r.updated; S.seen[id] = v; if (L.length > 8) say(`Getting ${L.length} songs`); });
    S.head = head; S.base = base; S.files = files; keepS(); if (n) dispatchEvent(new Event('library')); return n;
  }
  async function push() { // send what this device changed, as one commit per batch
    const have = new Set(await Store.fileIds()), all = [...Store.own.values()], up = s => s.parts && !s.deleted && !S.files[s.id] && have.has(s.id), D = all.filter(s => S.done[s.id] !== s.updated || up(s)); let left = D.length;
    for (let i = 0; i < D.length; i += 25) {
      const B = D.slice(i, i + 25), tree = [], got = [], F = {};
      for (const s of B) {
        if (left > 3) say(`Sending ${left} songs`); left--;
        if (up(s)) { const f = await Store.getLocal(s.id); if (f) { F[s.id] = (await api('/git/blobs', { method: 'POST', body: { content: f.b64, encoding: 'base64' } })).sha; tree.push({ path: 'files/' + s.id, mode: '100644', type: 'blob', sha: F[s.id] }); } }
        if (s.deleted && S.files[s.id]) { F[s.id] = null; tree.push({ path: 'files/' + s.id, mode: '100644', type: 'blob', sha: null }); }
        const t = JSON.stringify(s); tree.push({ path: `songs/${s.id}.json`, mode: '100644', type: 'blob', content: t }); got.push([s.id, s.updated, await sha(t)]);
      }
      const t = await api('/git/trees', { method: 'POST', body: { base_tree: S.base, tree } }), c = await api('/git/commits', { method: 'POST', body: { message: B.length === 1 ? `Update ${B[0].title || 'a song'}` : `Update ${B.length} songs`, tree: t.sha, parents: [S.head] } });
      await api('/git/refs/heads/' + branch, { method: 'PATCH', body: { sha: c.sha, force: false } }); // refused if another device got there first; sync() then reads theirs and tries again
      S.head = c.sha; S.base = t.sha; for (const [id, u, v] of got) { S.done[id] = u; S.seen[id] = v; } for (const k in F) F[k] ? S.files[k] = F[k] : delete S.files[k]; keepS();
    }
    return D.length;
  }
  async function fetchFile(id) { const b = await b64of(await (await api('/git/blobs/' + S.files[id], { raw: true })).blob()); await Store.keepFile(id, b); return b; }
  async function files() { // PDFs, photos and scores come down too, so they open with no connection
    const have = new Set(await Store.fileIds()), L = [...Store.own.values()].filter(s => !s.deleted && s.parts && !have.has(s.id) && S.files[s.id]); let n = L.length; await pool(L, 2, async s => { say(`Getting ${n} ${n === 1 ? 'file' : 'files'}`); await fetchFile(s.id); n--; });
  }
  async function round() {
    for (let i = 0; ; i++) try { await pull(); await push(); break; } catch (e) { if ((e.code !== 422 && e.code !== 409) || i > 4) throw e; S.head = ''; await new Promise(r => setTimeout(r, 300 + Math.random() * 900 * (i + 1))); }
    await files();
  }
  const WHY = e => e.code === 401 ? 'GitHub didn’t accept the key. It may have expired. Make a new one and connect again.' : e.message === 'limit' || e.code === 429 ? 'GitHub asked for a break. Sync will resume within the hour.' : e.code === 403 ? 'The key can’t save to this repository. Give it Contents: Read and write.' : e.code === 404 ? 'Can’t find that repository with this key. Check the name, and that the key includes it.' : e.code === 0 ? '' : 'Sync hit a problem. It will try again.';
  function sync() {
    clearTimeout(timer); if (!on() || navigator.onLine === false) return Promise.resolve(); if (running) { again = true; return running; }
    return running = round().then(() => { bad = ''; at = Date.now(); ls.set('cat', at); if (typeof Art !== 'undefined') Art.sweep(); }, e => { const w = WHY(e); if (!e.code && !(e instanceof Err)) console.error(e); if (w && w !== bad && /key/.test(w)) toast(w); bad = w; }).then(() => { running = null; say(''); if (again) { again = false; soon(500); } });
  }
  const soon = ms => { if (!on()) return; clearTimeout(timer); timer = setTimeout(sync, ms); };
  const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : new Date(t).toLocaleDateString(); };
  const status = () => !on() ? 'Off' : note || bad || (navigator.onLine === false ? 'Offline. Changes will sync later.' : at ? 'Synced ' + ago(at) : 'Connecting');
  async function connect(r, k) {
    const old = [repo, key]; repo = r.trim().replace(/^https?:\/\/github\.com\//, '').replace(/(\.git)?\/*$/, ''); key = k.trim(); branch = ''; if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { [repo, key] = old; throw new Error('Write the repository as name/repository.'); }
    try { const j = await api(''); if (!j.private) throw new Error('That repository is public, so anyone could read your songs. Use a private one.'); branch = j.default_branch; } catch (e) { [repo, key] = old; branch = ''; throw e instanceof Err ? new Error(WHY(e) || 'You’re offline. Connect to the internet and try again.') : e; }
    if (repo !== old[0]) S = fresh(); ls.set('crepo', repo); ls.set('ckey', key); keepS(); at = 0; bad = ''; await sync(); if (bad) { const b = bad; off(); throw new Error(b); }
  }
  function off() { key = ''; ls.set('ckey', ''); clearTimeout(timer); }
  function panel() {
    unpop(); const D = $('dlg'); D.onclose = null; D.oninput = null; D.onclick = null; const me = /^([\w-]+)\.github\.io$/.exec(location.hostname)?.[1] || '', close = `<button class="ib" id="ex" aria-label="Close">${ic('x')}</button>`;
    if (on()) {
      D.innerHTML = `<div class="row"><h2 class="grow">Sync</h2>${close}</div><p style="margin:12px 0 4px;font-weight:600" id="cst" role="status">${esc(status())}</p><p class="mute">Saving to <a href="https://github.com/${esc(repo)}" target="_blank" rel="noopener">${esc(repo)}</a>. Songs, folders and their order sync. Your display settings stay on each device.</p><p class="mute" style="margin-top:12px">To add another device, open the app there, go to this screen and paste the same key.</p><div class="row" style="margin-top:18px"><button class="cta" id="cn">Sync Now</button><button class="sec" id="co">Disconnect</button></div>`;
      $('cn').onclick = () => { say('Syncing'); sync().then(() => say('')); }; $('co').onclick = () => { off(); panel(); toast('Disconnected. Your songs are still on this device.'); };
    } else {
      D.innerHTML = `<div class="row"><h2 class="grow">Sync Your Devices</h2>${close}</div><p class="mute" style="margin-top:10px">Add a song on one device and it shows up on the rest. Songs are kept in a private GitHub repository that only you can open.</p>
      <ol class="stp3"><li><b>Make the repository</b><span>Keep it private. Skip this if you’ve already made it.</span><a class="sec" target="_blank" rel="noopener" href="https://github.com/new?name=music-stand-library&visibility=private">Create on GitHub</a></li><li><b>Make a key for it</b><span>Under Repository access, choose Only select repositories and pick music-stand-library. Under Permissions, Contents should say Read and write.</span><a class="sec" target="_blank" rel="noopener" href="https://github.com/settings/personal-access-tokens/new?name=Music+stand&description=Syncs+songs+between+devices&expires_in=365&contents=write">Create Key</a></li><li><b>Paste the key here</b><span>On your other devices this is the only step. Use the same key.</span></li></ol>
      <form id="cf"><label>Key<input class="inp" id="ck" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></label><label style="margin-top:12px">Repository<input class="inp" id="cr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(repo || (me ? me + '/music-stand-library' : ''))}" placeholder="yourname/music-stand-library"></label><p class="dng" id="ce" role="alert" style="margin-top:10px" hidden></p><div class="row" style="margin-top:16px"><span class="grow mute" id="cst2"></span><button class="cta" id="cc">Connect</button></div></form>`;
      $('cf').onsubmit = async e => { e.preventDefault(); if (!$('ck').value.trim()) return $('ck').focus(); $('ce').hidden = true; $('cc').disabled = true; $('cst2').textContent = 'Connecting'; try { await connect($('cr').value, $('ck').value); if (D.open) panel(); } catch (x) { if ($('ce')) { $('ce').textContent = x.message; $('ce').hidden = false; $('cc').disabled = false; $('cst2').textContent = ''; } } };
    }
    $('ex').onclick = () => { D.close(); refresh(); }; if (!D.open) D.showModal();
  }
  function start() { if (hosted) return; sync(); addEventListener('saved', () => soon(2500)); addEventListener('online', () => soon(800)); document.addEventListener('visibilitychange', () => { document.hidden ? timer && sync() : soon(300); }); setInterval(() => { if (!document.hidden && !running) sync(); }, 6e4); }
  return { start, sync, panel, status, on, file: async s => on() && S.files[s.id] ? fetchFile(s.id) : null };
})();

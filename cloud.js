// Sync between devices through a private GitHub repository. Every device keeps its own full copy, so everything works offline.
// songs/<id>.json holds a song or folder, files/<id> holds a PDF, photo or score. The newest edit of a song wins.
const Cloud = (() => {
  let key = ls.get('ckey', ''), repo = ls.get('crepo', ''), S = ls.get('cstate', null) || fresh(), running = null, again = false, timer = 0, note = '', bad = '', at = ls.get('cat', 0);
  function fresh() { return { head: '', base: '', seen: {}, files: {}, done: {} }; } // seen: song file versions already read. done: the edit time last sent or received for each song.
  const on = () => !hosted && !!key && !!repo, keepS = () => ls.set('cstate', S), say = t => { note = t; if ($('cst')) $('cst').textContent = status(); };
  // The copy served by serve.py is a sandbox: it takes songs in and never sends anything out, so changes and deletions there can't reach the real library.
  const box = ls.get('cbox', /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.port === '8000');
  class Err extends Error { constructor(code, m) { super(m); this.code = code; } }
  async function api(path, { method = 'GET', body, raw } = {}) {
    if (box && method !== 'GET') throw new Err(0, 'Sandbox'); // the one door out, and it's shut
    let r; try { r = await fetch('https://api.github.com/repos/' + repo + path, { method, cache: 'no-store', headers: { Authorization: 'Bearer ' + key, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) }); } catch { throw new Err(0, 'Offline'); }
    if (r.ok) return raw ? r : r.json(); throw new Err(r.status, r.headers.get('x-ratelimit-remaining') === '0' ? 'limit' : (await r.json().catch(() => ({}))).message || '');
  }
  const pool = async (L, n, fn) => { let i = 0; await Promise.all([...Array(Math.min(n, L.length))].map(async () => { while (i < L.length) await fn(L[i++]); })); };
  const enc = new TextEncoder(), sha = async t => { const b = enc.encode(t), h = enc.encode(`blob ${b.length}\0`), a = new Uint8Array(h.length + b.length); a.set(h); a.set(b, h.length); return [...new Uint8Array(await crypto.subtle.digest('SHA-1', a))].map(x => x.toString(16).padStart(2, '0')).join(''); };
  const b64of = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(blob); });

  let branch = '';
  // The songs and these notes live in different kinds of browser storage, and some browsers (MIDIWeb on the iPad) can lose one without the other. Anything noted as synced that is missing here, or older than noted, is fetched again.
  function mend() { let n = 0; for (const id of new Set([...Object.keys(S.seen), ...Object.keys(S.done)])) { const l = Store.own.get(id); if (!l || (l.updated || 0) < (S.done[id] || 0)) { delete S.seen[id]; delete S.done[id]; n++; } } if (n) S.head = ''; }
  async function pull() { // read whatever changed since last time
    mend();
    let head; branch ||= (await api('')).default_branch || 'main';
    try { head = (await api('/git/ref/heads/' + branch)).object.sha; } catch (e) { if (box || e.code !== 409 && e.code !== 404) throw e; await api('/contents/README.md', { method: 'PUT', body: { message: 'Start the library', content: btoa('Songs and folders from the Music stand app. The app keeps this up to date.\n') } }); head = (await api('/git/ref/heads/' + branch)).object.sha; }
    if (head === S.head) return 0;
    const base = (await api('/git/commits/' + head)).tree.sha, T = (await api(`/git/trees/${base}?recursive=1`)).tree, files = {}, L = []; let n = 0;
    for (const t of T) { const m = /^(songs|files)\/([\w-]+)(\.json)?$/.exec(t.path); if (!m || t.type !== 'blob') continue; if (m[1] === 'files') files[m[2]] = t.sha; else if (S.seen[m[2]] !== t.sha) L.push([m[2], t.sha]); }
    await pool(L, 6, async ([id, v]) => { let r; try { r = JSON.parse(await (await api('/git/blobs/' + v, { raw: true })).text()); } catch (e) { if (e instanceof Err) throw e; return; } if (!r || r.id !== id) return; const l = Store.own.get(id); if (r.prog && l?.prog) { if (ahead(l.prog, r.prog)) Store.save({ ...l, prog: furthest(l.prog, r.prog) }); else { Store.merge(r); S.done[id] = r.updated; } S.seen[id] = v; n++; return; } // lesson progress adds up instead of the newest winning
      if (Store.newer(r, l)) { Store.merge(r); if (cur?.id === id && !r.deleted) cur = r; S.done[id] = r.updated; n++; } else if (r.updated === l.updated) S.done[id] = r.updated; S.seen[id] = v; if (L.length > 8) say(`Getting ${L.length} songs`); });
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
    for (let i = 0; ; i++) try { await pull(); if (!box) await push(); break; } catch (e) { if ((e.code !== 422 && e.code !== 409) || i > 4) throw e; S.head = ''; await new Promise(r => setTimeout(r, 300 + Math.random() * 900 * (i + 1))); }
    await files();
  }
  async function over() { // the sandbox goes back to being an exact copy. Checks GitHub answers before letting go of anything.
    clearTimeout(timer); await running; if (navigator.onLine === false) throw new Err(0, 'Offline'); await api(''); await Store.wipe(); S = fresh(); keepS(); await sync(); if (bad) throw new Error(bad);
  }
  const lib = () => repo.split('/')[1] || 'music-stand-library';
  const WHY = e => e.code === 401 ? 'GitHub didn’t accept that key. It may have expired, or part of it is missing. Make a new one and paste it again.' : e.message === 'limit' || e.code === 429 ? 'GitHub asked for a break. Sync will resume within the hour.' : e.code === 403 ? 'That key can look but not save. Make a new one, and check that Contents says Read and write.' : e.code === 404 ? `That key can’t see ${lib()}. Make a new one: choose Only select repositories, then tick ${lib()}.` : e.code === 0 ? '' : 'Sync hit a problem. It will try again.';
  function sync() {
    clearTimeout(timer); if (!on() || navigator.onLine === false) return Promise.resolve(); if (running) { again = true; return running; }
    return running = round().then(() => { bad = ''; at = Date.now(); ls.set('cat', at); if (typeof Art !== 'undefined') Art.sweep(); }, e => { const w = WHY(e); if (!e.code && !(e instanceof Err)) console.error(e); if (w && w !== bad && /key/.test(w)) toast(w); bad = w; }).then(() => { running = null; say(''); if (again) { again = false; soon(500); } });
  }
  const soon = ms => { if (!on()) return; clearTimeout(timer); timer = setTimeout(sync, ms); };
  const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : new Date(t).toLocaleDateString(); };
  const status = () => !on() ? 'Off' : note || bad || (navigator.onLine === false ? 'Offline. Changes will sync later.' : at ? (box ? 'Copied ' : 'Synced ') + ago(at) : 'Connecting');
  async function mineRepo(k) { // which private repository this key was made for
let r; try { r = await fetch('https://api.github.com/user/repos?per_page=100&affiliation=owner', { cache: 'no-store', headers: { Authorization: 'Bearer ' + k, Accept: 'application/vnd.github+json' } }); } catch { throw new Error('You’re offline. Connect to the internet and try again.'); }
    if (r.status === 401) throw new Error(WHY({ code: 401 })); if (!r.ok) return ''; const L = (await r.json()).filter(x => x.private); return (L.find(x => x.name === 'music-stand-library') || (L.length === 1 ? L[0] : null))?.full_name || '';
  }
  async function connect(r, k) {
    k = (/(github_pat_|gh[pou]_)\w+/.exec(k) || [k])[0]; if (!r.trim()) r = await mineRepo(k) || r; const old = [repo, key]; repo = r.trim().replace(/^https?:\/\/github\.com\//, '').replace(/(\.git)?\/*$/, ''); key = k.trim(); branch = ''; if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { [repo, key] = old; throw new Error('That key can’t see a private library. Make a new one: choose Only select repositories, then tick music-stand-library.'); }
    try { const j = await api(''); if (!j.private) throw new Error('That repository is public, so anyone could read your songs. Use a private one.'); branch = j.default_branch; } catch (e) { [repo, key] = old; branch = ''; throw e instanceof Err ? new Error(WHY(e) || 'You’re offline. Connect to the internet and try again.') : e; }
    if (repo !== old[0]) S = fresh(); ls.set('crepo', repo); ls.set('ckey', key); keepS(); at = 0; bad = ''; await sync(); if (bad) { const b = bad; off(); throw new Error(b); }
  }
  function off() { key = ''; ls.set('ckey', ''); clearTimeout(timer); }
  // Setting it up, one thing at a time. The step is remembered, since GitHub opens in between.
  const step = v => v === undefined ? ls.get('cstep', '') : ls.set('cstep', v), owner = () => Store.owner ? '' : /^([\w-]+)\.github\.io$/.exec(location.hostname)?.[1] || '', NEW = 'https://github.com/new?name=music-stand-library&visibility=private&description=Songs+from+Music+stand', KEY = 'https://github.com/settings/personal-access-tokens/new?name=Music+stand&description=Syncs+songs+between+devices&expires_in=365&contents=write';
  const out = (u, l) => `<a class="cta gol" target="_blank" rel="noopener" href="${u}">${l}</a>`, list = L => `<ol class="stp3">${L.map(x => `<li><span class="big">${x}</span></li>`).join('')}</ol>`;
  function panel(first) {
    unpop(); const D = $('dlg'); D.onclose = null; D.oninput = null; D.onclick = null; const go = s => { step(s); panel(); }, at = on() ? first === 'share' ? 'share' : 'on' : step() || (box ? 'join' : ''), N = { repo: 1, key: 2, paste: 3 }[at];
    const top = (h, b) => `<div class="row">${b === undefined ? '' : `<button class="ib" id="cb" aria-label="Back">${ic('back')}</button>`}<h2 class="grow">${h}</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div>${N ? `<p class="mute" style="margin:6px 0 0">Step ${N} of 3</p>` : ''}`;
    const pasteBox = `<div class="row" style="margin-top:18px"><button class="cta" id="cp">Paste Key</button><span class="grow mute" id="cst2" role="status"></span></div><p class="dng" id="ce" role="alert" style="margin-top:12px" hidden></p><details class="alt"><summary>Type it instead</summary><form id="cf"><label>Key<input class="inp" id="ck" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></label><label style="margin-top:12px">Library, if you named it something else<input class="inp" id="cr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(repo || (owner() ? owner() + '/music-stand-library' : ''))}" placeholder="yourname/music-stand-library"></label><div class="row" style="margin-top:14px"><span class="grow"></span><button class="sec" id="cc">Connect</button></div></form></details>`;
    const V = {
      on: () => box ? `${top('Sandbox')}<p style="margin:12px 0 4px;font-weight:600" id="cst" role="status">${esc(status())}</p><p class="mute">This is a copy of your library for trying things out. New songs come in by themselves. Nothing you change or delete here leaves this page.</p><div class="row wrap" style="margin-top:18px"><button class="cta" id="cn">Get New Songs</button><button class="sec" id="cv">Start Over</button><button class="sec" id="co">Turn Off Here</button></div>` : `${top('Sync')}<p style="margin:12px 0 4px;font-weight:600" id="cst" role="status">${esc(status())}</p><p class="mute">Your songs and folders are saved to your private library on GitHub, and every device you add stays the same. <a href="https://github.com/${esc(repo)}" target="_blank" rel="noopener">See it</a></p><div class="row wrap" style="margin-top:18px"><button class="cta" id="ca">Add Another Device</button><button class="sec" id="cn">Sync Now</button><button class="sec" id="co">Turn Off Here</button></div>`,
      share: () => `${top('Add Another Device', 1)}${list(['Press Copy Key. <button class="sec" id="cy">Copy Key</button>', 'Get it to the other device. Between an iPad and a Mac on the same Apple account, copying here and pasting there just works. Otherwise put it in a private note.', `On the other device, open Music stand. On the Stand press ${ic('gear', 20)}, then <b>Sync Devices</b>, <b>I Set It Up on Another Device</b>, and paste.`])}<p class="mute">Treat the key like a password. Anyone who has it can read and change your library.</p>`,
      '': () => `${top('Sync Your Devices')}<p class="mute" style="margin-top:10px">Add a song on one device and it shows up on the others. It’s free, and your songs stay in a private library on your GitHub account. Setting it up takes about three minutes, once.</p><div class="list" style="margin-top:16px"><button class="r" id="c1"><span class="grow">Set It Up<br><span class="mute sm">This is my first device</span></span>${ic('fwd', 18)}</button><button class="r" id="c2"><span class="grow">I Set It Up on Another Device<br><span class="mute sm">I just need to connect this one</span></span>${ic('fwd', 18)}</button></div>`,
      repo: () => `${top('Make Your Library', '')}${list(['Press Open GitHub. The form is already filled in.', 'Check that it says <b>Private</b>.', 'Press <b>Create repository</b> at the bottom, then come back here.'])}<div class="row wrap">${out(NEW, 'Open GitHub')}<button class="sec" id="cx">I’ve Done This</button></div>`,
      key: () => `${top('Make a Key', '')}<p class="mute" style="margin-top:8px">The key lets this app save to your library, and nothing else.</p>${list(['Press Open GitHub.', 'Under <b>Repository access</b>, choose <b>Only select repositories</b>, then pick <b>music-stand-library</b>.', 'Leave the rest alone. Press <b>Generate token</b> at the bottom, and again if it asks.', 'GitHub shows a long code starting with <b>github_pat_</b>. Press the copy button beside it, then come back here.'])}<div class="row wrap">${out(KEY, 'Open GitHub')}<button class="sec" id="cx">I’ve Copied the Key</button></div>`,
      paste: () => `${top('Paste the Key', '')}<p style="margin-top:12px">Press Paste Key. If your device asks, press <b>Paste</b> again.</p>${pasteBox}`,
      join: () => `${top('Connect This Device', box ? undefined : '')}${box ? '<p class="mute" style="margin-top:10px">This page is a sandbox. It copies your songs in and never sends anything back.</p>' : ''}${list([`On the device that already syncs, open the Stand and press ${ic('gear', 20)}, then <b>Sync Devices</b>, <b>Add Another Device</b> and <b>Copy Key</b>.`, 'Get the key onto this device, copy it, then press Paste Key.'])}${pasteBox}`
    };
    D.innerHTML = (V[at] || V[''])(); $('ex').onclick = () => { D.close(); refresh(); }; if (!D.open) D.showModal(); D.scrollTop = 0; const click = (i, f) => { if ($(i)) $(i).onclick = f; };
    click('cb', () => at === 'share' ? panel() : go({ repo: '', key: 'repo', paste: 'key', join: '' }[at])); click('c1', () => go('repo')); click('c2', () => go('join')); click('cx', () => go(at === 'repo' ? 'key' : 'paste'));
    click('cn', () => { say('Syncing'); sync().then(() => say('')); }); click('co', () => { off(); step(''); panel(); toast('Sync is off on this device. Your songs are still here.'); }); click('ca', () => panel('share'));
    click('cv', () => { D.innerHTML = `<h2>Start Over?</h2><p class="mute" style="margin:8px 0 18px">Everything you added or changed in this sandbox is replaced with a fresh copy of your library. Your real library isn’t touched.</p><div class="row" style="justify-content:flex-end"><button class="sec" id="vx">Cancel</button><button class="cta" id="vo">Start Over</button></div>`; $('vx').onclick = () => panel(); $('vo').onclick = async () => { $('vo').disabled = $('vx').disabled = true; $('vo').textContent = 'Copying'; try { await over(); location.reload(); } catch (e) { toast(e instanceof Err ? WHY(e) || 'You’re offline. Nothing was changed.' : e.message); panel(); } }; });
    click('cy', async () => { try { await navigator.clipboard.writeText(key); $('cy').textContent = 'Copied'; } catch { toast('Copying is blocked in this browser'); } });
    const join = async k => { k = k.trim(); $('ce').hidden = true; const bad = m => { if (!$('ce')) return; $('ce').textContent = m; $('ce').hidden = false; $('cst2').textContent = ''; $('cp').disabled = $('cc').disabled = false; };
      if (!/(github_pat_|gh[pou]_)\w{10}/.test(k)) return bad(k ? 'That isn’t the key. It starts with github_pat_. Go back to GitHub and press the copy button beside it.' : 'Nothing copied yet.'); $('cp').disabled = $('cc').disabled = true; $('cst2').textContent = 'Connecting';
      try { try { await connect($('cr').value, k); } catch (e) { const r = await mineRepo(k); if (!r || r === $('cr').value.trim()) throw e; await connect(r, k); } const was = at; step(''); if (D.open) { panel(was === 'paste' ? 'share' : ''); toast(box ? 'Your songs are here' : was === 'paste' ? 'Syncing. Now add your other device.' : 'This device is syncing'); } } catch (x) { bad(x.message); } };
    click('cp', async () => { let k; try { k = await navigator.clipboard.readText(); } catch { D.querySelector('.alt').open = true; $('ck').focus(); return; } join(k); }); if ($('cf')) $('cf').onsubmit = e => { e.preventDefault(); $('ck').value.trim() ? join($('ck').value) : $('ck').focus(); };
  }
  function start() { if (hosted) return; sync(); addEventListener('saved', () => soon(2500)); addEventListener('online', () => soon(800)); document.addEventListener('visibilitychange', () => { document.hidden ? timer && sync() : soon(300); }); setInterval(() => { if (!document.hidden && !running) sync(); }, 6e4); }
  return { start, sync, panel, status, on, box, file: async s => on() && S.files[s.id] ? fetchFile(s.id) : null };
})();

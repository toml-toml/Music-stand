// The owner's own list for working on the app: ideas, what is in progress, bugs, and what is done. Only Tom sees it.
// Each line is its own record in the library, so it syncs, and lines added on two devices at once are both kept.
const Todo = (() => {
  const TABS = [['add', 'Ideas'], ['now', 'In Progress'], ['bug', 'Bugs'], ['done', 'Done']], NEXT = { add: ['now', 'Start'], bug: ['now', 'Start'], now: ['done', 'Done'], done: ['now', 'Reopen'] }, HINT = { add: 'Add an idea', now: 'Add a task', bug: 'What went wrong?', done: 'Add something finished' };
  const PRI = [['must', 'Must'], ['later', 'Eventually'], ['reach', 'Reach']], pri = r => PRI.some(p => p[0] === r.p) ? r.p : 'later', rank = r => PRI.findIndex(p => p[0] === pri(r)); // a line with no priority counts as Eventually
  let tab = 'add', editing = null, want = 'later';
  const mine = () => !Store.user && !Store.owner, all = () => [...Store.own.values()].filter(r => r.todo && !r.deleted), at = st => all().filter(r => r.st === st).sort((a, b) => st === 'done' ? b.updated - a.updated : rank(a) - rank(b) || a.added - b.added || a.n - b.n);
  const add = (text, st = tab) => { const L = text.split(/\r?\n/).map(t => t.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim()).filter(Boolean), now = Date.now(); L.forEach((t, n) => Store.save({ id: 'gear-todo-' + uid(), kind: 'gear', todo: t.slice(0, 500), st, p: want, added: now, n, ...(st === 'bug' ? { bug: true } : {}) })); return L.length; };
  const move = (r, st) => Store.save({ ...r, st, ...(st === 'bug' ? { bug: true } : {}) });
  const text = () => TABS.map(([st, l]) => [l, at(st)]).filter(x => x[1].length).map(([l, L]) => `${l}\n${L.map(r => `- ${r.todo}${r.bug && r.st !== 'bug' ? ' (bug)' : ''}${r.st !== 'done' && pri(r) !== 'later' ? ` (${pri(r)})` : ''}`).join('\n')}`).join('\n\n');
  const line = x => `<div class="r tdr"><button class="grow" data-e="${x.id}">${x.bug && tab !== 'bug' ? '<b class="tdg">Bug</b> ' : ''}${esc(x.todo)}</button>${tab === 'now' ? `<button class="ib" data-b="${x.id}" aria-label="${x.bug ? 'Back to Bugs' : 'Back to Ideas'}" title="${x.bug ? 'Back to Bugs' : 'Back to Ideas'}">${ic('undo', 20)}</button>` : ''}<button class="sec" data-m="${x.id}">${NEXT[tab][1]}</button></div>`;
  const groups = L => tab === 'done' ? `<div class="list">${L.map(line).join('')}</div>` : PRI.map(([p, l]) => [p, l, L.filter(r => pri(r) === p)]).filter(x => x[2].length).map(([p, l, G]) => `<h3 class="tdh ${p}">${l} <span class="tdn">${G.length}</span></h3><div class="list">${G.map(line).join('')}</div>`).join('');
  const open = () => $('dlg').open && !!$('tdb');
  function show() {
    if (!mine()) return; const D = $('dlg'); D.oninput = null; D.onclose = () => { editing = null; }; const r = editing && Store.get(editing); if (!r) editing = null;
    D.innerHTML = `<div id="tdb"><div class="row">${r ? `<button class="ib" id="tdk" aria-label="Back">${ic('back')}</button>` : ''}<h2 class="grow">${r ? 'Edit' : 'App To-Do'}</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div>${r ? `<textarea id="tde" class="tde" aria-label="Text" maxlength="500">${esc(r.todo)}</textarea><div style="margin-top:14px">${seg('tdm', TABS, r.st, 'flat')}</div><div style="margin-top:12px">${seg('tdp', PRI, pri(r), 'flat')}</div><div class="row" style="margin-top:18px"><button class="sec dng" id="tdx">Delete</button><span class="grow"></span><button class="cta" id="tds">Save</button></div>`
      : `<div style="margin-top:12px">${seg('tdt', TABS.map(([st, l]) => [st, `${l} <span class="tdn">${at(st).length || ''}</span>`]), tab, 'flat')}</div><form id="tdf" class="row" style="margin-top:14px;flex-wrap:nowrap"><input class="inp grow" id="tdi" style="margin:0" autocomplete="off" maxlength="500" aria-label="${HINT[tab]}" placeholder="${HINT[tab]}"><button class="cta">Add</button></form>${tab === 'done' ? '' : `<div style="margin-top:10px">${seg('tdq', PRI, want, 'flat')}</div>`}<div id="tdl" style="margin-top:14px">${groups(at(tab))}</div>${at(tab).length ? '' : '<p class="mute">Nothing here yet.</p>'}${all().length ? '<div class="row" style="margin-top:14px"><button class="txt" id="tdc">Copy Whole List</button></div>' : ''}`}</div>`;
    if (!D.open) D.showModal(); $('ex').onclick = () => D.close();
    if (r) {
      let st = r.st; let p = pri(r); onSeg('tdm', v => { st = v; }); onSeg('tdp', v => { p = v; }); const back = () => { editing = null; show(); }; $('tdk').onclick = back;
      $('tds').onclick = () => { const t = $('tde').value.replace(/\s+/g, ' ').trim(); if (!t) return $('tde').focus(); move({ ...r, todo: t, p }, st); tab = st; back(); };
      $('tdx').onclick = () => { Store.save({ ...r, deleted: true }); back(); toast('Deleted', 'Undo', () => { Store.save({ ...r }); if (open()) show(); }); }; return;
    }
    onSeg('tdt', v => { tab = v; show(); }); if ($('tdq')) onSeg('tdq', v => { want = v; $('tdi').focus(); }); const put = t => { if (add(t)) { show(); $('tdi').focus(); } }; $('tdf').onsubmit = e => { e.preventDefault(); put($('tdi').value); };
    $('tdi').onpaste = e => { const t = e.clipboardData?.getData('text') || ''; if (/\n./.test(t.trim())) { e.preventDefault(); put(t); } }; // a pasted list becomes one line each
    $('tdl').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.e) { editing = b.dataset.e; return show(); } const x = Store.get(b.dataset.m || b.dataset.b); if (!x) return; const to = b.dataset.b ? (x.bug ? 'bug' : 'add') : NEXT[x.st][0]; move(x, to); show(); toast('Moved to ' + TABS.find(t => t[0] === to)[1], 'Undo', () => { const n = Store.get(x.id); if (n) Store.save({ ...n, st: x.st }); if (open()) show(); }); };
    if ($('tdc')) $('tdc').onclick = async () => { try { await navigator.clipboard.writeText(text()); $('tdc').textContent = 'Copied'; } catch { toast('Copying is blocked in this browser'); } };
  }
  addEventListener('library', () => { if (open() && !editing && !$('tdi').value) show(); });
  return { show, add, text, at, get mine() { return mine(); } };
})();

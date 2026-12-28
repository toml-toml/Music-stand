// The owner's own list for working on the app: ideas, what is in progress, bugs, and what is done. Only Tom sees it.
// Each line is its own record in the library, so it syncs, and lines added on two devices at once are both kept.
const Todo = (() => {
  const TABS = [['add', 'Ideas'], ['now', 'In Progress'], ['bug', 'Bugs'], ['done', 'Done']], NEXT = { add: ['now', 'Start'], bug: ['now', 'Start'], now: ['done', 'Done'], done: ['now', 'Reopen'] }, HINT = { add: 'Add an idea', now: 'Add a task', bug: 'What went wrong?', done: 'Add something finished' };
  let tab = 'add', editing = null;
  const mine = () => !Store.user && !Store.owner, all = () => [...Store.own.values()].filter(r => r.todo && !r.deleted), at = st => all().filter(r => r.st === st).sort((a, b) => st === 'done' ? b.updated - a.updated : a.added - b.added || a.n - b.n);
  const add = (text, st = tab) => { const L = text.split(/\r?\n/).map(t => t.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim()).filter(Boolean), now = Date.now(); L.forEach((t, n) => Store.save({ id: 'gear-todo-' + uid(), kind: 'gear', todo: t.slice(0, 500), st, added: now, n, ...(st === 'bug' ? { bug: true } : {}) })); return L.length; };
  const move = (r, st) => Store.save({ ...r, st, ...(st === 'bug' ? { bug: true } : {}) });
  const text = () => TABS.map(([st, l]) => [l, at(st)]).filter(x => x[1].length).map(([l, L]) => `${l}\n${L.map(r => `- ${r.todo}${r.bug && r.st !== 'bug' ? ' (bug)' : ''}`).join('\n')}`).join('\n\n');
  const open = () => $('dlg').open && !!$('tdb');
  function show() {
    if (!mine()) return; const D = $('dlg'); D.oninput = null; D.onclose = () => { editing = null; }; const r = editing && Store.get(editing); if (!r) editing = null;
    D.innerHTML = `<div id="tdb"><div class="row">${r ? `<button class="ib" id="tdk" aria-label="Back">${ic('back')}</button>` : ''}<h2 class="grow">${r ? 'Edit' : 'App To-Do'}</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div>${r ? `<textarea id="tde" class="tde" aria-label="Text" maxlength="500">${esc(r.todo)}</textarea><div style="margin-top:14px">${seg('tdm', TABS, r.st, 'flat')}</div><div class="row" style="margin-top:18px"><button class="sec dng" id="tdx">Delete</button><span class="grow"></span><button class="cta" id="tds">Save</button></div>`
      : `<div style="margin-top:12px">${seg('tdt', TABS.map(([st, l]) => [st, `${l} <span class="tdn">${at(st).length || ''}</span>`]), tab, 'flat')}</div><form id="tdf" class="row" style="margin-top:14px;flex-wrap:nowrap"><input class="inp grow" id="tdi" style="margin:0" autocomplete="off" maxlength="500" aria-label="${HINT[tab]}" placeholder="${HINT[tab]}"><button class="cta">Add</button></form><div class="list" id="tdl" style="margin-top:14px">${at(tab).map(x => `<div class="r tdr"><button class="grow" data-e="${x.id}">${x.bug && tab !== 'bug' ? '<b class="tdg">Bug</b> ' : ''}${esc(x.todo)}</button><button class="sec" data-m="${x.id}">${NEXT[tab][1]}</button></div>`).join('')}</div>${at(tab).length ? '' : '<p class="mute">Nothing here yet.</p>'}${all().length ? '<div class="row" style="margin-top:14px"><button class="txt" id="tdc">Copy Whole List</button></div>' : ''}`}</div>`;
    if (!D.open) D.showModal(); $('ex').onclick = () => D.close();
    if (r) {
      let st = r.st; onSeg('tdm', v => { st = v; }); const back = () => { editing = null; show(); }; $('tdk').onclick = back;
      $('tds').onclick = () => { const t = $('tde').value.replace(/\s+/g, ' ').trim(); if (!t) return $('tde').focus(); move({ ...r, todo: t }, st); tab = st; back(); };
      $('tdx').onclick = () => { Store.save({ ...r, deleted: true }); back(); toast('Deleted', 'Undo', () => { Store.save({ ...r }); if (open()) show(); }); }; return;
    }
    onSeg('tdt', v => { tab = v; show(); }); const put = t => { if (add(t)) { show(); $('tdi').focus(); } }; $('tdf').onsubmit = e => { e.preventDefault(); put($('tdi').value); };
    $('tdi').onpaste = e => { const t = e.clipboardData?.getData('text') || ''; if (/\n./.test(t.trim())) { e.preventDefault(); put(t); } }; // a pasted list becomes one line each
    $('tdl').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.e) { editing = b.dataset.e; return show(); } const x = Store.get(b.dataset.m); if (x) { move(x, NEXT[x.st][0]); show(); } };
    if ($('tdc')) $('tdc').onclick = async () => { try { await navigator.clipboard.writeText(text()); $('tdc').textContent = 'Copied'; } catch { toast('Copying is blocked in this browser'); } };
  }
  addEventListener('library', () => { if (open() && !editing && !$('tdi').value) show(); });
  return { show, add, text, at, get mine() { return mine(); } };
})();

// Who is using the app. Tom always is, unless a friend is picked in Settings. Each person has their own songs, folders and Stand.
function users() {
  const D = $('dlg'), L = Store.friends(); D.onclose = null; D.oninput = null;
  D.innerHTML = `<div class="row"><h2 class="grow">Users</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div><div class="list" id="ul" style="margin-top:12px">${[{ id: '', name: 'Tom' }, ...L].map(u => `<div class="r prow"><button class="grow row" data-u="${esc(u.id)}" ${u.id === Store.user ? 'aria-current="true"' : ''}><span style="width:26px;display:flex;color:var(--ac)">${u.id === Store.user ? ic('check', 20) : ''}</span>${esc(u.name)}</button>${u.id ? `<button class="ib" data-e="${esc(u.id)}" aria-label="Options for ${esc(u.name)}">${ic('more', 20)}</button>` : ''}</div>`).join('')}<button class="r" id="un">${ic('plus')}<span class="grow">Add a Friend</span></button></div><p class="mute" style="margin-top:12px">Everyone has their own songs and folders. The app goes back to Tom after 3 hours without a friend using it.</p>`;
  if (!D.open) D.showModal(); $('ex').onclick = () => D.close();
  $('ul').onclick = e => {
    const e2 = e.target.closest('[data-e]'), b = e.target.closest('[data-u]');
    if (b) { D.close(); return be(b.dataset.u); }
    if (e.target.closest('#un')) return ask('Add a Friend', '', n => { const id = uid(); Store.setFriends([...Store.friends(), { id, name: n.slice(0, 24) }]); D.close(); be(id); });
    if (e2) friend(Store.friends().find(u => u.id === e2.dataset.e));
  };
}
function friend(u) {
  const D = $('dlg'), n = Store.songsOf(u.id).length;
  D.innerHTML = `<div class="row"><h2 class="grow">${esc(u.name)}</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div><div class="list" style="margin-top:12px"><button class="r" id="ur">${ic('edit')}<span class="grow">Rename</span></button><button class="r dng" id="ud">${ic('trash')}<span class="grow">Delete ${esc(u.name)}${n ? ` and ${n} ${n === 1 ? 'song' : 'songs'}` : ''}</span></button></div>`;
  $('ex').onclick = users; $('ur').onclick = () => ask('Rename', u.name, v => { Store.setFriends(Store.friends().map(x => x.id === u.id ? { ...x, name: v.slice(0, 24) } : x)); users(); if (Store.user === u.id) home(); });
  $('ud').onclick = () => { const undo = Store.dropFriend(u.id); D.close(); if (Store.user === u.id) be('', 1); toast(`Deleted ${u.name}`, 'Undo', () => { undo(); be(u.id); }); };
}
function be(id, quiet) { // switch person: everything on screen belongs to someone, so start again from the Stand
  if (id === Store.user) return; Store.user = id; window.partsStale?.(); folder = null; who = null; deckAt = {}; front.last = ''; for (const s of 'gp') if (/songs|artist/.test(tabOf[s])) tabOf[s] = 'home'; go('home'); if (!quiet) toast(id ? `Hi, ${Store.friends().find(u => u.id === id)?.name}` : 'Back to Tom'); Art.sweep(); Tempo.sweep();
}
// A friend's turn ends by itself, so the app is Tom's again next time it is opened
setInterval(() => { if (Store.user && !document.hidden && !Store.lapsed()) Store.user = Store.user; }, 6e4);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Store.lapsed()) { go('home'); be(''); } });

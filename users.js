// Who is using the app. Each person has their own songs, folders and Stand, and each device belongs to one of them: Tom, unless it was set up for a friend.
const people2 = () => [{ id: '', name: 'Tom' }, ...Store.friends()], nameOfUser = id => people2().find(u => u.id === id)?.name || 'Tom';
function users() {
  const D = $('dlg'), o = Store.owner; D.onclose = null; D.oninput = null;
  D.innerHTML = `<div class="row"><h2 class="grow">Users</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div><div class="list" id="ul" style="margin-top:12px">${people2().sort((a, b) => (b.id === o) - (a.id === o)).map(u => `<div class="r prow"><button class="grow row" data-u="${esc(u.id)}" ${u.id === Store.user ? 'aria-current="true"' : ''}><span style="width:26px;display:flex;color:var(--ac)">${u.id === Store.user ? ic('check', 20) : ''}</span><span class="grow">${esc(u.name)}</span>${u.id === o ? '<span class="mute sm">This device</span>' : ''}</button>${u.id || o ? `<button class="ib" data-e="${esc(u.id)}" aria-label="Options for ${esc(u.name)}">${ic('more', 20)}</button>` : ''}</div>`).join('')}<button class="r" id="un">${ic('plus')}<span class="grow">Add Someone Here</span></button>${hosted ? '' : `<button class="r" id="us">${ic('send')}<span class="grow">Send the App to a Friend<br><span class="mute sm">For their own phone, tablet or computer</span></span></button>`}</div><p class="mute" style="margin-top:12px">Everyone has their own songs and folders. This device goes back to ${esc(nameOfUser(o))} after 3 hours without a guest.</p>`;
  if (!D.open) D.showModal(); $('ex').onclick = () => D.close();
  $('ul').onclick = e => {
    const m = e.target.closest('[data-e]'), b = e.target.closest('[data-u]');
    if (b) { D.close(); return be(b.dataset.u); }
    if (e.target.closest('#us')) return invite();
    if (e.target.closest('#un')) return ask('Add Someone', '', n => { D.close(); be(join2(n)); });
    if (m) person(people2().find(u => u.id === m.dataset.e));
  };
}
const join2 = n => { const id = uid(); Store.setFriends([...Store.friends(), { id, name: n.slice(0, 24) }]); return id; };
async function invite() { const url = location.origin + location.pathname + '?friend'; try { if (navigator.share) await navigator.share({ title: 'Music stand', url }); else { await navigator.clipboard.writeText(url); toast('Link copied'); } } catch (e) { if (e?.name !== 'AbortError') toast(url); } }
function person(u) {
  const D = $('dlg'), n = Store.songsOf(u.id).length, mine = u.id === Store.owner;
  D.innerHTML = `<div class="row"><h2 class="grow">${esc(u.name)}</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div><div class="list" style="margin-top:12px">${mine ? '' : `<button class="r" id="uo">${ic('home')}<span class="grow">Make This ${esc(u.name)}’s Device<br><span class="mute sm">Always opens as ${esc(u.name)}</span></span></button>`}${u.id ? `<button class="r" id="ur">${ic('edit')}<span class="grow">Rename</span></button>` : ''}${u.id && !mine ? `<button class="r dng" id="ud">${ic('trash')}<span class="grow">Delete ${esc(u.name)}${n ? ` and ${n} ${n === 1 ? 'song' : 'songs'}` : ''}</span></button>` : ''}</div>`;
  $('ex').onclick = users; if ($('uo')) $('uo').onclick = () => { Store.setOwner(u.id); D.close(); Store.user === u.id ? home() : be(u.id); };
  if ($('ur')) $('ur').onclick = () => ask('Rename', u.name, v => { Store.setFriends(Store.friends().map(x => x.id === u.id ? { ...x, name: v.slice(0, 24) } : x)); users(); if (Store.user === u.id) home(); });
  if ($('ud')) $('ud').onclick = () => { const undo = Store.dropFriend(u.id), on = Store.user === u.id; D.close(); if (on) be(Store.owner, 1); toast(`Deleted ${u.name}`, 'Undo', () => { undo(); if (on) be(u.id); }); };
}
function be(id, quiet) { // switch person: everything on screen belongs to someone, so start again from the Stand
  if (id === Store.user) return; Store.user = id; window.partsStale?.(); folder = null; who = null; deckAt = {}; front.last = ''; for (const s of 'gp') if (/songs|artist/.test(tabOf[s])) tabOf[s] = 'home'; go('home'); if (!quiet) toast(id === Store.owner ? `Back to ${nameOfUser(id)}` : `Hi, ${nameOfUser(id)}`); Art.sweep(); Tempo.sweep();
}
// Opened from the link sent to a friend: ask who they are once, and the device is theirs
function welcome() { if (!/[?&]friend\b/.test(location.search) || Store.owner) return; ask('What’s your name?', '', n => { const id = join2(n); Store.setOwner(id); be(id, 1); toast(`Hi, ${nameOfUser(id)}`); }); }
// A guest's turn ends by itself, so the device is its owner's again next time it is opened
setInterval(() => { if (Store.user !== Store.owner && !document.hidden && !Store.lapsed()) Store.user = Store.user; }, 6e4);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Store.lapsed()) { go('home'); be(Store.owner); } });

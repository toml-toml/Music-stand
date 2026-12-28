// Carries a message from an Ultimate Guitar page to the open app, and the answer back. Keeps nothing and sends nothing anywhere else.
const LIVE = 'https://toml-toml.github.io/Music-stand/', APPS = [LIVE + '*', 'http://localhost:8000/*'];
const send = (id, m) => chrome.tabs.sendMessage(id, m).catch(() => null);

async function deliver(m, from) {
  const T = await chrome.tabs.query({ url: APPS }), first = t => t.id === from?.openerTabId ? 1 : 0; // the app that opened this page, then the one used last
  T.sort((a, b) => first(b) - first(a) || (b.lastAccessed || 0) - (a.lastAccessed || 0));
  for (const t of T) { const r = await send(t.id, m); if (r) return r; }
  if (T.length) return { error: 'Refresh Music Stand, then try again.' };
  if (m.do !== 'add') return { closed: true };
  const t = await chrome.tabs.create({ url: LIVE, active: false }); // the app is closed: open it behind this page
  for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 300)); const r = await send(t.id, m); if (r) return r; }
  return { error: 'Open Music Stand, then try again.' };
}

chrome.runtime.onMessage.addListener((m, sender, reply) => { deliver(m, sender.tab).then(reply, () => reply({ error: 'That didn’t work. Try again.' })); return true; });

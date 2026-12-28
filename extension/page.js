// The button on an Ultimate Guitar page. It reads the page only when pressed, one song at a time.
(() => {
  const isTab = () => location.pathname.startsWith('/tab/'), here = () => location.origin + location.pathname, UG = /^https:\/\/([\w-]+\.)?ultimate-guitar\.com\//;
  const host = document.createElement('div'), root = host.attachShadow({ mode: 'open' }), css = new CSSStyleSheet(); host.id = 'music-stand-adder';
  css.replaceSync(`:host{all:initial;position:fixed;z-index:2147483647;right:20px;bottom:20px}
    .box{display:flex;align-items:center;gap:6px;padding:6px;border-radius:99px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.1),0 8px 28px rgba(0,0,0,.28);font:600 15px/1.2 system-ui,sans-serif;color:#1c1c1e}
    button{all:unset;box-sizing:border-box;min-height:44px;padding:0 18px;border-radius:99px;cursor:pointer;display:flex;align-items:center}
    button:focus-visible{outline:3px solid #6aa5ff;outline-offset:2px} button[disabled]{opacity:.6;cursor:default}
    #add{background:#b3202c;color:#fff} #add:hover:not([disabled]){background:#981822} #next:hover{background:rgba(0,0,0,.07)} [hidden]{display:none!important}
    #say{padding:0 14px;max-width:300px} #say:empty{display:none}`);
  root.adoptedStyleSheets = [css]; root.innerHTML = '<div class="box"><span id="say" role="status"></span><button id="next" hidden></button><button id="add">Add to Music Stand</button></div>';
  const $ = id => root.getElementById(id), ask = m => chrome.runtime.sendMessage({ ...m, url: here() }).catch(() => ({ error: 'Refresh this page, then try again.' }));
  let next = '', busy = false, seen = '';

  function draw(r) { // what the app says about this page
    next = UG.test(r.next || '') ? r.next : ''; const mine = next && next.replace(/[?#].*$/, '') === here();
    $('say').textContent = r.error || r.bad || (r.have ? 'Already in your library' : r.fill ? `${r.left} to go` : ''); $('add').hidden = !!r.have;
    $('next').hidden = !r.fill || !next && !mine; $('next').textContent = mine ? 'Skip' : 'Next Song'; $('next').dataset.skip = mine ? '1' : '';
  }
  const text = p => p.innerText.replace(/\r\n?/g, '\n');
  function read() { // the same things a person would copy: the words on the page, and the tab itself with its spacing
    const h = document.createElement('div'); for (const p of document.querySelectorAll('pre')) { const c = document.createElement('pre'); c.textContent = text(p); h.append(c); }
    const a = document.createElement('a'); a.href = here(); a.textContent = 'English'; h.append(a); return { text: text(document.body), html: h.innerHTML, tab: [...h.querySelectorAll('pre')].map(p => p.textContent).sort((x, y) => y.length - x.length)[0] || '' };
  }
  const go = u => { if (UG.test(u || '')) location.href = u; };
  $('add').onclick = async e => {
    if (!e.isTrusted || busy) return; busy = true; $('add').disabled = true; $('say').textContent = 'Adding'; const r = await ask({ do: 'add', ...read() }) || { error: 'That didn’t work. Try again.' }; busy = false; $('add').disabled = false;
    if (!r.added) return draw(r); draw({ ...r, have: true }); $('say').textContent = r.done ? 'Added. That was the last one!' : 'Added'; if (r.fill && r.next) setTimeout(() => go(r.next), 500);
  };
  $('next').onclick = async e => { if (!e.isTrusted || busy) return; if (!$('next').dataset.skip) return go(next); busy = true; const r = await ask({ do: 'skip' }); busy = false; r?.next ? go(r.next) : draw(r || {}); };

  async function look() { if (here() === seen) return; seen = here(); host.style.display = isTab() ? '' : 'none'; if (isTab()) draw(await ask({ do: 'look' }) || {}); }
  document.documentElement.append(host); look(); setInterval(look, 1000); // the site can change page without loading a new one
})();

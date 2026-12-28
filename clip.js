// Bringing music in from the clipboard. Copy a whole web page and only the chords or tab come through, along with the title, artist, capo, tuning and who wrote it down.
// Paste anywhere: it fills the song it belongs to, or starts a new one. Fill In mode steps through every empty song this way.
const Clip = (() => {
  const music = t => { let n = 0; for (const b of Mu.sheet(t || '').blocks) n += b.type === 'tab' ? b.lines.length : b.type === 'line' && b.chords.length ? 1 : 0; return n; };
  const tune = t => (t || '').replace(/\r\n?/g, '\n').replace(/[\u00a0\u2007\u202f]/g, ' ').replace(/\[\/?(ch|tab)\]/gi, '').replace(/[ \t]+\n/g, '\n').replace(/^(\s*\n)+/, '').replace(/\n{4,}/g, '\n\n\n').trimEnd();
  const KIND = '(Chords|Tabs?|Bass(?: Tabs?)?|Ukulele(?: Chords)?|Drum(?:s| Tabs?)|Guitar Pro|Power Tab|Official|Piano|Video)', TITLE = new RegExp(`^(.{1,140}?) ${KIND}(?: \\(?ver\\.? ?\\d+\\)?)?(?: by (.{1,120}))?$`, 'i');
  const LABEL = /^(Capo|Key|Tuning|Difficulty|Author)(?::\s*(.*)|)$/i, JUNK = /^(official version|speed\b|autoscroll|change auto-scroll|simplify|transpose|use (flats|sharps)|settings|font\b|(open|view) official|backing track|check out the tab|dismiss|download pdf|save$|saved$|edit$|strumming|[\d,.]+[km]? (views?|saves?|favou?rites?)|·|\d+ contributors?|last (edit|update)|add to |by\b|[-+]?\d*$|x$)/i;
  const BAR = /^(play|chords|strumming(?: patterns?)?|simplif(y|ied)|transpose|(guitar |ukulele )?tuner|pdf|print|autoscroll|auto ?scroll|font( size)?|metronome|text|tools|share|favou?rites?|add to favou?rites|playlist|video|tonebridge|views?|there is no strumming.*|[\d,.]+[km]? views,.*|rating:.*|about this (tab|version).*|last (edit|update).*|.*\b\d{2,3} ?bpm\b.*|(?:[1-4e&+a↓↑x.\-]\s*){6,}|1 & 2\b.*)$/i, NAMES = /^play$/i;
  const END = /^(last update:|create correction|print$|report (bad )?tab|suggest (a )?correction|please,? rate|rate (this|the) tab|related tabs|more versions|other versions|you (may|might) also like|similar (tabs|songs)|©|welcome offer|download (the )?(ug )?app|get (the )?app|rating$|\d+ rates?$|(\d+ )?comments?$|x$)/i, plainArtist = a => (a || '').replace(/^Misc (?=Traditional|Christmas|Children)/i, '').trim();

  function page(text) { // an Ultimate Guitar page copied whole: find where the tab starts and ends
    text = text.replace(/^[ \t]*(?:Author|Difficulty|Tuning|Key|Capo):.*$/gm, l => l.replace(/(\S) *(?=(?:Difficulty|Tuning|Key|Capo):)/g, '$1\n')); // these can sit on one line with nothing between them
    const L = text.split('\n'), T = L.map(l => l.trim()); let at = -1, m = null, by = '';
    for (let i = 0; i < T.length; i++) { const x = TITLE.exec(T[i]); if (!x) continue; const nx = T.slice(i + 1, i + 5).filter(Boolean); by = x[3] || (/^by\s+\S/i.test(nx[0] || '') ? nx[0].slice(2).trim() : /^by$/i.test(nx[0] || '') ? nx[1] : ''); if (by) { at = i; m = x; break; } }
    if (at < 0) return null; const r = { title: m[1].replace(/ \(?ver\.? ?\d+\)?$/i, '').trim(), kind: m[2], artist: plainArtist(by) }; let end = T.findIndex((l, i) => i > at + 1 && END.test(l) && i > at + 3); if (end < 0) end = T.length;
    let go = at + 1, seen = 0; for (let i = at + 1; i < end; i++) { const l = T[i]; if (!l) continue; if (/^\[[^\]]{2,40}\]/.test(l) && !Mu.parse(l.slice(1, -1))) break; // past the header: a section, or a stretch of lines that are none of the page's own
      const k = LABEL.exec(l); if (k) { let v = k[2] || ''; if (!v) { while (i + 1 < end && !T[++i]); v = T[i] || ''; } r[k[1].toLowerCase()] ??= v.split('·')[0].trim(); go = i + 1; seen = 0; continue; }
      const bpm = /\b(\d{2,3}) ?bpm\b/i.exec(l); if (bpm && !r.bpm) r.bpm = +bpm[1];
      if (BAR.test(l) || music(l) && NAMES.test(next(T, i))) { go = i + 1; seen = 0; continue; } // the buttons, chord list and strumming pattern shown above the tab on phones and tablets
      if (!T.slice(go, i).some(Boolean)) if (JUNK.test(l) || i <= at + 4 && plainArtist(l) === r.artist) { go = i + 1; seen = 0; continue; }
      if (music(l) && /\s|[|]/.test(l) || !/^\S{1,9}$/.test(l) && ++seen > 1) break; }
    for (let i = at + 1; i < Math.min(end, at + 45); i++) { // a note from the author can end the header early, so look for these two on their own
      const k = /^(Capo|Tuning):\s*(.*)$/i.exec(T[i]); if (!k) continue; const v = k[2] || next(T, i), w = k[1].toLowerCase(); if (w === 'capo' ? /^(no capo|\d{1,2}(st|nd|rd|th)?\b)/i.test(v) : /^[A-G][#b]?( +[A-G][#b]?){3,}/i.test(v)) r[w] ??= v; }
    if (end === T.length) end = tail(T, L, go); r.body = tune(L.slice(go, end).join('\n')); return r;
  }
  const next = (T, i) => { while (++i < T.length && !T[i]); return T[i] || ''; };
  function tail(T, L, go) { // no known footer: stop soon after the last line of music, and before an A to Z index
    let end = T.length; for (let i = go; i < T.length - 2; i++) if (/^#?$|^a$/i.test(T[i]) && T[i] && /^b$/i.test(next(T, i)) && /^c$/i.test(next(T, T.indexOf(next(T, i), i + 1)))) { end = i; break; }
    let last = go; for (let i = go; i < end; i++) if (T[i] && (/^\[[^\]]{2,40}\]/.test(T[i]) || music(L[i]))) last = i; let n = 0, i = last + 1; for (; i < end; i++) { if (!T[i] && !T[i + 1]) break; if (T[i] && ++n > 8) break; } return i;
  }
  function read({ text = '', html = '', tab = '' }) { // tab: the exact part of the page that is the tab, when that is known
    text = (text || '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' '); let doc = null; if (html) try { doc = new DOMParser().parseFromString(html, 'text/html'); doc.querySelectorAll('script,style,svg').forEach(x => x.remove()); } catch {}
    const r = page(text) || {}, isPage = !!r.title; let body = isPage ? r.body : tune(text);
    if (doc) {
      let best = null, bn = 2; for (const p of doc.querySelectorAll('pre,code')) { const c = p.cloneNode(true); c.querySelectorAll('br').forEach(b => b.replaceWith('\n')); const t = tune(c.textContent).replace(/\nX$/, '').trimEnd(), n = music(t); if (n > bn) { best = t; bn = n; } } // the tab itself sits in one block on nearly every tab site
      if (best && (isPage ? bn >= music(body) * .6 : bn >= music(body) * .7 && best.length < body.length * .9)) { body = best; r.cut = true; }
      const link = [...doc.querySelectorAll('a[href]')].map(a => [a.textContent.trim(), a.href]), here = link.find(([t, h]) => t === 'English' && /tabs\.ultimate-guitar\.com\/tab\//.test(h))?.[1]; if (here) { r.url = here; r.id = /(\d+)\/?$/.exec(here)?.[1]; } if (!r.title && r.cut) { const h = doc.querySelector('h1')?.textContent.replace(/\s+/g, ' ').trim(); if (h && h.length < 90) r.title = h.replace(/\s+(chords|tabs?|lyrics)\b.*$/i, ''); }
    }
    if (tab && music(tune(tab))) body = tune(tab); body = body.replace(/\nX$/, ''); const meta = Mu.sheet(body).meta; r.capo = /no capo/i.test(r.capo || '') ? 0 : parseInt(r.capo) || meta.capo || 0; r.tempo = meta.tempo || (r.bpm >= 40 && r.bpm <= 240 ? r.bpm : 0); r.title ||= meta.title || ''; r.artist ||= meta.artist || '';
    if (r.tuning && !/^E\s*A\s*D\s*G\s*B\s*E$/i.test(r.tuning.replace(/\(.*\)|standard/gi, '').trim()) && !/^\s*tuning/im.test(body)) body = `Tuning: ${r.tuning}\n\n${body}`;
    r.by = (r.author || '').replace(/\s*\[.*$/, '').replace(/^unregistered$/i, '').trim(); r.body = body; r.page = isPage; r.n = music(body); return r;
  }
  async function board() { // whatever was copied last, with its layout when the browser allows it
    try { const I = await navigator.clipboard.read(), o = {}, F = []; for (const i of I) for (const t of i.types) { if (t === 'text/plain') o.text = await (await i.getType(t)).text(); else if (t === 'text/html') o.html = await (await i.getType(t)).text(); else if (/^image\//.test(t)) F.push(new File([await i.getType(t)], 'Photo.png', { type: t })); } if (F.length && !o.text) o.files = F; if (o.text || o.files) return o; } catch (e) { if (e?.name === 'NotAllowedError') throw e; }
    return { text: await navigator.clipboard.readText() };
  }

  const N = s => Art.norm(Art.tidyT(s || '')), alike = (a, b) => { a = Art.norm(a || ''); b = Art.norm(b || ''); return !a || !b || a.includes(b) || b.includes(a); }, same = (s, r) => N(s.title) === N(r.title) && alike(s.artist, r.artist);
  function target(r) { // the empty song this belongs to: the very page first, then the one on screen, then one with the same name
    const hit = r.id && Store.songs().find(s => s.id === 'ug' + r.id); if (hit && empty(hit)) return hit; const c = cur && empty(cur) ? Store.get(cur.id) || cur : null; if (c && (c.tmp || !r.page || N(c.title) === N(r.title))) return c; return r.title ? Store.songs().find(s => empty(s) && same(s, r)) || null : null;
  }
  const why = r => { const t = r.body.trim(); return r.page && !r.n ? 'No chords or tab on that page. Official tabs can’t be copied.' : !t ? 'Nothing copied yet' : /^https?:\/\/\S+$/.test(t) ? 'That’s a link. Copy the page or the tab itself.' : ''; };
  function add(r, quiet) { // returns the song it went into
    const bad = why(r); if (bad) { toast(bad); return null; } const t = target(r), x = { body: r.body, ...(r.capo ? { capo: r.capo } : {}), ...(r.by ? { by: r.by } : {}) };
    if (t) { const n = { ...t, ...x, ...(r.tempo && !t.tempo ? { tempo: r.tempo } : {}), ...(!t.src && r.url ? { src: r.url } : {}) }; delete n.tmp; if (cur?.id === n.id) cur = n; Store.save(n, true); filled(n); if (!quiet) { openSong(n.id, cur?.id === n.id ? setNow : null, true); toast(cur && t.id === cur.id && !r.page ? 'Added' : `Added ${n.title}`, 'Undo', () => undo(n.id)); } Art.sweep(); Tempo.sweep(); return n; }
    if (!r.title) return false; const n = { id: uid(), kind: 'chords', sec: r.sec || sec, added: Date.now(), title: r.title, artist: r.artist, fav: false, tempo: r.tempo || 0, capo: 0, ...x, ...(r.url ? { src: r.url } : {}) }, twin = mineNow().find(s => same(s, r)), put = !cur && tabOf[sec] === 'songs' && real(folder) && folder !== TODO ? folder : ''; Store.save(n, true); if (put) Store.addTo(put, [n.id]);
    Art.sweep(); Tempo.sweep(); if (quiet) return n; openSong(n.id, null, true); twin ? toast(`You already have ${n.title}`, 'Make This a Part of It', () => join(twin, Store.get(n.id))) : toast(`Added ${n.title}`, 'Undo', () => { remove([Store.get(n.id)]); $('toast').hidden = true; }); return n;
  }
  function undo(id) { const s = Store.get(id); if (!s) return; const n = { ...s, body: '' }; delete n.by; Store.save(n); Store.addTo(TODO, [id]); if (Fill.on) Fill.step(id); else openSong(id, cur?.id === id ? setNow : null, true); }
  async function take2(o) { // anything pasted or dropped in
    if (o.files?.length) return take([...o.files], cur && empty(cur) ? cur.id : undefined); const r = read(o); if (Fill.on) return Fill.got(r, o.text); const here = cur && empty(cur); if (!here && !r.page && r.n < 2 && r.body.trim()) return toast('No chords or tab in what you copied'); if (add(r) === false) editor(null, r);
  }
  addEventListener('paste', e => {
    const d = e.clipboardData, o = { text: d.getData('text/plain'), html: d.getData('text/html'), files: d.files.length && !d.getData('text/plain') ? [...d.files] : null };
    if (e.target.id === 'e-body') { const r = read(o); if (!r.page && !r.cut) return; e.preventDefault(); e.target.value = r.body; for (const k of ['title', 'artist', 'capo']) if ($('e-' + k) && !$('e-' + k).value && r[k]) $('e-' + k).value = r[k]; e.target.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('dlg').open || $('ask').open || !cur && $('home').hidden || Ink.on) return; e.preventDefault(); take2(o);
  });
  let over = 0; const drag = on => document.body.classList.toggle('drop', on);
  addEventListener('dragover', e => { if (![...e.dataTransfer.types].some(t => t === 'Files' || t === 'text/plain') || dragging) return; e.preventDefault(); drag(true); clearTimeout(over); over = setTimeout(() => drag(false), 200); });
  addEventListener('drop', e => { if (dragging) return; drag(false); const d = e.dataTransfer, f = [...d.files]; if (!f.length && !d.getData('text/plain')) return; e.preventDefault(); $('dlg').open && $('dlg').close(); take2({ files: f, text: d.getData('text/plain'), html: d.getData('text/html') }); });
  window.launchQueue?.setConsumer(async p => { const F = await Promise.all((p.files || []).map(h => h.getFile())); if (F.length) { await Store.ready; take(F); } }); // files opened with the installed app
  // Songs pasted before the app knew this layout still have the page around them: take it off, once
  function mend() { let n = 0; for (const s of [...Store.own.values()]) { if (s.deleted || s.kind !== 'chords' || !s.body || !TITLE.test(s.body.trimStart().split('\n')[0].trim())) continue; const r = read({ text: s.body }); if (!r.page || r.n < 2 || r.body.length < 40 || r.body === s.body) continue; Store.save({ ...s, body: r.body, ...(r.by && !s.by ? { by: r.by } : {}), ...(r.capo && !s.capo ? { capo: r.capo } : {}) }); n++; } if (n) { toast(`Cleaned up ${n} ${n === 1 ? 'song' : 'songs'} you pasted`); dispatchEvent(new Event('library')); } }
  return { mend, read, board, add, why, music, take: take2 };
})();

// Fill In mode: the next empty song opens with its page beside it; copy the page, come back, and it moves on.
const Fill = (() => {
  const F = { on: false, held: false }, skip = new Set(); let win = null, last = '', total = 0, moving = false, busy = false, nope = false;
  const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1, desk = !iOS && !/Android/.test(navigator.userAgent), K = /Mac/.test(navigator.platform) ? '⌘' : 'Ctrl+';
  const link = s => /^https:\/\/([\w-]+\.)?ultimate-guitar\.com\//.test(s.src || '') ? s.src : '', left = () => Store.inFolder(TODO).filter(s => empty(s) && link(s) && s.srcType !== 'Official' && !skip.has(s.id)).sort((a, b) => Store.addedOf(b) - Store.addedOf(a));
  F.ready = () => left().length; F.next = () => F.on && cur && empty(cur) ? link(cur) : '';
  F.hold = fn => { F.held = true; try { fn(); } finally { F.held = false; } }; // the extension turns the page itself
  function show(s) { // reuse one window for every page, on the right half of the screen
    if (!desk || F.held) return; const u = link(s); if (!u) return; try { if (win && !win.closed) { win.location.href = u; win.focus(); return; } } catch {} const w = Math.round(screen.availWidth / 2); win = window.open(u, 'musicstand-page', `popup,width=${w},height=${screen.availHeight},left=${(screen.availLeft || 0) + screen.availWidth - w},top=${screen.availTop || 0}`); if (!win) toast('Your browser blocked the page. Allow pop-ups for Music stand, then press Open Page.');
  }
  F.start = () => { skip.clear(); total = left().length; if (!total) return toast('Nothing left to fill in'); F.on = true; last = ''; nope = false; F.step(); };
  F.step = id => { const s = id ? Store.get(id) : left()[0]; if (!s) return F.stop(true); moving = true; openSong(s.id, null, true); moving = false; show(s); };
  F.stop = done => { F.on = false; try { win?.close(); } catch {} win = null; if (done) { go('songs', Store.folders().includes(TODO) ? TODO : null); toast(skip.size ? `Done, except ${skip.size} you skipped` : 'All filled in'); } else go('songs', Store.folders().includes(TODO) ? TODO : null); };
  F.got = (r, raw, auto) => { // auto: read on coming back, so stay quiet unless it is clearly a tab
    if (raw && raw === last && auto) return; if (auto && (!r.n || r.n < 2 && !r.page)) { if (r.page) { last = raw; toast(Clip.why(r) || 'No chords or tab on that page', 'Skip', skipIt); } return; } if (!r.n && !Clip.why(r)) return toast('No chords or tab in what you copied');
    last = raw; const id = cur?.id, n = Clip.add(r, true); if (n === false || !n) return; toast(n.id === id ? `Added ${n.title}` : `That was ${n.title}. Added it there.`, 'Undo', () => { const b = { ...Store.get(n.id), body: '' }; delete b.by; Store.save(b); Store.addTo(TODO, [n.id]); last = ''; F.step(n.id); }); keepToast(() => F.step(n.id === id ? undefined : id));
  };
  const keepToast = fn => { const el = $('toast'), b = el.innerHTML, act = el.querySelector('button')?.onclick; fn(); el.innerHTML = b; const q = el.querySelector('button'); if (q) q.onclick = act; el.hidden = false; }; // moving to the next song hides messages; this one should stay
  const skipIt = F.skip = () => { if (cur) skip.add(cur.id); F.step(); };
  async function back() { if (!F.on || Adder.on() || busy || nope || !desk || !cur || !empty(cur) || $('dlg').open) return; busy = true; try { const o = await Clip.board(); if (F.on && o.text) F.got(Clip.read(o), o.text, true); } catch (e) { if (e?.name === 'NotAllowedError' && document.hasFocus()) { nope = true; const h = $('fk'); if (h) h.innerHTML = keys(); } } busy = false; }
  addEventListener('focus', () => setTimeout(back, 120));
  const kb = t => `<kbd>${K}${t}</kbd>`, keys = () => Adder.on() ? '<li>On the Ultimate Guitar page, press <b>Add to Music Stand</b></li><li>The next page opens by itself</li>' : desk ? `<li>On the Ultimate Guitar page, press ${kb('A')} then ${kb('C')}</li><li>${nope || !navigator.clipboard?.read ? `Click back here and press ${kb('V')}` : 'Click back here. It comes in by itself.'}</li>` : `<li>Tap Open Page, then select all and copy</li><li>Come back and tap Paste${iOS ? `, or press <kbd>⌘V</kbd> on a keyboard` : ''}</li>`;
  F.view = () => { const s = cur, n = left().length, did = Math.max(0, total - n - skip.size); leave = () => { if (!moving) { F.on = false; try { win?.close(); } catch {} win = null; } }; hue(Art.print(s).hue); $('tools').hidden = true;
    $('play').innerHTML = head(s, `<span>${esc(s.srcType || 'Chords')}</span>`) + `<div class="sheet u"><div class="fprog"><i style="width:${total ? Math.round(did / total * 100) : 0}%"></i></div><p style="margin:10px 0 0;font-weight:600">${did} done, ${n} to go</p><ol class="fstep" id="fk">${keys()}</ol><div class="fillin"><${desk ? 'button' : `a href="${esc(link(s))}" target="_blank" rel="noopener"`} class="cta" id="fo">Open Page</${desk ? 'button' : 'a'}><button class="${desk ? 'sec' : 'cta'}" id="fp">Paste</button><button class="sec" id="fs">Skip</button><button class="sec" id="fx">Stop</button></div></div>`;
    if (desk) $('fo').onclick = () => { show(s); }; $('fp').onclick = async () => { try { const o = await Clip.board(); F.got(Clip.read(o), o.text); } catch { editor(cur); } }; $('fs').onclick = skipIt; $('fx').onclick = () => F.stop(); };
  return F;
})();

// The Chrome extension (extension/) puts an Add to Music Stand button on Ultimate Guitar pages. This is the app's side of it: one message in, one answer out.
const Adder = (() => {
  const clean = u => (u || '').replace(/[?#].*$/, '').replace(/\/$/, ''), had = url => { const u = clean(url), id = 'ug' + /(\d+)$/.exec(u)?.[1]; return Store.songs().find(s => !empty(s) && (s.id === id || clean(s.src) === u)); };
  const state = url => ({ have: !!had(url), fill: Fill.on, left: Fill.on ? Fill.ready() : 0, next: Fill.next() });
  async function answer(m) {
    await Store.ready; if (m.do === 'skip') { Fill.hold(Fill.skip); return state(m.url); } if (m.do !== 'add' || had(m.url)) return state(m.url);
    const r = Clip.read({ text: m.text, html: m.html, tab: m.tab }), bad = Clip.why(r) || (!r.n || !r.title ? 'No chords or tab on this page' : ''); if (bad) return { ...state(m.url), bad }; r.sec = 'g';
    if (Fill.on) { Fill.hold(() => Fill.got(r, m.text)); return { ...state(m.url), added: !!had(m.url), done: !Fill.on }; }
    const n = Clip.add(r, true); if (n && cur?.id === n.id && !$('dlg').open) openSong(n.id, setNow, true); dispatchEvent(new Event('library')); if (n) toast(`Added ${n.title}`); return { ...state(m.url), added: !!n };
  }
  addEventListener('message', async e => { if (e.source !== window || e.origin !== location.origin || e.data?.adder !== 'ask') return; let r; try { r = await answer(e.data.m); } catch (x) { console.error(x); r = { error: 'That didn’t work. Try again.' }; } postMessage({ adder: 'tell', n: e.data.n, r }, location.origin); });
  return { on: () => !!document.documentElement.dataset.adder };
})();

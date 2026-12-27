// Swipe in from the left edge to go back, from anything that has a Back button. The page follows your finger; let go early and it stays.
{
  const EDGE = 34, still = matchMedia('(prefers-reduced-motion:reduce)'); let g = null;
  const page = () => [$('play'), $('sv'), $('home')].filter(p => !p.hidden && !p.classList.contains('off')), back = () => $('bk') || $('fb');
  const put = (x, t = '') => g.els.forEach(e => { e.style.transition = t; e.style.transform = x ? `translateX(${x}px)` : ''; });
  const clear = els => els.forEach(e => { e.style.transition = e.style.transform = ''; e.classList.remove('sheetup'); $('home').classList.remove('peek'); });
  const move = e => {
    const t = [...e.touches].find(t => t.identifier === g?.id); if (!t || e.touches.length > 1) return end(null); const dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.on) { if (Math.abs(dy) > 9 && Math.abs(dy) > dx || dx < -6) return end(null); if (dx < 9) return; g.on = true; unpop(); if ($('home').hidden) $('home').classList.add('peek'); g.els.forEach(e => e.classList.add('sheetup')); }
    if (e.cancelable) e.preventDefault(); const now = e.timeStamp; g.p.push([now, t.clientX]); while (g.p.length > 2 && now - g.p[0][0] > 150) g.p.shift(); g.d = Math.max(0, dx); put(g.d);
  };
  const end = e => {
    if (!g || e && [...e.touches].some(t => t.identifier === g.id)) return; removeEventListener('touchmove', move); removeEventListener('touchend', end); removeEventListener('touchcancel', end); const s = g, W = innerWidth;
    if (!s.on) { g = null; return; } const go = e?.type === 'touchend' && (s.d > Math.min(W * .33, 230) || s.d > 40 && (s.p.at(-1)[1] - s.p[0][1]) / Math.max(16, e.timeStamp - s.p[0][0]) > .22), ms = still.matches ? 0 : 200, els = s.els; put(go ? W : 0, `transform ${ms}ms cubic-bezier(.2,.8,.3,1)`); g = null;
    setTimeout(() => { if (go) back()?.click(); clear(els); }, ms);
  };
  addEventListener('touchstart', e => {
    const t = e.changedTouches[0]; if (g || e.touches.length > 1 || t.clientX > EDGE || t.touchType === 'stylus' || Ink.on || document.querySelector('dialog[open]') || !back() || e.target.closest?.('#tl,#tr,#tools,#dock,#pop,input,textarea')) return;
    g = { id: t.identifier, x: t.clientX, y: t.clientY, p: [[e.timeStamp, t.clientX]], d: 0, els: page() }; if (!g.els.length) { g = null; return; }
    addEventListener('touchmove', move, { passive: false }); addEventListener('touchend', end); addEventListener('touchcancel', end);
  }, { passive: true });
}

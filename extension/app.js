// Runs inside Music Stand: hands messages to the app (Adder, in clip.js) and returns its answers.
document.documentElement.dataset.adder = '1';
const waiting = new Map(); let n = 0;
addEventListener('message', e => { if (e.source !== window || e.data?.adder !== 'tell') return; waiting.get(e.data.n)?.(e.data.r); waiting.delete(e.data.n); });
chrome.runtime.onMessage.addListener((m, _, reply) => {
  const k = ++n; waiting.set(k, reply); postMessage({ adder: 'ask', n: k, m }, location.origin);
  setTimeout(() => { if (waiting.delete(k)) reply({ error: 'Update Music Stand in its settings, then try again.' }); }, 6000);
  return true;
});

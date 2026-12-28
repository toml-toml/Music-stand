// Match Volumes: the amp steps through its presets while you strum, each one is measured over the amp's own USB sound, and their Volume knobs are evened out.
// Nothing is saved until the list of changes has been seen and agreed to.
const Match = (() => {
  const wait = ms => new Promise(k => setTimeout(k, ms)), NEED = 3, FLOOR = .0006, FAR = 15;
  const vol = i => { try { return JSON.parse(Amp.st.slots[i]).audioGraph.nodes.find(n => n.nodeId === 'amp').dspUnitParameters.volume; } catch { return null; } };
  const presets = () => [...Array(60)].map((_, i) => i + 1).filter(i => typeof vol(i) === 'number' && Amp.nameOf(i) !== 'EMPTY');
  // How loud a stretch sounds, in decibels. The two filters follow how ears weigh lows and highs (ITU BS.1770). Gaps between strums don't count.
  function loud(chunks) {
    const F = [[1.53512486, -2.69169619, 1.19839281, -1.69065929, .73248077], [1, -2, 1, -1.99004745, .99007225]], z = [[0, 0], [0, 0]], P = [];
    for (const c of chunks) { let e = 0; for (let i = 0; i < c.length; i++) { let x = c[i] / 32768; for (let k = 0; k < 2; k++) { const [a, b, d, p, q] = F[k], y = a * x + z[k][0]; z[k][0] = b * x - p * y + z[k][1]; z[k][1] = d * x - q * y; x = y; } e += x * x; } P.push(e / c.length); }
    const mean = L => L.reduce((a, b) => a + b, 0) / (L.length || 1), top = mean(P), G = P.filter(p => p > top / 10); return 10 * Math.log10(mean(G) + 1e-12);
  }
  const rms = c => { let e = 0; for (const v of c) e += v * v; return Math.sqrt(e / c.length) / 32768; };
  // The level they all meet at: the middle one, or a bit lower when a preset has no more volume to give
  function plan(R) {
    const s = R.map(r => r.db).sort((a, b) => a - b), mid = s[s.length >> 1], goal = Math.max(mid - 6, Math.min(mid, ...R.filter(r => mid - r.db < FAR).map(r => r.db - r.vol)));
    return R.map(r => { const to = Math.round(Math.max(-60, Math.min(0, r.vol + goal - r.db)) * 10) / 10, d = to - r.vol; return { ...r, to, d, short: goal - r.db - d > 1, far: Math.abs(goal - r.db) > FAR }; });
  }
  function open() {
    const D = $('dlg'), L = presets(), home = Amp.st.slot; let line = null, live = true, skip = false; const end = () => { if (!live) return; live = false; line?.end(); line = null; if (Amp.on && Amp.st.slot !== home) Amp.load(home); }, say = h => { D.innerHTML = `<div class="row"><h2 class="grow">Match Volumes</h2><button class="ib" id="ex" aria-label="Close">${ic('x')}</button></div>${h}`; $('ex').onclick = shut; }, shut = () => { D.close(); end(); };
    D.oninput = null; D.onclose = () => { if (!D.open) end(); };
    say(`<p class="mute" style="margin:8px 0 14px">Strum one chord over and over, about as hard each time. The amp switches presets by itself, about 4 seconds each. You’ll see the changes before anything is saved.</p><label>Presets<select id="mv1"><option value="60">All ${L.length}</option><option value="30">1 to 30</option><option value="0">Only the one that’s on now, and the next 4</option></select></label>${Amp.st.dirty ? '<p class="mute sm" style="margin-top:10px">Save or undo your changes to this preset first.</p>' : ''}<div class="row" style="justify-content:flex-end;margin-top:18px"><button class="cta" id="mv2" ${Amp.st.dirty || L.length < 2 ? 'disabled' : ''}>Start</button></div>`);
    $('mv2').onclick = () => { const v = +$('mv1').value, at = L.indexOf(home); run(v ? L.filter(i => i <= v) : L.slice(Math.max(0, at), Math.max(0, at) + 5)); }; if (!D.open) D.showModal();

    async function run(L) {
      say('<p class="mute" style="margin:8px 0">Getting the amp’s sound</p>'); const R = [];
      try {
        let I = await Rec.inputs(), a = I.L.find(d => /^Guitar Amp/.test(d.name)); line = await Rec.line({ id: a?.id || I.usual, raw: true }); if (!live) return line.end();
        if (!a && !Amp.sim) { I = await Rec.inputs(); a = I.L.find(d => /^Guitar Amp/.test(d.name)); line.end(); line = null; if (!a) return say('<p style="margin:10px 0">The amp’s sound isn’t reaching this computer. In Windows, open Sound settings and turn on the Mustang’s input, then try again.</p>'); line = await Rec.line({ id: a.id, raw: true }); if (!live) return line.end(); }
        say('<div class="mvb"><span class="mute" id="mvn"></span><h2 id="mvt"></h2><p id="mvs" role="status"></p><div class="mvp"><i id="mvi"></i></div><button class="txt" id="mvk" style="margin-top:14px">Skip This One</button></div>'); $('mvk').onclick = () => { skip = true; };
        for (let k = 0; k < L.length; k++) {
          const i = L[k]; skip = false; if (!live || !$('mvs')) return end(); $('mvn').textContent = `${k + 1} of ${L.length}`; $('mvt').textContent = Amp.nameOf(i); $('mvs').textContent = 'Keep strumming'; if (Amp.st.slot !== i) await Amp.load(i); if (Amp.st.slot !== i) throw new Error('The amp didn’t switch presets. Try again.'); await wait(700); // the last preset's echo dies away
          line.tape.length = 0; let from = -1, idle = 0; const per = () => (line.tape[0]?.length || 1024) / line.rate;
          for (;;) {
            await wait(80); if (!live || !$('mvs')) return end(); if (skip) break; if (!Amp.on) throw new Error('The amp was disconnected.'); const T = line.tape; if (from < 0) { from = T.findIndex(c => rms(c) > FLOOR); if (from < 0) { idle += 80; if (idle > 1500) $('mvs').textContent = 'Strum to go on'; continue; } $('mvs').textContent = 'Listening'; }
            const got = (T.length - from) * per(); $('mvi').style.width = Math.min(100, (k + Math.min(1, got / NEED)) / L.length * 100) + '%'; if (got < NEED) continue;
            const c = T.slice(from), on = c.filter(x => rms(x) > FLOOR).length / c.length; if (on < .4) { T.length = 0; from = -1; idle = 0; $('mvs').textContent = 'Strum to go on'; continue; } // one knock isn't a strum
            R.push({ i, name: Amp.nameOf(i), vol: vol(i), db: loud(c) }); break;
          }
        }
        line.end(); line = null; if (R.length < 2) return say('<p style="margin:10px 0">It needs to hear at least two presets.</p>'); review(plan(R));
      } catch (e) { line?.end(); line = null; if (live) say(`<p style="margin:10px 0">${esc(/amp/i.test(e.message) ? e.message : Rec.why(e))}</p>`); }
    }
    function review(R) {
      const C = R.filter(r => Math.abs(r.d) >= .5), db = d => `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1)} dB`, span = Math.max(...R.map(r => r.db)) - Math.min(...R.map(r => r.db)); if (!C.length) return say(`<p style="margin:10px 0">All ${R.length} presets are already within ${span.toFixed(1)} dB of each other. Nothing to change.</p>`);
      say(`<p class="mute" style="margin:8px 0 10px">The loudest and quietest are ${span.toFixed(1)} dB apart. Only the Volume of the ticked presets changes.</p><div class="mvl">${C.map(r => `<label class="ckr"><input type="checkbox" data-i="${r.i}" ${r.far ? '' : 'checked'}><span class="grow">${esc(r.name)}${r.far ? '<br><span class="mute sm">Big change. It may not have heard you</span>' : r.short ? '<br><span class="mute sm">Already at full volume, stays a bit quiet</span>' : ''}</span><b>${db(r.d)}</b></label>`).join('')}</div><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="cta" id="mv3">Save to the Amp</button></div>`);
      $('mv3').onclick = async () => { const on = new Set([...D.querySelectorAll('.mvl input:checked')].map(x => +x.dataset.i)), W = C.filter(r => on.has(r.i)); if (!W.length) return toast('Tick at least one'); const old = W.map(r => [r.i, Amp.st.slots[r.i]]); await put(W.map(r => { const p = JSON.parse(Amp.st.slots[r.i]); p.audioGraph.nodes.find(n => n.nodeId === 'amp').dspUnitParameters.volume = r.to; return [r.i, JSON.stringify(p)]; }), 'Matched', old); };
    }
    async function put(W, done, old) { // writing goes on even if this is closed, so the set is never left half done
      say('<p class="mute" id="mvw" role="status" style="margin:10px 0"></p>'); const bad = []; let n = 0; for (const [i, data] of W) { if ($('mvw')) $('mvw').textContent = `Saving ${++n} of ${W.length}`; try { await Amp.put(i, data); } catch { bad.push(Amp.nameOf(i) || i); } }
      const t = `${done} ${W.length - bad.length} preset${W.length - bad.length === 1 ? '' : 's'}`; await Amp.load(home); if (!live) return toast(t); say(`<p style="margin:10px 0">${t}.${bad.length ? ` These didn’t save: ${esc(bad.join(', '))}.` : ''}</p>${old ? '<div class="row" style="justify-content:flex-end"><button class="sec" id="mv4">Undo</button><button class="cta" id="mv5">Done</button></div>' : ''}`); if (old) { $('mv4').onclick = () => put(old, 'Put back'); $('mv5').onclick = shut; }
    }
  }
  return { open, plan, loud };
})();

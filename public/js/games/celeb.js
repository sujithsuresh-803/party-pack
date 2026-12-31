/* Game 11 - Guess the Celeb: the team asks yes/no questions, a helper who can see the screen answers. Fewer questions = more points. */
(function () {
  'use strict';
  const PP = window.PP, $ = PP.$, esc = PP.esc, S = PP.S;
  PP.registerGame({ id: 'celeb', icon: '🌟', title: 'Guess the Celeb', desc: 'Ask yes/no questions (max 20) to work out who it is. Fewer questions, more points.', turns: true, start });
  const CATS = [['all', 'All'], ['Bollywood', 'Bollywood'], ['South', 'South'], ['Sports', 'Sports'], ['Music', 'Music'], ['World', 'World']];
  const MAXQ = 20, MS = 180000;
  const pts = q => (q <= 5 ? 15 : q <= 10 ? 10 : 5);

  function start() {
    const all = window.CELEBS;
    let cat = PP.opt('celebCat', 'all'), card = null, q = 0, hidden = false, over = false, running = false;

    function draw() {
      PP.stopTimers(); q = 0; hidden = false; over = false; running = false;
      const off = new Set(S.off['celeb'] || []), dk = S.decks['celeb'] = S.decks['celeb'] || { used: [] };
      const ok = (s, i) => (cat === 'all' || s.c === cat) && !off.has(i);
      let avail = all.map((s, i) => i).filter(i => ok(all[i], i) && !dk.used.includes(i));
      if (!avail.length) { dk.used = dk.used.filter(i => !ok(all[i], i)); avail = all.map((s, i) => i).filter(i => ok(all[i], i)); }
      card = null;
      if (avail.length) { const i = PP.pick(avail); dk.used.push(i); card = all[i]; PP.save(); }
      render();
    }
    function counter() { return `Question <b>${q}</b> / ${MAXQ}${q ? ` · worth <b style="color:var(--gold)">+${q > MAXQ ? 0 : pts(q)}</b>` : ''}`; }
    function foot() {
      PP.foot(`${PP.manageBtn('celeb', all)}${PP.chips('cat', CATS, cat)}<button id="hide">👁 Hide <kbd>H</kbd></button><button id="qp" class="go">❓ Question asked +1 <kbd>Q</kbd></button><button id="qm">↩ −1</button><button id="tm">${running ? '⏸ Pause' : '▶ 3:00'} <kbd>Space</kbd></button>` +
        `<button class="go" id="aOK">✓ ${esc(PP.tname(S.turn))} +${pts(Math.max(q, 1))} <kbd>Enter</kbd></button>` +
        PP.teams().filter(t => t.i !== S.turn).map(t => `<button class="tbtn" data-ti="${t.i}" style="--c:${t.color}">${esc(t.name)} steals +5 <kbd>${t.i + 1}</kbd></button>`).join('') +
        `<button id="skip">⏭ Skip <kbd>S</kbd></button><button class="pri" id="nx">Next team ▶ <kbd>N</kbd></button>`);
      PP.bindManage('celeb', all, s => `${s.n} — ${s.k}`, s => s.c, draw);
      PP.bind('hide', () => { hidden = !hidden; $('#nm').textContent = hidden ? '🙈 hidden' : card.n; });
      PP.bind('qp', () => ask(1)); PP.bind('qm', () => ask(-1)); PP.bind('tm', toggle);
      PP.bind('aOK', win); PP.bind('skip', () => { const t = S.turn; draw(); PP.setTurn(t); }); PP.bind('nx', advance);
      PP.onTeamBtns(i => { PP.addPts(i, 5); PP.beep(900, 0.1); end(`${PP.tname(i)} stole it! +5`, true); });
      PP.onChips('cat', v => { cat = v; PP.setOpt('celebCat', v); draw(); });
    }
    function render() {
      if (!card) { PP.main('<div class="stage"><div class="title">No celebs left in this category.</div></div>'); return PP.foot(PP.chips('cat', CATS, cat)), PP.onChips('cat', v => { cat = v; PP.setOpt('celebCat', v); draw(); }); }
      PP.main(`${PP.turnChip()}${PP.clockHTML('3:00')}<div class="stage">
        <div class="chip">🙈 ${PP.tag(S.turn)} — turn your backs! Only the helper looks, and answers Yes or No.</div>
        <div class="word" id="nm" style="font-size:${PP.fit(card.n, 11, 5)}px">${hidden ? '🙈 hidden' : esc(card.n)}</div>
        <div class="sub">${esc(card.c)}${card.l ? ' · ' + esc(card.l) : ''} · ${esc(card.k)}</div>
        <div class="card2" style="min-width:0"><div id="qc" style="font-size:calc(var(--u)*3);font-weight:800">${counter()}</div></div>
        <div class="hint">The team asks yes/no questions ("Are you an actor?"). The helper may only say Yes or No. A guess counts as a question.</div>
        <div class="msg" id="msg"></div></div>`);
      foot();
    }
    function ask(d) {
      if (over) return;
      q = Math.max(0, q + d); $('#qc').innerHTML = counter();
      const w = document.querySelector('#aOK'); if (w) w.innerHTML = `✓ ${esc(PP.tname(S.turn))} +${pts(Math.max(q, 1))} <kbd>Enter</kbd>`;
      if (d > 0) PP.beep(520, 0.05);
      if (q >= MAXQ) { const g = $('#msg'); g.className = 'msg bad'; g.textContent = `That was question ${MAXQ}. One last guess, then it is over.`; }
      if (q > MAXQ) end('Out of questions. Other teams can steal for +5.', false);
    }
    function toggle() {
      if (over) return;
      if (!PP.timers.length) { PP.timer(MS, { onTick: l => PP.clockTick(l, MS), beepFrom: 5, onEnd: () => end('⏰ Time is up! Other teams can steal for +5.', false) }); running = true; }
      else { PP.timers[0].toggle(); running = !PP.timers[0].paused; }
      const b = $('#tm'); if (b) b.innerHTML = `${running ? '⏸ Pause' : '▶ Resume'} <kbd>Space</kbd>`;
    }
    function end(text, good) { PP.stopTimers(); running = false; over = true; const g = $('#msg'); g.className = 'msg ' + (good ? 'ok' : 'bad'); g.textContent = (good ? '🎉 ' : '') + text; hidden = false; $('#nm').textContent = card.n; }
    function win() { if (over) return; const p = pts(Math.max(q, 1)); PP.addPts(S.turn, p); PP.beep(1040, 0.25); end(`${PP.tname(S.turn)} got ${card.n} in ${q || 1} question${q > 1 ? 's' : ''}! +${p}`, true); }
    function advance() { PP.nextTurn(); draw(); }
    PP.onKeys(e => {
      const k = e.key.toLowerCase();
      if (e.code === 'Space') return toggle();
      if (k === 'q') return ask(1); if (k === 'enter') return win(); if (k === 'n') return advance();
      if (k === 's') { const t = S.turn; draw(); return PP.setTurn(t); }
      if (k === 'h') return $('#hide') && $('#hide').click();
      const t = PP.digitTeam(e); if (t >= 0 && t !== S.turn) { PP.addPts(t, 5); PP.beep(900, 0.1); end(`${PP.tname(t)} stole it! +5`, true); }
    });
    draw();
  }
})();

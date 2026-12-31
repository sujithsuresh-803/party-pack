/* Game 1 - Word Ladder: change ONE letter at a time to turn the start word into the target word. */
(function () {
  'use strict';
  const PP = window.PP, $ = PP.$, esc = PP.esc, S = PP.S;
  PP.registerGame({ id: 'ladder', icon: '🪜', title: 'Word Ladder', desc: 'fish → fist → fast → past. Change one letter at a time.', turns: true, start });

  const LV = [['any', 'Any'], ['3', '3 steps'], ['4', '4 steps'], ['5', '5+ steps']];
  const pool = lv => window.LADDERS.filter(l => lv === 'any' || (lv === '5' ? l.steps >= 5 : l.steps === +lv));

  function start() {
    let lv = String(PP.opt('ladderLv', 'any')), L, chain, solved, gave, timer, warn = '';
    const diffCount = (a, b) => [...a].reduce((n, c, i) => n + (c !== b[i] ? 1 : 0), 0);

    function pick() {
      const d = PP.draw('ladder-' + lv, pool(lv)); L = d.item; chain = [L.start]; solved = false; gave = false; render();
    }
    function tile(w, cls, prev) {
      return `<div class="wtile ${cls}">${[...w].map((c, i) => `<i class="${prev && prev[i] !== c ? 'chg' : ''}">${esc(c)}</i>`).join('')}</div>`;
    }
    function render() {
      PP.stopTimers();
      const parts = chain.map((w, i) => tile(w, i === 0 ? 'start' : (solved && i === chain.length - 1 ? 'target' : ''), i ? chain[i - 1] : null));
      const tail = solved ? '' : `<span class="arrow">→</span>${tile(L.target, 'target')}`;
      const best = L.steps;
      PP.main(`${PP.turnChip()}
        <div class="stage">
          <div class="title">Turn <b style="color:var(--gold)">${esc(L.start.toUpperCase())}</b> into <b style="color:var(--gold)">${esc(L.target.toUpperCase())}</b></div>
          <div class="chain">${parts.join('<span class="arrow">→</span>')}${tail}</div>
          <div class="msg" id="msg">${solved ? '' : `Change <b>one letter</b> at a time · it can be done in <b>${best}</b> steps`}</div>
          ${gave ? `<div class="sub">One way: ${L.path.map(w => esc(w.toUpperCase())).join(' → ')}</div>` : ''}
          ${PP.chips('lv', LV, lv)}
        </div>`);
      if (warn && !solved) { $('#msg').className = 'msg bad'; $('#msg').innerHTML = `⚠ Is “${esc(warn.toUpperCase())}” a real word? Not in my list — tap Undo if it isn't.`; }
      warn = '';
      if (solved) {
        const pts = 10 + (chain.length - 1 <= best ? 5 : 0);
        $('#msg').className = 'msg ok'; $('#msg').innerHTML = `🎉 Solved in ${chain.length - 1} steps! +${pts} for ${PP.tag(S.turn)}${chain.length - 1 <= best ? ' (best possible!)' : ''}`;
      }
      PP.foot(solved || gave
        ? `<button class="pri" id="next">Next team ▶ <kbd>N</kbd></button>`
        : `<input id="w" size="12" maxlength="${L.start.length}" placeholder="next word" autocomplete="off"><button class="go" id="add">Add ⏎</button><button id="undo">↶ Undo</button><button id="timer">⏱ 2:00</button><button id="reveal">Give up</button><button id="skip">⏭ Other word</button>`);
      PP.bind('next', () => { PP.nextTurn(); pick(); });
      PP.bind('skip', pick); PP.bind('reveal', () => { gave = true; render(); });
      PP.bind('undo', () => { if (chain.length > 1) { chain.pop(); render(); } });
      PP.bind('add', add);
      PP.bind('timer', () => { $('#timer') && $('#timer').remove(); const m = $('#main'); m.insertAdjacentHTML('afterbegin', PP.clockHTML()); PP.stopTimers(); PP.timer(120000, { onTick: (l, f) => PP.clockTick(l, 120000), onEnd: () => { const g = $('#msg'); if (g) { g.className = 'msg bad'; g.textContent = '⏰ Time is up!'; } } }); });
      const inp = $('#w'); if (inp) { inp.focus(); inp.onkeydown = e => { if (e.key === 'Enter') add(); }; }
      PP.onChips('lv', v => { lv = v; PP.setOpt('ladderLv', v); pick(); });
    }
    function add() {
      const inp = $('#w'), msg = $('#msg'); if (!inp) return;
      const w = inp.value.trim().toLowerCase(), prev = chain[chain.length - 1];
      const bad = t => { msg.className = 'msg bad'; msg.textContent = t; PP.pulse(inp); inp.select(); PP.beep(220, 0.15); };
      if (!/^[a-z]+$/.test(w)) return bad('Letters only, please');
      if (w.length !== L.start.length) return bad(`The word needs ${L.start.length} letters`);
      if (chain.includes(w)) return bad('Already used that word');
      if (diffCount(w, prev) !== 1) return bad(`Change exactly ONE letter of "${prev.toUpperCase()}"`);
      chain.push(w);
      if (window.WORDS && !window.WORDS.has(w) && w !== L.target) warn = w;
      if (w === L.target) { solved = true; PP.addPts(S.turn, 10 + (chain.length - 1 <= L.steps ? 5 : 0)); PP.beep(1040, 0.3); }
      render();
    }
    PP.onKeys(e => { if ((solved || gave) && (e.key === 'n' || e.key === 'N' || e.key === 'Enter')) { PP.nextTurn(); pick(); } });
    pick();
  }
})();

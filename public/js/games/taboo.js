/* Game 9 - Taboo: describe the word without saying any of the 5 taboo words. 60s per team, rotating. */
(function () {
  'use strict';
  const PP = window.PP, $ = PP.$, esc = PP.esc, S = PP.S;
  PP.registerGame({ id: 'taboo', icon: '🚫', title: 'Taboo', desc: 'Make your team guess the word without saying the five taboo words.', turns: true, start });
  const MS = 60000;

  function start() {
    let card, running = false, scored = 0, correct = 0, taboos = 0, lastEnded = false;

    function ready() {
      PP.stopTimers(); running = false; scored = 0; correct = 0; taboos = 0;
      PP.main(`${PP.turnChip()}<div class="stage"><div class="big">🚫 Taboo</div>
        <div class="title"><b>${PP.tag(S.turn)}</b>: one person describes, the team guesses.<br>The guessing team turns away from the screen — other teams, watch for taboo words!</div>
        <div class="hint">Enter ✓ right (+1) · T taboo said (−1) · S skip · Space start/pause</div>
      </div>`);
      PP.foot(`${PP.manageBtn('taboo', window.TABOO)}<button class="go" id="go">▶ Start 60 s <kbd>Space</kbd></button>`);
      PP.bindManage('taboo', window.TABOO, c => c[0], null, ready);
      PP.bind('go', begin);
      PP.onKeys(e => { if (e.code === 'Space') begin(); });
    }
    function begin() {
      PP.stopTimers(); running = true; draw();
      PP.timer(MS, { onTick: l => PP.clockTick(l, MS), beepFrom: 5, onEnd: finish });
    }
    function draw() { const d = PP.draw('taboo', window.TABOO); card = d ? d.item : ['No cards left', '', '', '', '', '']; render(); }
    function render() {
      PP.main(`${PP.turnChip()}${PP.clockHTML('1:00')}<div class="stage"><div class="chip">✓ ${correct} &nbsp;·&nbsp; 🚫 ${taboos}</div>
        <div class="card2"><div class="w" style="font-size:${PP.fit(card[0], 7, 4)}px">${esc(card[0])}</div><ul>${card.slice(1).map(t => `<li>${esc(t)}</li>`).join('')}</ul></div></div>`);
      PP.foot(`<button class="go" id="ok">✓ Correct +1 <kbd>Enter</kbd></button><button class="bad" id="tb">🚫 Taboo −1 <kbd>T</kbd></button><button id="sk">⏭ Skip <kbd>S</kbd></button><button id="pz">⏸ Pause <kbd>Space</kbd></button><button id="end">End round</button>`);
      PP.bind('ok', ok); PP.bind('tb', tb); PP.bind('sk', draw); PP.bind('pz', pause); PP.bind('end', finish);
      PP.onKeys(e => {
        const k = e.key.toLowerCase();
        if (k === 'enter') ok(); else if (k === 't') tb(); else if (k === 's') draw(); else if (e.code === 'Space') pause();
      });
    }
    function ok() { if (!running) return; correct++; PP.addPts(S.turn, 1); PP.beep(1040, 0.1); draw(); }
    function tb() { if (!running) return; taboos++; PP.addPts(S.turn, -1); PP.beep(180, 0.3); draw(); }
    function pause() { if (!PP.timers.length) return; PP.timers[0].toggle(); running = !PP.timers[0].paused; const b = $('#pz'); if (b) b.innerHTML = (running ? '⏸ Pause' : '▶ Resume') + ' <kbd>Space</kbd>'; }
    function finish() {
      PP.stopTimers(); running = false;
      PP.main(`${PP.turnChip()}<div class="stage"><div class="big">⏰ Time!</div><div class="title">${PP.tag(S.turn)}: ${correct} correct, ${taboos} taboo → <b style="color:var(--gold)">${correct - taboos >= 0 ? '+' : ''}${correct - taboos}</b></div></div>`);
      PP.foot(`<button class="pri" id="nx">Next team ▶ <kbd>N</kbd></button>`);
      PP.bind('nx', adv); PP.onKeys(e => { if (e.key.toLowerCase() === 'n' || e.code === 'Space') adv(); });
    }
    function adv() { PP.nextTurn(); lastEnded = false; ready(); }
    ready();
  }
})();

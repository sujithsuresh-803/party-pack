/* Game 6 - The 5 Second Rule: name 3 things in the category before the timer hits zero. */
(function () {
  'use strict';
  const PP = window.PP, $ = PP.$, esc = PP.esc, S = PP.S;
  PP.registerGame({ id: 'fivesec', icon: '⏱️', title: '5-Second Rule', desc: 'Name 3 things in the category in 5 seconds. No time to think!', turns: true, start });
  const MS = 5000;

  function start() {
    let cat, state = 'ready', pts = PP.opt('fivePts', 5);   // ready | running | pass | fail
    function next() { const d = PP.draw('fivesec', window.FIVESEC); cat = d ? d.item : 'All categories switched off'; state = 'ready'; render(); }
    function render() {
      PP.stopTimers();
      PP.main(`${PP.turnChip()}${PP.clockHTML('5.0')}<div class="stage">
        <div class="chip">${PP.tag(S.turn)} — name <b>3</b> in 5 seconds</div>
        <div class="word" style="font-size:${PP.fit(cat, 8, 4.5)}px">${esc(cat)}</div>
        <div class="msg ${state === 'pass' ? 'ok' : state === 'fail' ? 'bad' : ''}" id="msg">${state === 'ready' ? 'Press Space when they are ready' : state === 'pass' ? `✅ Three in time! +${pts}` : state === 'fail' ? '❌ Out of time' : ''}</div></div>`);
      PP.foot(`${PP.manageBtn('fivesec', window.FIVESEC)}${state === 'ready' ? '<button class="go" id="go">▶ Start 5s <kbd>Space</kbd></button>' : ''}${state === 'running' || state === 'ready' ? `<button class="go" id="ok">✓ Got 3 <kbd>Enter</kbd></button><button class="bad" id="no">✗ Failed <kbd>X</kbd></button>` : ''}<button id="pp">${pts} pts</button><button class="pri" id="nx">Next team ▶ <kbd>N</kbd></button>`);
      PP.bindManage('fivesec', window.FIVESEC, c => c, null, render);
      PP.bind('go', go); PP.bind('ok', pass); PP.bind('no', fail); PP.bind('nx', advance);
      PP.bind('pp', () => { pts = pts === 5 ? 10 : pts === 10 ? 3 : 5; PP.setOpt('fivePts', pts); render(); });
      const el = $('#timer'); if (el) { el.textContent = '5.0'; }
    }
    function go() {
      if (state !== 'ready') return; state = 'running';
      const g = $('#go'); if (g) g.remove();
      $('#msg').textContent = 'GO!';
      PP.timer(MS, { onTick: (l) => PP.clockTick(l, MS, true), beepFrom: 3, onEnd: () => { if (state === 'running') fail(); } });
    }
    function pass() { if (state === 'pass' || state === 'fail') return; PP.stopTimers(); state = 'pass'; PP.addPts(S.turn, pts); PP.beep(1040, 0.3); fin(); }
    function fail() { if (state === 'pass' || state === 'fail') return; PP.stopTimers(); state = 'fail'; fin(); }
    function fin() { const m = $('#msg'); m.className = 'msg ' + (state === 'pass' ? 'ok' : 'bad'); m.textContent = state === 'pass' ? `✅ Three in time! +${pts}` : '❌ Out of time'; document.querySelectorAll('#ok,#no,#go').forEach(b => b.remove()); }
    function advance() { PP.nextTurn(); next(); }
    PP.onKeys(e => {
      const k = e.key.toLowerCase();
      if (e.code === 'Space') { if (state === 'ready') go(); else if (state !== 'running') advance(); }
      else if (k === 'enter') { if (state === 'running' || state === 'ready') pass(); else advance(); }
      else if (k === 'x') fail(); else if (k === 'n') advance();
    });
    next();
  }
})();

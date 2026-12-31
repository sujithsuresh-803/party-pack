/* Game 10 - Fake Expert: a silly topic, 15 s to prepare, then 1 minute to defend it with a straight face. */
(function () {
  'use strict';
  const PP = window.PP, $ = PP.$, esc = PP.esc, S = PP.S;
  PP.registerGame({ id: 'expert', icon: '🎓', title: 'Fake Expert', desc: '15 seconds to prepare, 1 minute to defend a ridiculous topic.', turns: true, start });
  const PREP = 15000, TALK = 60000;

  function start() {
    let topic, phase = 'ready';      // ready | prep | talk | done
    function next() { const d = PP.draw('expert', window.EXPERT); topic = d ? d.item : 'All topics switched off'; phase = 'ready'; render(); }
    function render() {
      PP.main(`${PP.turnChip()}${PP.clockHTML(phase === 'ready' ? '' : '')}<div class="stage">
        <div class="chip">${PP.tag(S.turn)}: pick your expert</div>
        <div class="hint">Today's lecture topic</div>
        <div class="word" style="font-size:${PP.fitLong(topic, 330, 3.6, 7)}px;max-width:calc(var(--u)*100)">“${esc(topic)}”</div>
        <div class="msg" id="msg">${phase === 'ready' ? 'Press Space: 15 seconds of preparation, then 60 seconds to defend it' : phase === 'done' ? '🎉 Applause! Now rate it' : ''}</div></div>`);
      const rate = phase === 'done' ? `<button class="go" id="r15">Genius +15</button><button class="go" id="r10">Convincing +10</button><button id="r5">Funny +5</button>` : '';
      PP.foot(`${PP.manageBtn('expert', window.EXPERT)}${phase === 'ready' ? '<button class="go" id="go">▶ Start <kbd>Space</kbd></button><button id="re">🔁 Another topic <kbd>R</kbd></button>' : ''}${phase === 'prep' || phase === 'talk' ? '<button id="pz">⏸ Pause</button><button id="skp">⏭ Skip ahead</button>' : ''}${rate}<button class="pri" id="nx">Next team ▶ <kbd>N</kbd></button>`);
      PP.bindManage('expert', window.EXPERT, c => c, null, render);
      PP.bind('go', go); PP.bind('re', next); PP.bind('nx', adv);
      PP.bind('pz', () => { if (PP.timers[0]) { PP.timers[0].toggle(); $('#pz').textContent = PP.timers[0].paused ? '▶ Resume' : '⏸ Pause'; } });
      PP.bind('skp', () => { PP.stopTimers(); phase === 'prep' ? talk() : fin(); });
      [['r15', 15], ['r10', 10], ['r5', 5]].forEach(([id, p]) => PP.bind(id, () => { PP.addPts(S.turn, p); PP.beep(1040, 0.25); adv(); }));
    }
    function go() {
      if (phase !== 'ready') return; phase = 'prep'; render();
      $('#msg').innerHTML = '🧠 Think! Preparation time…'; $('#msg').style.color = 'var(--gold)';
      PP.timer(PREP, { onTick: l => PP.clockTick(l, PREP), beepFrom: 3, onEnd: talk });
    }
    function talk() {
      phase = 'talk'; const t = topic; render();
      $('#msg').innerHTML = '🎤 Speak! Defend the topic with confidence'; $('#msg').style.color = 'var(--ok)';
      PP.stopTimers(); PP.timer(TALK, { onTick: l => PP.clockTick(l, TALK), beepFrom: 5, onEnd: fin });
    }
    function fin() { PP.stopTimers(); phase = 'done'; render(); }
    function adv() { PP.stopTimers(); PP.nextTurn(); next(); }
    PP.onKeys(e => {
      const k = e.key.toLowerCase();
      if (e.code === 'Space') { if (phase === 'ready') go(); }
      else if (k === 'r' && phase === 'ready') next(); else if (k === 'n') adv();
    });
    next();
  }
})();

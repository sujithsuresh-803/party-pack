/* Game 3 - Guess the Hook Step: the performer sees the screen, their team stands with their backs to it. */
(function () {
  'use strict';
  const PP = window.PP, $ = PP.$, esc = PP.esc, S = PP.S;
  PP.registerGame({ id: 'dance', icon: '💃', title: 'Guess the Hook Step', desc: 'One person acts out the hook step; their team (facing away) guesses the song.', turns: true, start });
  const LANGS = [['all', 'All'], ['Hindi', 'Hindi'], ['Tamil', 'Tamil'], ['Kannada', 'Kannada'], ['Malayalam', 'Malayalam']];
  const MS = 60000;
  const ytUrl = s => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${s.t} ${s.m} hook step tutorial`);

  function start() {
    let lang = PP.opt('danceLang', 'all'), card = null, timer, running = false, over = false, hidden = false;
    const list = () => window.DANCE.filter(s => lang === 'all' || s.l.includes(lang));
    const key = () => 'dance-' + lang;

    function next() {
      PP.stopTimers(); running = false; over = false; hidden = false;
      const d = PP.draw(key(), list()); card = d ? d.item : null; render();
    }
    function render() {
      if (!card) { PP.main('<div class="stage"><div class="title">No songs left in this language.</div></div>'); return PP.foot(PP.chips('lang', LANGS, lang)); }
      PP.main(`${PP.turnChip()}${PP.clockHTML('1:00')}
        <div class="stage">
          <div class="chip">🙈 ${PP.tag(S.turn)} — turn your backs! Only the performer looks.</div>
          <div class="word" id="ttl" style="font-size:${PP.fit(card.t, 11, 5)}px">${hidden ? '🙈 hidden' : esc(card.t)}</div>
          <div class="sub">${esc(card.m)} · ${esc(card.l)}</div>
          <div class="card2" style="min-width:0;max-width:calc(var(--u)*90)"><div style="font-size:calc(var(--u)*2.6);font-weight:700;line-height:1.35">🕺 ${esc(card.c)}</div></div>
          <div class="hint"><a href="${ytUrl(card)}" target="_blank" rel="noopener" style="color:var(--gold)">▶ Not sure of the step? Search it on YouTube</a></div>
          <div class="msg" id="msg"></div>
        </div>`);
      PP.foot(`${PP.chips('lang', LANGS, lang)}<button id="hide">👁 Hide title <kbd>H</kbd></button><button id="go">${running ? '⏸ Pause' : '▶ Start 60s'} <kbd>Space</kbd></button>${PP.awardBar(10, 5)}<button id="skip">⏭ Skip <kbd>S</kbd></button><button class="pri" id="nx">Next team ▶ <kbd>N</kbd></button>`);
      PP.bind('hide', () => { hidden = !hidden; $('#ttl').textContent = hidden ? '🙈 hidden' : card.t; });
      PP.bind('go', toggle); PP.bind('aOK', ok); PP.bind('skip', skip); PP.bind('nx', advance);
      PP.onTeamBtns(i => { PP.addPts(i, 5); PP.beep(900, 0.1); done(`${PP.tname(i)} stole it! +5`); });
      PP.onChips('lang', v => { lang = v; PP.setOpt('danceLang', v); next(); });
    }
    function toggle() {
      if (over) return;
      if (!PP.timers.length) { PP.timer(MS, { onTick: (l) => PP.clockTick(l, MS), beepFrom: 5, onEnd: () => { over = true; running = false; const g = $('#msg'); if (g) { g.className = 'msg bad'; g.textContent = '⏰ Time is up!'; } } }); running = true; }
      else { PP.timers[0].toggle(); running = !PP.timers[0].paused; }
      const b = $('#go'); if (b) b.innerHTML = `${running ? '⏸ Pause' : '▶ Resume'} <kbd>Space</kbd>`;
    }
    function done(text) { PP.stopTimers(); running = false; over = true; const g = $('#msg'); g.className = 'msg ok'; g.textContent = '🎉 ' + text; }
    function ok() { PP.addPts(S.turn, 10); PP.beep(1040, 0.25); done(`${PP.tname(S.turn)} got it! +10`); }
    function skip() { const keepTurn = S.turn; next(); PP.setTurn(keepTurn); }
    function advance() { PP.nextTurn(); next(); }
    PP.onKeys(e => {
      const k = e.key.toLowerCase();
      if (e.code === 'Space') return toggle();
      if (k === 'enter') return ok(); if (k === 'n') return advance(); if (k === 's') return skip(); if (k === 'h') return $('#hide') && $('#hide').click();
      const t = PP.digitTeam(e); if (t >= 0 && t !== S.turn) { PP.addPts(t, 5); done(`${PP.tname(t)} stole it! +5`); }
    });
    next();
  }
})();

/* Game 4 - Badly Explained Plot: guess the movie from a ridiculous description. */
(function () {
  'use strict';
  const PP = window.PP, $ = PP.$, esc = PP.esc, S = PP.S;
  PP.registerGame({ id: 'plot', icon: '🎬', title: 'Badly Explained Plot', desc: 'A movie described in the silliest way. Guess it!', turns: true, start });
  const LANGS = [['all', 'All'], ['Hindi', 'Hindi'], ['Tamil', 'Tamil'], ['Kannada', 'Kannada'], ['Malayalam', 'Malayalam']];
  const LV = ['', 'Easy', 'Medium', 'Hard'];

  function start() {
    let lang = PP.opt('plotLang', 'all'), card, hint = false, rev = false, got = '';
    const list = () => window.PLOTS.filter(s => lang === 'all' || s.l === lang);

    function next() { const d = PP.draw('plot-' + lang, list()); card = d ? d.item : null; hint = rev = false; got = ''; render(); }
    function render() {
      if (!card) { PP.main('<div class="stage"><div class="title">No plots left in this language.</div></div>'); return PP.foot(PP.chips('lang', LANGS, lang)); }
      PP.main(`${PP.turnChip()}<div class="chip">${esc(card.l)} · ${LV[card.lv]}</div>
        <div class="stage">
          <div class="word" style="font-size:${PP.fitLong(card.p, 600, 2.6, 4.6)}px;font-weight:800;line-height:1.3;max-width:calc(var(--u)*100)">“${esc(card.p)}”</div>
          ${hint ? `<div class="sub">💡 ${esc(card.h)}</div>` : ''}
          ${rev ? `<div class="big" style="color:var(--gold)">🎬 ${esc(card.m)}</div>` : ''}
          <div class="msg ${got ? 'ok' : ''}">${got}</div>
        </div>`);
      PP.foot(`${PP.chips('lang', LANGS, lang)}<button id="hint">💡 Hint <kbd>H</kbd></button><button id="rev">🎬 Reveal <kbd>R</kbd></button>${PP.awardBar(10, 5)}<button class="pri" id="nx">Next team ▶ <kbd>N</kbd></button>`);
      PP.bind('hint', () => { hint = true; render(); }); PP.bind('rev', () => { rev = true; render(); });
      PP.bind('aOK', ok); PP.bind('nx', advance);
      PP.onTeamBtns(i => steal(i));
      PP.onChips('lang', v => { lang = v; PP.setOpt('plotLang', v); next(); });
    }
    function ok() { PP.addPts(S.turn, hint ? 5 : 10); PP.beep(1040, 0.25); rev = true; got = `🎉 ${PP.tname(S.turn)} +${hint ? 5 : 10}`; render(); }
    function steal(i) { PP.addPts(i, 5); PP.beep(900, 0.1); rev = true; got = `🎉 ${PP.tname(i)} stole it +5`; render(); }
    function advance() { PP.nextTurn(); next(); }
    PP.onKeys(e => {
      const k = e.key.toLowerCase();
      if (k === 'h') { hint = true; render(); } else if (k === 'r') { rev = true; render(); }
      else if (k === 'enter') ok(); else if (k === 'n' || e.code === 'Space') advance();
      else { const t = PP.digitTeam(e); if (t >= 0 && t !== S.turn) steal(t); }
    });
    next();
  }
})();

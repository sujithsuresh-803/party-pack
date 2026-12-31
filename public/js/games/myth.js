/* Game 2 - Mythology Quiz: 4 options. Right = +10, wrong = other teams may steal +5. ~5 questions per team. */
(function () {
  'use strict';
  const PP = window.PP, $ = PP.$, esc = PP.esc, S = PP.S;
  PP.registerGame({ id: 'myth', icon: '🔱', title: 'Mythology Quiz', desc: 'Mahabharata, Ramayana and more. 4 options, ~5 questions per team.', turns: true, start });
  const label = q => q[1];
  const group = q => q[0];

  function start() {
    const PER = PP.opt('mythPer', 5);
    let asked = PP.teams().map(() => 0), q, opts, picked, done;
    const finished = () => asked.every(n => n >= PER);

    function next() {
      if (finished()) return summary();
      let g = 0; while (asked[S.turn] >= PER && g++ < 8) PP.setTurn(S.turn + 1);
      const d = PP.draw('myth', window.MYTH); if (!d) return PP.main('<div class="stage"><div class="title">All questions switched off.</div></div>');
      q = d.item; picked = -1; done = false; asked[S.turn]++;
      opts = PP.shuffle([q[2], q[3], q[4], q[5]]);
      render();
    }
    function render() {
      const ci = opts.indexOf(q[2]);
      PP.main(`${PP.turnChip()}<div class="chip">${esc(q[0])} · question ${asked[S.turn]} of ${PER} for ${PP.tag(S.turn)}</div>
        <div class="stage"><div class="question">${esc(q[1])}</div>
        <div class="opts">${opts.map((o, i) => `<button class="opt ${done ? (i === ci ? 'ok' : (i === picked ? 'bad' : 'dim')) : ''}" data-o="${i}"><span class="l">${'ABCD'[i]}</span>${esc(o)}</button>`).join('')}</div>
        <div class="msg ${done ? (picked === ci ? 'ok' : 'bad') : ''}" id="msg">${done ? (picked === ci ? `✅ Correct! +10 for ${PP.tag(S.turn)}` : (picked < 0 ? `Answer: ${esc(q[2])}` : `❌ Not quite. Answer: ${esc(q[2])}`)) : 'Team answers — tap the option they lock in'}</div></div>`);
      document.querySelectorAll('.opt').forEach(b => b.onclick = () => lock(+b.dataset.o));
      const steal = done && picked !== ci ? PP.teams().filter(t => t.i !== S.turn).map(t => `<button class="tbtn" data-ti="${t.i}" style="--c:${t.color}">${esc(t.name)} steals +5 <kbd>${t.i + 1}</kbd></button>`).join('') : '';
      PP.foot(`${PP.manageBtn('myth', window.MYTH)}${done ? '' : '<button id="rev">Reveal only <kbd>R</kbd></button>'}${steal}<button class="pri" id="nx">Next ▶ <kbd>N</kbd></button>`);
      PP.bindManage('myth', window.MYTH, label, group, () => render());
      PP.bind('rev', () => { done = true; render(); }); PP.bind('nx', advance);
      PP.onTeamBtns(i => { PP.addPts(i, 5); PP.beep(900, 0.1); document.querySelectorAll('#foot [data-ti]').forEach(b => { if (+b.dataset.ti === i) b.disabled = true; }); });
    }
    function lock(i) {
      if (done) return; picked = i; done = true;
      if (opts[i] === q[2]) { PP.addPts(S.turn, 10); PP.beep(1040, 0.25); } else PP.beep(200, 0.3);
      render();
    }
    function advance() { PP.nextTurn(); next(); }
    function summary() {
      PP.main(`<div class="stage"><div class="big">🔱 Round complete!</div><div class="sub">Every team has answered ${PER} questions.</div></div>`);
      PP.foot(`<button id="more">+ 2 more each</button>`);
      PP.bind('more', () => { asked = asked.map(n => Math.max(0, n - 2)); next(); });
    }
    PP.onKeys(e => {
      const k = e.key.toLowerCase(), ix = 'abcd'.indexOf(k);
      if (ix >= 0 && !done) return lock(ix);
      if (k === 'r' && !done) { done = true; return render(); }
      if (k === 'n' || k === 'enter' || e.code === 'Space') return advance();
      const t = PP.digitTeam(e); if (t >= 0 && done && t !== S.turn && picked !== opts.indexOf(q[2])) { PP.addPts(t, 5); PP.beep(900, 0.1); }
    });
    next();
  }
})();

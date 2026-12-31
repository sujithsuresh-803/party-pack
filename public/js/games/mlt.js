/* Game 8 - Who's Most Likely To (family edition): everyone votes from their phone, the app shows the winner. */
(function () {
  'use strict';
  const PP = window.PP, $ = PP.$, esc = PP.esc, S = PP.S, L = PP.live;
  PP.registerGame({ id: 'mlt', icon: '🙋', title: 'Who\'s Most Likely To…', desc: 'Everyone votes on their phone. Teams predict who wins the vote.', turns: false, live: true, start });
  const roster = () => (S.roster && S.roster.length ? S.roster : window.ROSTER_LOCAL || window.ROSTER_DEFAULT);

  function start() {
    let q = '', names = [], preds = [];

    function pick(custom) {
      if (!custom) { const d = PP.draw('mlt', window.MLT); q = d ? d.item : ''; } else q = custom;
      PP.main(`<div class="stage"><div class="chip">Family vote</div><div class="question">${esc(q)}</div>
        <div style="display:flex;gap:calc(var(--u)*1);width:100%;max-width:calc(var(--u)*90)"><input id="cq" style="flex:1" placeholder="…or type your own question"><button id="cqb">Use it</button></div>
        <div class="hint">${roster().length} names on the ballot · teams will each predict the winner before the vote closes (+10 for a right guess)</div></div>`);
      PP.foot(`${PP.manageBtn('mlt', window.MLT)}<button id="ros">👥 Edit names</button><button id="re">🔁 Another <kbd>R</kbd></button><button class="go" id="op">📱 Open voting <kbd>Enter</kbd></button>`);
      PP.bindManage('mlt', window.MLT, x => x, null, () => pick());
      PP.bind('re', () => pick()); PP.bind('op', collect); PP.bind('ros', editRoster); PP.bind('cqb', () => { const v = $('#cq').value.trim(); if (v) pick(v); });
      PP.onKeys(e => { const k = e.key.toLowerCase(); if (k === 'r') pick(); else if (k === 'enter') collect(); });
    }
    function editRoster() {
      const m = $('#modal');
      m.innerHTML = `<div class="box"><h3>Names on the ballot <span class="hint">(one per line)</span></h3><textarea id="rt" rows="14">${esc(roster().join('\n'))}</textarea>
        <div style="display:flex;justify-content:space-between"><button id="rdef">Reset to family list</button><button class="pri" id="rok">Save</button></div></div>`;
      m.hidden = false;
      $('#rdef').onclick = () => { S.roster = null; PP.save(); PP.closeModal(); pick(q); };
      $('#rok').onclick = () => { const l = $('#rt').value.split('\n').map(s => s.trim()).filter(Boolean); S.roster = l.length > 1 ? l : null; PP.save(); PP.closeModal(); pick(q); };
    }
    function collect() {
      names = roster().slice(); preds = PP.teams().map(() => -1);
      const sel = PP.teams().map(t => `<label style="display:flex;gap:.5em;align-items:center;color:${t.color};font-weight:700"><span>${esc(t.name)} predicts</span><select data-p="${t.i}"><option value="-1">— pick a name —</option>${names.map((n, i) => `<option value="${i}">${esc(n)}</option>`).join('')}</select></label>`).join('');
      L.collect('choice', q, names, results, `<div style="display:flex;gap:calc(var(--u)*1.6);flex-wrap:wrap;justify-content:center;font-size:calc(var(--u)*1.5)">${sel}</div>`).then(() => {
        document.querySelectorAll('[data-p]').forEach(s => s.onchange = () => { preds[+s.dataset.p] = +s.value; });
      });
    }
    async function results() {
      let res; try { res = await L.results(); await L.close(); } catch (e) { return L.fail(e); }
      const counts = names.map(() => 0); res.responses.forEach(c => { if (counts[c] !== undefined) counts[c]++; });
      const order = names.map((n, i) => ({ n, i, c: counts[i] })).sort((a, b) => b.c - a.c), max = order[0] ? order[0].c : 0;
      const shown = order.filter((o, k) => o.c > 0 || k < 3).slice(0, 8), winners = max ? order.filter(o => o.c === max) : [];
      const hit = PP.teams().filter(t => preds[t.i] >= 0 && winners.some(w => w.i === preds[t.i]));
      hit.forEach(t => PP.addPts(t.i, 10));
      PP.main(`<div class="stage"><div class="question" style="font-size:calc(var(--u)*2.4)">${esc(q)}</div>
        <div style="width:100%;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.8)" id="bars">${shown.map(o => `<div class="barrow ${o.c === max && max ? 'win' : ''}"><span class="nm">${esc(o.n)}</span><span class="bg"><span class="fg" data-w="${max ? Math.round(o.c / max * 100) : 0}" style="display:block"></span></span><span class="ct">${o.c}</span></div>`).join('')}</div>
        <div class="big" style="font-size:calc(var(--u)*4.2);color:var(--gold)">${max ? '🏆 ' + winners.map(w => esc(w.n)).join(' & ') : 'No votes yet'}</div>
        <div class="msg ok">${hit.length ? '🎯 Right prediction: ' + hit.map(t => PP.tag(t.i) + ' +10').join(' · ') : (PP.teams().some(t => preds[t.i] >= 0) ? 'Nobody predicted it!' : '')}</div></div>`);
      requestAnimationFrame(() => setTimeout(() => document.querySelectorAll('.fg').forEach(f => { f.style.width = f.dataset.w + '%'; }), 50));
      PP.foot(`<button class="pri" id="nq">Next question ▶ <kbd>N</kbd></button>`);
      PP.bind('nq', () => pick()); PP.onKeys(e => { if (e.key.toLowerCase() === 'n' || e.code === 'Space') pick(); });
    }
    pick();
  }
})();

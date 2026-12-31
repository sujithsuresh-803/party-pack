/* Game 7 - Family Feud: everyone answers from their phone; the most popular answers become the board. */
(function () {
  'use strict';
  const PP = window.PP, $ = PP.$, esc = PP.esc, S = PP.S, L = PP.live;
  PP.registerGame({ id: 'feud', icon: '📊', title: 'Family Feud', desc: 'Everyone answers on their phone. Teams guess the most popular answers.', turns: true, live: true, start });

  /* ---- answer grouping: same words, plurals, small typos, "idli" vs "idli sambar" ---- */
  const STOP = new Set(['the', 'a', 'an', 'of', 'my', 'to', 'and', 'is', 'in', 'on', 'for', 'your', 'some', 'their']);
  function norm(s) {
    s = String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^\p{L}\p{N} ]/gu, ' ');
    return s.split(/\s+/).filter(w => w && !STOP.has(w)).map(w => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)).join(' ');
  }
  function lev(a, b) {
    if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n);
    let p = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[n];
  }
  function similar(a, b) {
    if (a === b) return true;
    const m = Math.min(a.length, b.length), thr = m >= 9 ? 2 : m >= 4 ? 1 : 0;
    if (lev(a, b) <= thr) return true;
    const ta = a.split(' '), tb = b.split(' '), [sm, lg] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
    return sm.length < lg.length && sm.every(w => lg.includes(w)) && sm.some(w => w.length >= 4);
  }
  function cluster(raws) {
    const byKey = new Map();
    raws.forEach(r => { const k = norm(r); if (!k) return; const e = byKey.get(k) || { key: k, raws: [] }; e.raws.push(String(r).trim()); byKey.set(k, e); });
    const list = [...byKey.values()].sort((a, b) => b.raws.length - a.raws.length), groups = [];
    list.forEach(e => { const g = groups.find(g => similar(g.key, e.key)); if (g) g.raws.push(...e.raws); else groups.push({ key: e.key, raws: e.raws.slice() }); });
    groups.forEach(g => { g.label = bestLabel(g.raws); });
    return groups;
  }
  function bestLabel(raws) {
    const c = new Map(); raws.forEach(r => { const k = r.toLowerCase(); c.set(k, (c.get(k) || 0) + 1); });
    const top = [...c.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0][0];
    return top.charAt(0).toUpperCase() + top.slice(1);
  }
  PP.feudCluster = cluster;

  function start() {
    let q = '', groups = [], open = [], seen = new Set();

    function pick(custom) {
      if (!custom) { const d = PP.draw('feud', window.FEUD); q = d ? d.item : ''; } else q = custom;
      PP.main(`${PP.turnChip()}<div class="stage"><div class="chip">Survey question</div>
        <div class="question">${esc(q)}</div>
        <div style="display:flex;gap:calc(var(--u)*1);width:100%;max-width:calc(var(--u)*90)"><input id="cq" style="flex:1" placeholder="…or type your own question"><button id="cqb">Use it</button></div>
        <div class="hint">Everyone answers with a short word or two on their phone. Tap “Open” to show the QR code.</div></div>`);
      PP.foot(`${PP.manageBtn('feud', window.FEUD)}<button id="re">🔁 Another question <kbd>R</kbd></button><button class="go" id="op">📱 Open answers <kbd>Enter</kbd></button>`);
      PP.bindManage('feud', window.FEUD, x => x, null, () => pick());
      PP.bind('re', () => pick()); PP.bind('op', collect); PP.bind('cqb', () => { const v = $('#cq').value.trim(); if (v) pick(v); });
      PP.onKeys(e => { const k = e.key.toLowerCase(); if (k === 'r') pick(); else if (k === 'enter') collect(); });
    }
    function collect() { L.collect('text', q, [], showBoard); }

    async function showBoard() {
      let res; try { res = await L.results(); await L.close(); } catch (e) { return L.fail(e); }
      groups = cluster(res.responses); seen = new Set(); build();
    }
    function ranked() { return groups.filter(g => g.raws.length).sort((a, b) => b.raws.length - a.raws.length).slice(0, 8); }
    function build() {
      const top = ranked(); open = top.map(() => false);
      const total = groups.reduce((n, g) => n + g.raws.length, 0);
      PP.main(`${PP.turnChip()}<div class="stage"><div class="question" style="font-size:calc(var(--u)*2.6)">${esc(q)}</div>
        <div class="board" id="board">${Array.from({ length: Math.max(top.length, 2) }, (_, i) => slot(top[i], i)).join('')}</div>
        <div class="hint">${total} answers from your family · click a slot to reveal it for <span class="curteam">${PP.tag(S.turn)}</span></div></div>`);
      PP.foot(`<button class="bad" id="strike">✗ Strike → next team <kbd>X</kbd></button><button id="all">👁 Reveal all <kbd>A</kbd></button><button id="grp">✏ Edit groups</button><button class="pri" id="nq">Next question ▶ <kbd>N</kbd></button>`);
      document.querySelectorAll('.slot').forEach(s => s.onclick = () => reveal(+s.dataset.i, true));
      PP.bind('strike', strike); PP.bind('all', () => top.forEach((_, i) => reveal(i, false))); PP.bind('grp', edit); PP.bind('nq', () => { PP.nextTurn(); pick(); });
      PP.onKeys(e => { const k = e.key.toLowerCase(); if (k === 'x') strike(); else if (k === 'a') $('#all').click(); else if (k === 'n') { PP.nextTurn(); pick(); } else { const t = PP.digitTeam(e); if (t >= 0) PP.setTurn(t); } });
    }
    function slot(g, i) {
      if (!g) return `<div class="slot shut" style="opacity:.3"><span class="n">${i + 1}</span><span class="t">—</span><span class="v"></span></div>`;
      return `<button class="slot ${seen.has(g.label) ? 'open' : 'shut'}" data-i="${i}"><span class="n">${i + 1}</span><span class="t">${esc(g.label)}</span><span class="v">${g.raws.length}</span></button>`;
    }
    function reveal(i, award) {
      const el = document.querySelector(`.slot[data-i="${i}"]`), top = ranked(); if (!el || !el.classList.contains('shut')) return;
      el.classList.remove('shut'); el.classList.add('open'); open[i] = true; seen.add(top[i].label);
      if (award) { PP.addPts(S.turn, top[i].raws.length); PP.beep(1040, 0.2); }
    }
    function strike() {
      PP.beep(160, 0.5); const m = $('#main'); m.insertAdjacentHTML('beforeend', '<div id="x" style="position:absolute;inset:0;display:grid;place-items:center;font-size:calc(var(--u)*40);color:var(--bad);font-weight:900;background:#0007">✗</div>');
      setTimeout(() => { const x = $('#x'); if (x) x.remove(); }, 700); PP.nextTurn();
    }
    function edit() {
      const m = $('#modal'); const draw = () => {
        const gs = groups.filter(g => g.raws.length).sort((a, b) => b.raws.length - a.raws.length);
        m.innerHTML = `<div class="box"><h3>Edit the groups <span class="hint">(merge near-duplicates, drop jokes)</span></h3>
          <div class="list" style="grid-template-columns:1fr">${gs.map((g, gi) => `<div style="display:flex;gap:.6em;align-items:center;font-size:calc(var(--u)*1.4)"><b style="width:2.4em;text-align:right;color:var(--gold)">${g.raws.length}</b><input data-n="${groups.indexOf(g)}" value="${esc(g.label)}" style="flex:1"><select data-m="${groups.indexOf(g)}"><option value="">merge into…</option>${gs.filter(o => o !== g).map(o => `<option value="${groups.indexOf(o)}">${esc(o.label)}</option>`).join('')}</select><button data-d="${groups.indexOf(g)}">🗑</button></div>`).join('')}</div>
          <div class="hint">Raw answers: ${esc(groups.flatMap(g => g.raws).join(' · ')).slice(0, 600)}</div>
          <div style="text-align:right"><button class="pri" id="edone">Done</button></div></div>`;
        m.hidden = false;
        m.querySelectorAll('[data-n]').forEach(i => i.onchange = () => { groups[+i.dataset.n].label = i.value.trim() || groups[+i.dataset.n].label; });
        m.querySelectorAll('[data-m]').forEach(s => s.onchange = () => { if (s.value === '') return; const a = groups[+s.dataset.m], b = groups[+s.value]; b.raws.push(...a.raws); a.raws = []; draw(); });
        m.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { groups[+b.dataset.d].raws = []; draw(); });
        $('#edone').onclick = () => { PP.closeModal(); build(); };
      }; draw();
    }
    pick();
  }
})();

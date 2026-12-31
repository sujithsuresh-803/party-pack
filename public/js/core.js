/* Party Pack core: 2-4 teams, scoreboard, game registry, timers, decks, "manage list" modal. */
(function () {
  'use strict';
  const PP = window.PP = { games: [], cur: null, keys: null, timers: [], showTurn: false };
  const $ = (s, r = document) => r.querySelector(s);
  PP.$ = $;
  PP.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  PP.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  PP.pick = a => a[Math.floor(Math.random() * a.length)];
  const esc = PP.esc;

  /* ---------- state ---------- */
  const KEY = 'party-pack-v1';
  const COLORS = ['#ff6b8a', '#4cc9f0', '#7bd88f', '#c792ff'];
  const fresh = () => ({ v: 1, n: 0, names: ['Team 1', 'Team 2', 'Team 3', 'Team 4'], scores: [0, 0, 0, 0], step: 5, turn: 0, decks: {}, off: {}, roster: null, liveBase: '' });
  let S;
  try { const x = JSON.parse(localStorage.getItem(KEY)); S = x && x.v === 1 ? Object.assign(fresh(), x) : fresh(); } catch (e) { S = fresh(); }
  PP.S = S;
  PP.save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage blocked: fine */ } };
  PP.reset = () => { const keep = { n: S.n, names: S.names, liveBase: S.liveBase, roster: S.roster }; Object.assign(S, fresh(), keep); PP.save(); };

  /* ---------- teams ---------- */
  PP.n = () => S.n || 2;
  PP.teams = () => Array.from({ length: PP.n() }, (_, i) => ({ i, name: S.names[i] || `Team ${i + 1}`, color: COLORS[i] }));
  PP.tname = i => S.names[i] || `Team ${i + 1}`;
  PP.tcolor = i => COLORS[i];
  PP.tag = i => `<span style="color:${COLORS[i]}">${esc(PP.tname(i))}</span>`;
  PP.setTurn = i => {
    S.turn = ((i % PP.n()) + PP.n()) % PP.n(); PP.save(); PP.renderHeader();
    const c = $('.turnchip'); if (c) c.innerHTML = `▶ ${PP.tag(S.turn)}'s turn`;
    document.querySelectorAll('.curteam').forEach(e => { e.innerHTML = PP.tag(S.turn); });
  };
  PP.nextTurn = () => PP.setTurn(S.turn + 1);
  PP.addPts = (i, d) => {
    S.scores[i] = (S.scores[i] || 0) + d; PP.save();
    const el = $('#ts' + i); if (el) { el.textContent = S.scores[i]; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  };
  PP.digitTeam = e => (e.key.length === 1 && e.key >= '1' && +e.key <= PP.n()) ? +e.key - 1 : -1;
  PP.teamBtns = fmt => PP.teams().map(t => `<button class="tbtn" data-ti="${t.i}" style="--c:${t.color}">${fmt ? fmt(t) : esc(t.name)} <kbd>${t.i + 1}</kbd></button>`).join('');
  PP.onTeamBtns = fn => document.querySelectorAll('#foot [data-ti]').forEach(b => b.onclick = () => fn(+b.dataset.ti));
  PP.turnChip = () => `<div class="turnchip">▶ ${PP.tag(S.turn)}'s turn</div>`;

  PP.renderHeader = () => {
    let h = `<button class="home" id="home" title="Menu">🎉${(S.n || 0) >= 3 ? '' : ' Party Pack'}</button>`;
    $('#hdr').className = 't' + (S.n || 0);
    if (S.n) h += `<div class="steps">±<button data-s="1" class="${S.step === 1 ? 'on' : ''}">1</button><button data-s="5" class="${S.step === 5 ? 'on' : ''}">5</button><button data-s="10" class="${S.step === 10 ? 'on' : ''}">10</button></div>`;
    for (let i = 0; i < (S.n || 0); i++) {
      h += `<div class="team ${PP.showTurn && S.turn === i ? 'turn' : ''}" style="--c:${COLORS[i]}"><span class="tn">${esc(PP.tname(i))}</span><span class="ts" id="ts${i}">${S.scores[i] || 0}</span><span class="tb"><button data-i="${i}" data-d="-1">−</button><button data-i="${i}" data-d="1">+</button></span></div>`;
    }
    $('#hdr').innerHTML = h;
  };
  $('#hdr').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'home') return PP.go('menu');
    if (b.dataset.s) { S.step = +b.dataset.s; PP.save(); return PP.renderHeader(); }
    if (b.dataset.d) PP.addPts(+b.dataset.i, +b.dataset.d * S.step);
  });

  /* ---------- registry / navigation ---------- */
  PP.registerGame = g => PP.games.push(g);
  PP.main = html => { $('#main').innerHTML = html; };
  PP.foot = (mid, opts = {}) => {
    const idx = PP.games.findIndex(g => g.id === PP.cur), next = PP.games[idx + 1];
    $('#foot').innerHTML = `<button id="bMenu">☰ Menu</button><div class="mid">${mid || ''}</div>` +
      (opts.noNext ? '<span></span>' : `<button id="bNext">${next ? 'Next game ▶' : '🏆 Final result ▶'}</button>`);
    $('#bMenu').onclick = () => PP.go('menu');
    const n = $('#bNext'); if (n) n.onclick = () => PP.go(next ? next.id : 'final');
  };
  PP.bind = (id, fn) => { const b = $('#' + id); if (b) b.onclick = fn; };
  PP.onKeys = fn => { PP.keys = fn; };
  PP.go = (id, extra) => {
    PP.stopTimers(); PP.keys = null; PP.cur = id; PP.closeModal();
    $('#main').innerHTML = ''; $('#foot').innerHTML = '';
    const g = PP.games.find(x => x.id === id);
    PP.showTurn = !!(g && g.turns); PP.renderHeader();
    if (!S.n && id !== 'setup') id = 'setup', PP.cur = 'setup';
    if (id === 'setup') return PP.setupScreen();
    if (id === 'menu') return PP.menuScreen();
    if (id === 'final') return PP.finalScreen();
    window.scrollTo(0, 0);
    g.start(extra || {});
  };
  addEventListener('keydown', e => {
    const t = e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
    if (!$('#modal').hidden) { if (e.key === 'Escape') PP.closeModal(); return; }
    if (e.code === 'Space') e.preventDefault();
    if (PP.keys) PP.keys(e);
  });

  /* ---------- timers ---------- */
  let ac;
  PP.beep = (f = 880, d = 0.12) => {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = 0.15; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch (e) { /* no audio */ }
  };
  PP.stopTimers = () => { PP.timers.forEach(t => t.stop()); PP.timers = []; };
  PP.timer = (ms, o = {}) => {
    const t = { left: ms, endAt: Date.now() + ms, paused: false, done: false, last: -1 };
    t.stop = () => { t.done = true; clearInterval(t.iv); };
    t.pause = () => { if (t.paused || t.done) return; t.left = Math.max(0, t.endAt - Date.now()); t.paused = true; };
    t.resume = () => { if (!t.paused) return; t.endAt = Date.now() + t.left; t.paused = false; };
    t.toggle = () => (t.paused ? t.resume() : t.pause());
    t.iv = setInterval(() => {
      if (t.paused || t.done) return;
      const left = Math.max(0, t.endAt - Date.now()), secs = Math.ceil(left / 1000);
      t.left = left;
      if (o.onTick) o.onTick(left, left / ms, secs);
      if (o.beepFrom && secs <= o.beepFrom && secs > 0 && secs !== t.last) { t.last = secs; PP.beep(880, 0.08); }
      if (left <= 0) { t.stop(); PP.beep(440, 0.7); if (o.onEnd) o.onEnd(); }
    }, 100);
    PP.timers.push(t);
    return t;
  };
  PP.clockHTML = (text = '') => `<div class="bar" id="bar"></div><div class="timer" id="timer">${text}</div>`;
  PP.clockTick = (left, ms, tenths) => {
    const tm = $('#timer'), bar = $('#bar'); if (!tm) return;
    const secs = Math.ceil(left / 1000);
    tm.textContent = tenths ? (left / 1000).toFixed(1) : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    bar.style.transform = `scaleX(${left / ms})`;
    const low = left <= Math.min(10000, ms * 0.34); tm.classList.toggle('low', low); bar.classList.toggle('low', low);
  };

  /* ---------- decks (no repeats, with per-item on/off) ---------- */
  PP.draw = (key, items) => {
    const off = new Set(S.off[key] || []), dk = S.decks[key] = S.decks[key] || { used: [] };
    const ok = i => !off.has(i);
    let avail = items.map((_, i) => i).filter(i => ok(i) && !dk.used.includes(i));
    if (!avail.length) { dk.used = []; avail = items.map((_, i) => i).filter(ok); }
    if (!avail.length) return null;
    const i = avail[Math.floor(Math.random() * avail.length)];
    dk.used.push(i); PP.save();
    return { i, item: items[i], left: avail.length - 1 };
  };
  PP.undraw = (key, i) => { const dk = S.decks[key]; if (dk) { dk.used = dk.used.filter(x => x !== i); PP.save(); } };
  PP.pool = (key, items) => { const off = new Set(S.off[key] || []), dk = S.decks[key] || { used: [] }; return items.filter((_, i) => !off.has(i) && !dk.used.includes(i)).length; };
  PP.enabled = (key, items) => items.filter((_, i) => !(S.off[key] || []).includes(i)).length;

  PP.manage = (key, items, label, group, onClose) => {
    const m = $('#modal'), off = new Set(S.off[key] || []);
    m.innerHTML = `<div class="box"><h3>Choose what stays in the game <span class="hint">(untick = removed)</span></h3>
      <div style="display:flex;gap:.6em;align-items:center"><input id="mq" placeholder="Search…" style="flex:1"><button id="mall">Tick all</button><button id="mnone">Untick all</button><span class="hint" id="mcount"></span></div>
      <div class="list" id="mlist">${items.map((it, i) => `<label data-t="${esc((label(it) + ' ' + (group ? group(it) : '')).toLowerCase())}"><input type="checkbox" data-i="${i}" ${off.has(i) ? '' : 'checked'}><span>${esc(label(it))}${group ? ` <span class="hint">${esc(group(it))}</span>` : ''}</span></label>`).join('')}</div>
      <div style="text-align:right"><button class="pri" id="mdone">Done</button></div></div>`;
    m.hidden = false;
    const cnt = () => { $('#mcount').textContent = `${items.length - off.size} of ${items.length} on`; };
    const sync = () => { S.off[key] = [...off]; PP.save(); cnt(); };
    cnt();
    $('#mlist').addEventListener('change', e => { const i = +e.target.dataset.i; if (e.target.checked) off.delete(i); else off.add(i); sync(); });
    $('#mq').oninput = e => { const q = e.target.value.toLowerCase(); m.querySelectorAll('label').forEach(l => { l.style.display = l.dataset.t.includes(q) ? '' : 'none'; }); };
    const setAll = on => { m.querySelectorAll('label').forEach(l => { if (l.style.display === 'none') return; const c = l.querySelector('input'); c.checked = on; const i = +c.dataset.i; if (on) off.delete(i); else off.add(i); }); sync(); };
    $('#mall').onclick = () => setAll(true); $('#mnone').onclick = () => setAll(false);
    $('#mdone').onclick = () => { PP.closeModal(); if (onClose) onClose(); };
  };
  PP.closeModal = () => { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; };

  /* ---------- small helpers ---------- */
  PP.opt = (k, d) => (S.opts && S.opts[k] !== undefined ? S.opts[k] : d);
  PP.setOpt = (k, v) => { S.opts = S.opts || {}; S.opts[k] = v; PP.save(); };
  // "got it" button for the current team + steal buttons for the others (digit keys)
  PP.awardBar = (pts, steal) => `<button class="go" id="aOK">✓ ${PP.esc(PP.tname(S.turn))} +${pts} <kbd>Enter</kbd></button>` +
    (steal ? PP.teams().filter(t => t.i !== S.turn).map(t => `<button class="tbtn" data-ti="${t.i}" style="--c:${t.color}">${PP.esc(t.name)} steals +${steal} <kbd>${t.i + 1}</kbd></button>`).join('') : '');
  PP.chips = (name, opts, cur) => `<div class="steps">${opts.map(o => `<button data-${name}="${o[0]}" class="${String(cur) === String(o[0]) ? 'on' : ''}">${o[1]}</button>`).join('')}</div>`;
  PP.onChips = (name, fn) => document.querySelectorAll(`[data-${name}]`).forEach(b => b.onclick = () => fn(b.dataset[name]));
  PP.pulse = (el, cls = 'shake') => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  PP.twoClick = (id, armedLabel, fn) => {          // confirm() is blocked in some frames, so ask with a second click
    const b = $('#' + id); if (!b) return;
    const orig = b.innerHTML; let t = null;
    b.onclick = () => {
      if (t) { clearTimeout(t); t = null; fn(); return; }
      b.innerHTML = armedLabel; b.classList.add('pri');
      t = setTimeout(() => { t = null; b.innerHTML = orig; b.classList.remove('pri'); }, 3000);
    };
  };
  PP.manageBtn = (key, items, label, group, onClose) => `<button id="mg_${key}">⚙ ${PP.enabled(key, items)}/${items.length}</button>`;
  PP.bindManage = (key, items, label, group, onClose) => PP.bind('mg_' + key, () => PP.manage(key, items, label, group, onClose));
  PP.fit = (text, max = 14, min = 5) => { const n = String(text).length; const em = n > 40 ? min : n > 26 ? min + 1.5 : n > 16 ? min + 3.5 : n > 10 ? max - 3 : max; return em * (Math.min(innerWidth, innerHeight * 1.78) / 100); };

  PP.fitLong = (text, k = 560, lo = 2.6, hi = 5) => Math.max(lo, Math.min(hi, k / Math.max(String(text).length, 1))) * (Math.min(innerWidth, innerHeight * 1.78) / 100);

  /* ---------- setup / menu / final ---------- */
  PP.setupScreen = () => {
    let n = S.n || 2;
    const draw = () => {
      PP.main(`<div class="setup"><div class="title">How many teams are playing?</div>
        <div class="counts">${[2, 3, 4].map(k => `<button data-n="${k}" class="${k === n ? 'on' : ''}">${k}</button>`).join('')}</div>
        <div class="names">${Array.from({ length: n }, (_, i) => `<input data-i="${i}" value="${esc(PP.tname(i))}" style="--c:${COLORS[i]}" maxlength="18">`).join('')}</div>
        <div class="hint">Every game rotates through all the teams you pick here.</div></div>`);
      document.querySelectorAll('.counts button').forEach(b => b.onclick = () => { keep(); n = +b.dataset.n; draw(); });
      PP.foot(`<button class="pri" id="sgo">Start ▶</button>`, { noNext: true });
      PP.bind('sgo', () => { keep(); S.n = n; S.turn = 0; PP.save(); PP.go('menu'); });
    };
    const keep = () => document.querySelectorAll('.names input').forEach(i => { S.names[+i.dataset.i] = i.value.trim() || `Team ${+i.dataset.i + 1}`; });
    draw();
  };
  PP.menuScreen = () => {
    PP.main(`<div class="menu"><h1>🎉 Party Pack</h1><div class="cards">${PP.games.map((g, i) =>
      `<button class="card" data-g="${g.id}"><span class="ic">${g.icon}</span><div class="no">GAME ${i + 1} ${g.live ? '<span class="live">LIVE LINK</span>' : ''}</div><b>${esc(g.title)}</b><span class="d">${esc(g.desc)}</span></button>`).join('')}</div></div>`);
    document.querySelectorAll('.card').forEach(c => c.onclick = () => PP.go(c.dataset.g));
    const file = location.protocol === 'file:';
    PP.foot(`<button id="mTeams">👥 Teams (${PP.n()})</button><button id="mReset">↺ Reset scores &amp; decks</button>${file ? `<input id="mBase" size="30" placeholder="Live link server URL (https://…)" value="${esc(S.liveBase)}">` : ''}<button class="pri" id="mFinal">🏆 Final result</button>`, { noNext: true });
    PP.bind('mTeams', () => PP.go('setup')); PP.bind('mFinal', () => PP.go('final'));
    PP.twoClick('mReset', 'Click again to reset', () => { PP.reset(); PP.go('menu'); });
    const b = $('#mBase'); if (b) b.oninput = e => { S.liveBase = e.target.value.trim().replace(/\/$/, ''); PP.save(); };
  };
  PP.finalScreen = () => {
    const order = PP.teams().sort((a, b) => (S.scores[b.i] || 0) - (S.scores[a.i] || 0));
    const top = S.scores[order[0].i] || 0, winners = order.filter(t => (S.scores[t.i] || 0) === top);
    const win = winners.length > 1 ? `🤝 ${winners.map(t => esc(t.name)).join(' & ')} tie!` : `🏆 ${esc(order[0].name)} wins!`;
    const conf = Array.from({ length: 40 }, () => `<i style="left:${Math.random() * 100}%;animation-duration:${3 + Math.random() * 4}s;animation-delay:${-Math.random() * 6}s">${PP.pick(['🎉', '🎊', '🎈', '⭐', '🎂'])}</i>`).join('');
    PP.main(`<div class="confetti">${conf}</div><div class="final"><div class="big" style="color:var(--gold)">${win}</div>
      ${order.map((t, k) => `<div class="row ${(S.scores[t.i] || 0) === top ? 'first' : ''}" style="--c:${t.color}"><span>${['🥇', '🥈', '🥉', '4️⃣'][k]}</span><span class="nm">${esc(t.name)}</span><b>${S.scores[t.i] || 0}</b></div>`).join('')}
      <div class="sub">Happy Birthday! 🎂</div></div>`);
    PP.foot('', { noNext: true });
  };
})();

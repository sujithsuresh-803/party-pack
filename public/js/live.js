/* Live link client (moderator side). Three ways to collect answers, tried in this order:
 *  server : the laptop server (node server.js) - phones on the same Wi-Fi
 *  p2p    : hosted page (GitHub Pages) - phones connect straight to this browser via PeerJS (no server of ours)
 *  manual : type / tally the answers by hand (always available)                                             */
(function () {
  'use strict';
  const PP = window.PP, S = PP.S, $ = PP.$, esc = PP.esc;
  const L = PP.live = { room: null, mode: null, manual: null };
  try { L.room = JSON.parse(localStorage.getItem('party-pack-room')); } catch (e) { /* none */ }
  L.base = () => (location.protocol === 'file:' ? (S.liveBase || '') : '');
  const url = p => L.base() + p;
  const hdr = () => ({ 'content-type': 'application/json', 'x-token': L.room ? L.room.token : '' });

  /* ---------- which way is available? ---------- */
  L.detect = async () => {
    if (L.mode) return L.mode;
    if (location.protocol !== 'file:' || S.liveBase) {
      try { const r = await fetch(url('/api/info'), { signal: AbortSignal.timeout(2500) }); if (r.ok && /json/.test(r.headers.get('content-type') || '')) return (L.mode = 'server'); } catch (e) { /* not the server */ }
    }
    if (location.protocol !== 'file:' && !/^(localhost|127\.|\[::1\])/.test(location.hostname) && window.Peer) return (L.mode = 'p2p');
    return (L.mode = 'none');
  };

  /* ---------- p2p host (this browser is the "server") ---------- */
  const P = { peer: null, code: null, conns: new Set(), st: { mode: 'closed', question: '', choices: [], round: 0 }, resp: new Map() };
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  async function p2pEnsure() {
    if (P.peer && !P.peer.destroyed && P.peer.open) return;
    let ok = false;
    for (let t = 0; t < 6 && !ok; t++) {
      const code = Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('');
      try {
        await new Promise((res, rej) => {
          const p = new Peer('ppk-' + code); const to = setTimeout(() => rej({ type: 'timeout' }), 8000);
          p.on('open', () => { clearTimeout(to); P.peer = p; P.code = code; res(); });
          p.on('error', e => { clearTimeout(to); rej(e); });
        });
        ok = true;
      } catch (e) { if (!e || e.type !== 'unavailable-id') throw new Error('p2p'); }
    }
    if (!ok) throw new Error('p2p');
    P.peer.on('disconnected', () => { try { P.peer.reconnect(); } catch (e) { /* ignore */ } });
    P.peer.on('error', () => { /* keep running */ });
    P.peer.on('connection', c => {
      P.conns.add(c);
      c.on('open', () => c.send({ t: 'state', s: P.st }));
      c.on('data', m => onData(c, m));
      c.on('close', () => P.conns.delete(c));
    });
    L.room = { code: P.code, token: 'p2p' };
  }
  function onData(c, m) {
    if (!m || m.t !== 'sub') return;
    const s = P.st, cid = String(m.cid || '').slice(0, 40);
    if (s.mode === 'closed' || m.round !== s.round || !cid) return c.send({ t: 'state', s });
    if (s.mode === 'text') { const x = String(m.text || '').trim().slice(0, 80); if (!x) return; P.resp.set(cid, x); }
    else { const k = +m.choice; if (!(k >= 0 && k < s.choices.length)) return; P.resp.set(cid, k); }
    c.send({ t: 'ack', round: s.round });
  }
  function p2pSet(o) {
    const s = P.st;
    if (o.mode === 'text' || o.mode === 'choice') { s.round++; P.resp = new Map(); s.question = String(o.question || '').slice(0, 300); s.choices = (o.choices || []).slice(0, 40).map(x => String(x).slice(0, 60)); }
    s.mode = ['text', 'choice', 'closed'].includes(o.mode) ? o.mode : 'closed';
    P.conns.forEach(c => { try { c.send({ t: 'state', s }); } catch (e) { /* gone */ } });
  }

  /* ---------- one API for the games ---------- */
  L.ensure = async () => {
    const m = await L.detect();
    if (m === 'p2p') return p2pEnsure();
    if (m !== 'server') throw new Error('none');
    if (L.room && L.room.token !== 'p2p') { const r = await fetch(url('/api/room/' + L.room.code + '/state'), { cache: 'no-store' }); if (r.ok) return L.room; }
    const r = await fetch(url('/api/room'), { method: 'POST' }); if (!r.ok) throw new Error('room');
    L.room = await r.json(); try { localStorage.setItem('party-pack-room', JSON.stringify(L.room)); } catch (e) { /* ok */ }
  };
  L.set = async o => { if (L.mode === 'p2p') return p2pSet(o); return fetch(url('/api/room/' + L.room.code + '/state'), { method: 'POST', headers: hdr(), body: JSON.stringify(o) }).then(r => r.json()); };
  L.state = async () => (L.mode === 'p2p' ? Object.assign({}, P.st, { count: P.resp.size }) : fetch(url('/api/room/' + L.room.code + '/state'), { cache: 'no-store' }).then(r => r.json()));
  L.results = async () => {
    if (L.manual) { const m = L.manual; L.manual = null; return { responses: m }; }
    if (L.mode === 'p2p') return { responses: [...P.resp.values()] };
    return fetch(url('/api/room/' + L.room.code + '/results'), { headers: hdr(), cache: 'no-store' }).then(r => r.json());
  };
  L.close = () => (L.mode ? L.set({ mode: 'closed' }) : Promise.resolve()).catch(() => { });
  L.joinUrl = async () => {
    if (L.mode === 'p2p') return new URL('join.html?c=' + L.room.code, location.href).href;
    let origin = L.base() || location.origin;
    if (/\/\/(localhost|127\.0\.0\.1|\[::1\])/.test(origin)) {                // phones can't reach "localhost": ask the server for its LAN address
      try { const i = await (await fetch(url('/api/info'))).json(); if (i.lan && i.lan.length) origin = i.lan[0]; } catch (e) { /* keep */ }
    }
    return origin + '/j/' + L.room.code;
  };
  L.qr = (el, text) => {
    const size = Math.round(Math.min(innerWidth, innerHeight * 1.78) * 0.17);
    el.innerHTML = '';
    try { new QRCode(el, { text, width: size, height: size, correctLevel: QRCode.CorrectLevel.M }); } catch (e) { el.textContent = text; }
  };
  L.fail = () => { PP.main('<div class="stage"><div class="big">📡 Lost the connection</div><div class="sub">Go back to the menu and try again, or use “Enter by hand”.</div></div>'); PP.foot('', {}); };
  L.every = (ms, fn) => { const iv = setInterval(fn, ms); PP.timers.push({ stop: () => clearInterval(iv) }); return iv; };

  /* ---------- hand entry (no phones needed) ---------- */
  L.manualEntry = (mode, question, choices, onClose, note) => {
    PP.stopTimers(); L.close();
    const intro = `<div class="question" style="font-size:calc(var(--u)*2.8)">${esc(question)}</div>${note ? `<div class="hint">${esc(note)}</div>` : ''}`;
    if (mode === 'text') {
      PP.main(`<div class="stage">${intro}<textarea id="mt" rows="10" style="width:100%;max-width:calc(var(--u)*70);font-size:calc(var(--u)*1.8)" placeholder="One answer per line (type what people shout out, or read from slips of paper)"></textarea></div>`);
      PP.foot('<button class="pri" id="mdone2">Show the board ▶</button>');
      PP.bind('mdone2', () => { L.manual = $('#mt').value.split('\n').map(s => s.trim()).filter(Boolean); onClose(); });
    } else {
      const cnt = choices.map(() => 0);
      PP.main(`<div class="stage">${intro}<div class="grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">${choices.map((c, i) => `<div class="tile" style="flex-direction:row;gap:.6em"><span style="flex:1;font-weight:700">${esc(c)}</span><button data-d="-1" data-i="${i}">−</button><b id="mc${i}" style="min-width:1.6em;text-align:center">0</b><button data-d="1" data-i="${i}">+</button></div>`).join('')}</div></div>`);
      document.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const i = +b.dataset.i; cnt[i] = Math.max(0, cnt[i] + +b.dataset.d); $('#mc' + i).textContent = cnt[i]; });
      PP.foot('<button class="pri" id="mdone2">Show the result ▶</button>');
      PP.bind('mdone2', () => { L.manual = cnt.flatMap((n, i) => Array(n).fill(i)); onClose(); });
    }
  };

  // "Scan the QR code and answer" screen with a live answer counter. onClose() is called by the footer button.
  L.collect = async (mode, question, choices, onClose, extra) => {
    PP.main('<div class="stage"><div class="chip">Opening the live link…</div></div>');
    try { await L.ensure(); await L.set({ mode, question, choices: choices || [] }); }
    catch (e) { return L.manualEntry(mode, question, choices || [], onClose, 'Phones can\'t connect here, so enter the answers by hand.'); }
    const join = await L.joinUrl();
    PP.main(`<div class="stage"><div class="question">${esc(question)}</div>
      <div class="join"><div class="qr" id="qr"></div><div style="text-align:left"><div class="hint">Scan the QR code, or open</div><div style="font-size:calc(var(--u)*2.1);font-weight:700;word-break:break-all">${esc(join)}</div><div class="hint" style="margin-top:.6em">Room code</div><div class="code">${L.room.code}</div>${L.mode === 'p2p' ? '<div class="hint">Keep this screen open: phones connect straight to it.</div>' : ''}</div></div>
      <div class="big" id="cnt">0 answered</div>${extra || ''}</div>`);
    L.qr($('#qr'), join);
    const tick = async () => { try { const s = await L.state(); const el = $('#cnt'); if (el) el.textContent = s.count + ' answered'; } catch (e) { /* offline blip */ } };
    L.every(1500, tick);
    PP.foot('<button id="byhand">✍ Enter by hand</button><button class="pri" id="stop">⏹ Close &amp; show results <kbd>Enter</kbd></button>');
    PP.bind('stop', onClose); PP.bind('byhand', () => L.manualEntry(mode, question, choices || [], onClose));
    PP.onKeys(e => { if (e.key === 'Enter') onClose(); });
  };
})();

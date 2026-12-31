/* Game 5 - Blind Karaoke: you play the tune (karaoke track) from your phone, the team sings the lyrics from memory. */
(function () {
  'use strict';
  const PP = window.PP, $ = PP.$, esc = PP.esc, S = PP.S;
  PP.registerGame({ id: 'karaoke', icon: '🎤', title: 'Blind Karaoke', desc: 'Pick a language, play the tune, the team sings along with no lyrics on screen.', turns: true, start });
  const LANGS = ['Hindi', 'Tamil', 'Kannada', 'Malayalam'];
  const label = s => `${s.t} — ${s.m}`;

  function start() {
    let song = null, lang = null, shown = true;
    const all = window.SONGS;
    let picks = PP.opt('karaokePicks', true);                 // true = only the starred songs
    const inPool = s => !picks || s.pick;
    const left = l => { const off = new Set(S.off['karaoke'] || []), used = (S.decks['karaoke'] || { used: [] }).used; return all.filter((s, i) => s.l === l && inPool(s) && !off.has(i) && !used.includes(i)).length; };

    function tiles() {
      song = null;
      PP.main(`${PP.turnChip()}<div class="stage"><div class="title">🎤 Pick a language for ${PP.tag(S.turn)}</div>
        <div class="grid" style="grid-template-columns:repeat(2,1fr);max-width:calc(var(--u)*80)">${LANGS.map(l => `<button class="tile" data-l="${l}" style="min-height:calc(var(--u)*14)"><span style="font-size:calc(var(--u)*3.6);font-weight:900">${l}</span><span class="hint">${left(l)} songs left</span></button>`).join('')}
        <button class="tile" data-l="any" style="grid-column:1/-1;min-height:calc(var(--u)*7)"><b style="font-size:calc(var(--u)*2.2)">🎲 Surprise me</b></button></div></div>`);
      PP.foot(`${PP.manageBtn('karaoke', all)}<button id="pk">${picks ? '⭐ My picks only' : '📚 All songs'}</button>`);
      PP.bindManage('karaoke', all, label, s => s.l, tiles);
      PP.bind('pk', () => { picks = !picks; PP.setOpt('karaokePicks', picks); tiles(); });
      document.querySelectorAll('.tile').forEach(b => b.onclick = () => draw(b.dataset.l));
      PP.onKeys(e => { const t = PP.digitTeam(e); if (t >= 0) PP.setTurn(t); });
    }
    function draw(l) {
      lang = l; song = null;
      const off = new Set(S.off['karaoke'] || []), dk = S.decks['karaoke'] = S.decks['karaoke'] || { used: [] };
      const ok = (s, i) => (l === 'any' || s.l === l) && inPool(s) && !off.has(i);
      let avail = all.map((s, i) => i).filter(i => ok(all[i], i) && !dk.used.includes(i));
      if (!avail.length) {                                   // this language is used up: allow its songs again
        dk.used = dk.used.filter(i => !ok(all[i], i));
        avail = all.map((s, i) => i).filter(i => ok(all[i], i));
      }
      if (avail.length) { const i = PP.pick(avail); dk.used.push(i); song = all[i]; PP.save(); }
      show();
    }
    function show() {
      if (!song) { PP.main('<div class="stage"><div class="title">No songs left for this language.</div></div>'); return PP.foot('<button id="bk">◀ Back</button>'), PP.bind('bk', tiles); }
      PP.main(`${PP.turnChip()}${PP.clockHTML('')}<div class="stage">
        <div class="chip">🎵 ${esc(song.l)} · no lyrics on screen · ${PP.tag(S.turn)} sings</div>
        <div class="word" style="font-size:${PP.fit(song.t, 11, 5)}px">${esc(song.t)}</div>
        <div class="sub">${esc(song.m)}</div>
        <div class="hint">Play the karaoke / instrumental track from your phone ▶</div></div>`);
      PP.foot(`<button id="tm">⏱ 60s</button><button class="go" id="r10">Nailed it +10</button><button id="r5">Decent +5</button><button id="r0">Oops +0</button><button id="rr">🔁 Another song</button><button class="pri" id="nx">Next team ▶ <kbd>N</kbd></button>`);
      PP.bind('tm', () => { PP.stopTimers(); PP.timer(60000, { onTick: l => PP.clockTick(l, 60000), beepFrom: 5 }); });
      PP.bind('r10', () => rate(10)); PP.bind('r5', () => rate(5)); PP.bind('r0', () => rate(0));
      PP.bind('rr', () => draw(lang)); PP.bind('nx', advance);
      PP.onKeys(e => { const k = e.key.toLowerCase(); if (k === 'n') advance(); else if (k === 'enter') rate(10); });
    }
    function rate(p) { if (p) { PP.addPts(S.turn, p); PP.beep(1040, 0.25); } advance(); }
    function advance() { PP.stopTimers(); PP.nextTurn(); tiles(); }
    tiles();
  }
})();

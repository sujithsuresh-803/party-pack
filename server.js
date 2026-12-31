// Party Pack live-link server (no dependencies).  Run:  node server.js   then open http://localhost:8787
// Serves the game AND the little API that Family Feud / Who's Most Likely To use.
// Phones on the same Wi-Fi / hotspot open http://<laptop-ip>:8787/j/<CODE> (the TV page shows a QR code for it).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const PORT = +process.env.PORT || 8787, ROOT = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

const rooms = new Map();                       // code -> {token, mode, question, choices, round, responses: Map(cid -> value), at}
const code4 = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c; do { c = Array.from({ length: 4 }, () => A[crypto.randomInt(A.length)]).join(''); } while (rooms.has(c)); return c; };
setInterval(() => { const cut = Date.now() - 12 * 3600e3; for (const [k, r] of rooms) if (r.at < cut) rooms.delete(k); }, 600e3).unref();

const lanUrls = () => Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => `http://${i.address}:${PORT}`);
const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
const body = req => new Promise(r => { let d = ''; req.on('data', c => { d += c; if (d.length > 20000) req.destroy(); }); req.on('end', () => { try { r(JSON.parse(d || '{}')); } catch (e) { r({}); } }); });
const pub = r => ({ mode: r.mode, question: r.question, choices: r.choices, round: r.round, count: r.responses.size });

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), p = u.pathname;
  if (req.method === 'OPTIONS') return send(res, 204, {});
  try {
    if (p === '/api/info') return send(res, 200, { lan: lanUrls(), port: PORT });
    if (p === '/api/room' && req.method === 'POST') {
      const code = code4(), token = crypto.randomBytes(8).toString('hex');
      rooms.set(code, { token, mode: 'closed', question: '', choices: [], round: 0, responses: new Map(), at: Date.now() });
      return send(res, 200, { code, token });
    }
    const m = p.match(/^\/api\/room\/([A-Za-z]{4})\/(state|submit|results)$/);
    if (m) {
      const r = rooms.get(m[1].toUpperCase()); if (!r) return send(res, 404, { error: 'no such room' });
      r.at = Date.now();
      const isHost = req.headers['x-token'] === r.token;
      if (m[2] === 'state' && req.method === 'GET') return send(res, 200, pub(r));
      if (m[2] === 'state' && req.method === 'POST') {
        if (!isHost) return send(res, 403, { error: 'not the host' });
        const b = await body(req);
        if (b.mode === 'text' || b.mode === 'choice') { r.round++; r.responses = new Map(); r.question = String(b.question || '').slice(0, 300); r.choices = Array.isArray(b.choices) ? b.choices.slice(0, 40).map(x => String(x).slice(0, 60)) : []; }
        r.mode = ['text', 'choice', 'closed'].includes(b.mode) ? b.mode : 'closed';
        return send(res, 200, pub(r));
      }
      if (m[2] === 'submit' && req.method === 'POST') {
        const b = await body(req);
        if (r.mode === 'closed') return send(res, 409, { error: 'closed' });
        if (b.round !== r.round) return send(res, 409, { error: 'stale', round: r.round });
        const cid = String(b.cid || '').slice(0, 40); if (!cid) return send(res, 400, { error: 'no cid' });
        if (r.mode === 'text') { const t = String(b.text || '').trim().slice(0, 80); if (!t) return send(res, 400, { error: 'empty' }); r.responses.set(cid, t); }
        else { const c = +b.choice; if (!(c >= 0 && c < r.choices.length)) return send(res, 400, { error: 'bad choice' }); r.responses.set(cid, c); }
        return send(res, 200, { ok: true, count: r.responses.size });
      }
      if (m[2] === 'results' && req.method === 'GET') {
        if (!isHost) return send(res, 403, { error: 'not the host' });
        return send(res, 200, Object.assign(pub(r), { responses: [...r.responses.values()] }));
      }
    }
    // static files + the join page
    let f = p === '/' ? '/index.html' : p;
    if (/^\/j(\/|$)/.test(f)) f = '/join.html';
    const file = path.normalize(path.join(ROOT, decodeURIComponent(f)));
    if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end('no'); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }); res.end(data);
    });
  } catch (e) { send(res, 500, { error: String(e) }); }
}).listen(PORT, '0.0.0.0', () => {
  console.log(`\n  Party Pack is running.\n  On the TV laptop open:  http://localhost:${PORT}`);
  const l = lanUrls(); if (l.length) console.log(`  Phones (same Wi-Fi / hotspot) use:  ${l.join('   or   ')}   (the QR code in the game does this for you)\n`);
});

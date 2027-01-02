#!/usr/bin/env node
/* Ụlọ home server: the engine that runs in the house.
   It serves the app, finds devices on the home network, sends them commands
   and reads back their state. No cloud and no internet needed.
   Run:  node server/home-server.js        (no npm install required) */
'use strict';
var http = require('http');
var fs = require('fs');
var os = require('os');
var path = require('path');
var crypto = require('crypto');
var D = require('./drivers');

var ROOT = path.join(__dirname, '..');
var TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
var GUARDED = ['lock', 'gate'];
var KINDS = ['switch', 'light', 'fan', 'ac', 'tv', 'socket', 'pump', 'fridge', 'lock', 'gate'];

/* Only addresses inside a home network may be contacted. */
function isHomeAddress(a) {
  var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(:\d{1,5})?$/.exec(String(a));
  if (!m) return false;
  var p = [+m[1], +m[2], +m[3], +m[4]];
  if (p.some(function (n) { return n > 255; })) return false;
  return p[0] === 10 || p[0] === 127 || (p[0] === 192 && p[1] === 168) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31);
}
/* Every address on the same /24 as this computer. */
function neighbours(ifaces) {
  var out = [];
  Object.keys(ifaces).forEach(function (n) {
    ifaces[n].forEach(function (i) {
      if ((i.family !== 'IPv4' && i.family !== 4) || i.internal || !isHomeAddress(i.address)) return;
      var base = i.address.split('.').slice(0, 3).join('.');
      for (var h = 1; h < 255; h++) { var a = base + '.' + h; if (a !== i.address && out.indexOf(a) === -1) out.push(a); }
    });
  });
  return out;
}
function newCode() {
  var chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', out = '';
  for (var i = 0; i < 8; i++) out += chars[crypto.randomInt(chars.length)];
  return out;
}
function tidy(code) { return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

function createServer(options) {
  var opt = options || {};
  var file = opt.data || path.join(os.homedir(), '.ulo-server.json');
  var saved = {};
  try { saved = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {
    if (e.code !== 'ENOENT') throw new Error('Cannot read ' + file + ': ' + e.message);
  }
  var code = saved.code || newCode();
  var devices = new Map();
  (saved.devices || []).forEach(function (d) {
    if (D.DRIVERS[d.type] && isHomeAddress(d.address)) devices.set(d.id, { id: d.id, type: d.type, address: d.address, name: d.name, kind: d.kind, on: false, online: false, seq: 0 });
  });
  function save() {
    fs.writeFileSync(file, JSON.stringify({ code: code, devices: Array.from(devices.values()).map(function (d) {
      return { id: d.id, type: d.type, address: d.address, name: d.name, kind: d.kind };
    }) }, null, 2), { mode: 0o600 });
  }
  save();

  function view(d) { return { id: d.id, name: d.name, kind: d.kind, type: d.type, address: d.address, on: d.on, online: d.online }; }
  function list() { return Array.from(devices.values()).map(view); }

  function adopt(found) {
    var d = devices.get(found.uid);
    if (d) { d.address = found.address; d.type = found.type; return d; }   // a router gave it a new address
    d = { id: found.uid, type: found.type, address: found.address, name: String(found.name).slice(0, 40), kind: 'switch', on: false, online: false, seq: 0 };
    devices.set(d.id, d);
    return d;
  }
  async function refresh(d) {
    var seq = d.seq;
    try {
      var on = await D.DRIVERS[d.type].get(d.address);
      if (seq === d.seq) { d.on = on; d.online = true; }   // ignore a reading older than the last command
    } catch (e) { if (seq === d.seq) d.online = false; }
  }
  var polling = false;
  async function poll() {
    if (polling) return;
    polling = true;
    try { await Promise.all(Array.from(devices.values()).map(refresh)); } finally { polling = false; }
  }

  var scanning = null;
  function scan() {
    if (scanning) return scanning;
    var queue = (opt.hosts ? opt.hosts() : neighbours(os.networkInterfaces())).slice();
    var notes = [];
    async function worker() {
      while (queue.length) {
        var found = await D.identify(queue.shift(), opt.probeTimeout || 1200);
        if (!found) continue;
        if (found.locked) notes.push(found.locked); else await refresh(adopt(found));
      }
    }
    var workers = [];
    for (var i = 0; i < 40; i++) workers.push(worker());
    scanning = Promise.all(workers).then(function () { save(); return { devices: list(), notes: notes }; })
      .finally(function () { scanning = null; });
    return scanning;
  }

  var failures = new Map();   // address -> {n, until}: slows down guessing the code
  function authorised(req) {
    var who = req.socket.remoteAddress, f = failures.get(who);
    if (f && f.n >= 10 && Date.now() < f.until) return 429;
    var given = Buffer.from(tidy(String(req.headers.authorization || '').replace(/^Bearer /, '')));
    var real = Buffer.from(code);
    if (given.length === real.length && crypto.timingSafeEqual(given, real)) { failures.delete(who); return 200; }
    if (given.length) failures.set(who, { n: f && Date.now() < f.until ? f.n + 1 : 1, until: Date.now() + 60000 });
    return 401;
  }

  function send(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(JSON.stringify(body));
  }
  function readBody(req) {
    return new Promise(function (resolve, reject) {
      var s = '';
      req.on('data', function (c) { s += c; if (s.length > 4096) { reject(new Error('too big')); req.destroy(); } });
      req.on('end', function () {
        try { var j = s ? JSON.parse(s) : {}; resolve(j && typeof j === 'object' ? j : {}); } catch (e) { reject(e); }
      });
      req.on('error', reject);
    });
  }

  async function api(req, res, route) {
    if (route === '/api/hello' && req.method === 'GET') return send(res, 200, { ulo: 'home-server', version: 1 });
    var auth = authorised(req);
    if (auth !== 200) return send(res, auth, { error: auth === 429 ? 'Too many wrong codes. Wait a minute.' : 'Wrong pairing code.' });
    if (route === '/api/devices' && req.method === 'GET') return send(res, 200, { devices: list() });
    var body = {};
    if (req.method !== 'GET') {
      // A web page elsewhere cannot send this type without permission, which is never given.
      if (String(req.headers['content-type'] || '').indexOf('application/json') !== 0) return send(res, 415, { error: 'Send JSON.' });
      try { body = await readBody(req); } catch (e) { return send(res, 400, { error: 'Bad request.' }); }
    }
    if (route === '/api/scan' && req.method === 'POST') return send(res, 200, await scan());
    if (route === '/api/devices' && req.method === 'POST') {
      var address = String(body.address || '').trim();
      if (!isHomeAddress(address)) return send(res, 400, { error: 'Type a home network address, for example 192.168.1.42.' });
      var found = await D.identify(address, 2500);
      if (!found || found.locked) return send(res, 404, { error: found ? found.locked : 'No supported device answered at ' + address + '.' });
      var added = adopt(found); await refresh(added); save();
      return send(res, 200, { device: view(added) });
    }
    var m = /^\/api\/devices\/([\w.-]+)$/.exec(route), d = m && devices.get(m[1]);
    if (!d) return send(res, 404, { error: 'No such device.' });
    if (req.method === 'DELETE') { devices.delete(d.id); save(); return send(res, 200, { ok: true }); }
    if (req.method === 'PUT') {
      if (KINDS.indexOf(body.kind) !== -1) d.kind = body.kind;
      if (typeof body.name === 'string' && body.name.trim()) d.name = body.name.trim().slice(0, 40);
      save(); return send(res, 200, { device: view(d) });
    }
    if (req.method === 'POST') {
      if (typeof body.on !== 'boolean') return send(res, 400, { error: 'Say on true or false.' });
      // For a lock or gate, "off" means open. That always needs a person to confirm.
      if (GUARDED.indexOf(d.kind) !== -1 && !body.on && body.confirm !== true) return send(res, 403, { error: 'Opening ' + d.name + ' needs confirmation.' });
      d.seq++;
      try { d.on = await D.DRIVERS[d.type].set(d.address, body.on); d.online = true; } catch (e) {
        d.online = false; return send(res, 502, { error: d.name + ' did not answer.' });
      }
      d.seq++;
      return send(res, d.on === body.on ? 200 : 502, d.on === body.on ? { device: view(d) } : { error: d.name + ' did not change.' });
    }
    return send(res, 405, { error: 'Not allowed.' });
  }

  /* The app itself, so a laptop or tablet can open it from this server. */
  function page(req, res, route) {
    if (route === '/') { res.writeHead(302, { Location: '/app.html' }); return res.end(); }
    var ok = /^\/(app\.html|index\.html|sw\.js|manifest\.webmanifest|assets\/[\w./-]+)$/.test(route) && route.indexOf('..') === -1;
    if (!ok || (req.method !== 'GET' && req.method !== 'HEAD')) { res.writeHead(404); return res.end('Not found'); }
    fs.readFile(path.join(ROOT, route), function (err, data) {
      if (err) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(route)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
      res.end(req.method === 'HEAD' ? undefined : data);
    });
  }

  var server = http.createServer(function (req, res) {
    var route = String(req.url).split('?')[0];
    if (route.indexOf('/api/') !== 0) return page(req, res, route);
    api(req, res, route).catch(function (e) { console.error(e); if (!res.headersSent) send(res, 500, { error: 'Server error.' }); });
  });
  var timer = setInterval(poll, opt.pollMs || 3000);
  server.on('close', function () { clearInterval(timer); });
  poll();
  return { server: server, code: code, poll: poll, scan: scan };
}

module.exports = { createServer: createServer, isHomeAddress: isHomeAddress, neighbours: neighbours };

if (require.main === module) {
  var port = +process.env.PORT || 8321;
  var hub = createServer({ data: process.env.ULO_DATA });
  hub.server.listen(port, '0.0.0.0', function () {
    var ips = [];
    Object.values(os.networkInterfaces()).forEach(function (l) {
      l.forEach(function (i) { if ((i.family === 'IPv4' || i.family === 4) && !i.internal && isHomeAddress(i.address)) ips.push(i.address); });
    });
    console.log('\nỤlọ home server is running. It does not need the internet.\n');
    console.log('  In the app: Settings > Home server');
    ips.forEach(function (ip) { console.log('  Address:      http://' + ip + ':' + port); });
    if (!ips.length) console.log('  No home network found. Connect this computer to your Wi-Fi router.');
    console.log('  Pairing code: ' + hub.code.slice(0, 4) + '-' + hub.code.slice(4) + '\n');
  });
}

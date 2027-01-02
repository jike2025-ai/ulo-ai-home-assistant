/* The home server against stand-in devices on this computer. */
const assert = require('assert');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const nodeCrypto = require('crypto');
const S = require('../server/home-server.js');

let count = 0;
const ok = (v, msg) => { assert.ok(v, msg); count++; };
const listen = (server) => new Promise((r) => server.listen(0, '127.0.0.1', () => r('127.0.0.1:' + server.address().port)));

function fake(kind) {
  const dev = { on: false };
  dev.server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), q = u.searchParams;
    const send = (j) => { res.end(JSON.stringify(j)); };
    if (kind === 'shelly2') {
      if (u.pathname === '/shelly') return send({ id: 'shellyplus1-aa', mac: 'AA11', gen: 2, auth_en: false });
      if (u.pathname === '/rpc/Switch.GetStatus') return send({ output: dev.on });
      if (u.pathname === '/rpc/Switch.Set') { dev.on = q.get('on') === 'true'; return send({ was_on: !dev.on }); }
    }
    if (kind === 'shelly1') {
      if (u.pathname === '/shelly') return send({ type: 'SHSW-1', mac: 'BB22', auth: false });
      if (u.pathname === '/relay/0') { if (q.get('turn')) dev.on = q.get('turn') === 'on'; return send({ ison: dev.on }); }
    }
    if (kind === 'tasmota' && u.pathname === '/cm') {
      const c = q.get('cmnd');
      if (c === 'Status 0') return send({ Status: { DeviceName: 'Kitchen plug', FriendlyName: ['Plug'] }, StatusNET: { Mac: 'CC:33' } });
      if (c === 'Power On') dev.on = true;
      if (c === 'Power Off') dev.on = false;
      return send({ POWER: dev.on ? 'ON' : 'OFF' });
    }
    if (kind === 'ulo') {
      if (u.pathname === '/ulo/set') dev.on = q.get('on') === '1';
      if (u.pathname.startsWith('/ulo')) return send({ ulo: 1, id: 'dd44', name: 'Ulo switch', on: dev.on });
    }
    res.statusCode = 404; res.end('no');
  });
  return dev;
}

(async () => {
  ok(S.isHomeAddress('192.168.1.5') && S.isHomeAddress('10.0.0.2:80') && S.isHomeAddress('172.20.1.1'), 'home addresses');
  ['8.8.8.8', '172.32.0.1', 'example.com', '192.168.1.999', '192.168.1.1/x'].forEach((a) => ok(!S.isHomeAddress(a), 'rejects ' + a));
  ok(S.neighbours({ wlan: [{ family: 'IPv4', internal: false, address: '192.168.1.10' }] }).length === 253, 'scans the local /24');

  const kinds = ['shelly2', 'shelly1', 'tasmota', 'ulo'];
  const fakes = kinds.map(fake);
  const addresses = await Promise.all(fakes.map((f) => listen(f.server)));
  const data = path.join(os.tmpdir(), 'ulo-test-' + process.pid + '.json');
  fs.rmSync(data, { force: true });
  const hub = S.createServer({ data, hosts: () => addresses.concat('127.0.0.1:1'), pollMs: 60000 });
  const base = 'http://' + await listen(hub.server);
  const call = async (method, route, body, code = hub.code, type = 'application/json') => {
    const res = await fetch(base + route, { method, headers: { Authorization: 'Bearer ' + code, 'Content-Type': type }, body: body && JSON.stringify(body) });
    return { status: res.status, body: await res.json().catch(() => null), headers: res.headers };
  };

  ok((await call('GET', '/api/hello', null, '')).body.ulo === 'home-server', 'hello needs no code');
  ok((await call('GET', '/api/devices', null, '')).status === 401, 'devices need the code');
  ok((await call('GET', '/api/devices', null, 'WRONGONE')).status === 401, 'wrong code');
  ok((await call('POST', '/api/scan', {}, hub.code, 'text/plain')).status === 415, 'only JSON writes');

  const found = (await call('POST', '/api/scan', {})).body.devices;
  ok(found.length === 4, 'discovers all four kinds, found ' + found.length);
  for (let i = 0; i < kinds.length; i++) {
    const d = found.find((x) => x.type === kinds[i]);
    const on = await call('POST', '/api/devices/' + d.id, { on: true });
    ok(on.status === 200 && on.body.device.on && fakes[i].on, kinds[i] + ' switches on');
    const off = await call('POST', '/api/devices/' + d.id, { on: false });
    ok(off.status === 200 && fakes[i].on === false, kinds[i] + ' switches off');
  }
  const first = found.find((x) => x.type === 'shelly2');
  fakes[0].on = true; await hub.poll();
  ok((await call('GET', '/api/devices')).body.devices.find((x) => x.id === first.id).on, 'device talks back: wall switch is seen');

  await call('PUT', '/api/devices/' + first.id, { kind: 'gate' });
  ok((await call('POST', '/api/devices/' + first.id, { on: false })).status === 403 && fakes[0].on, 'gate does not open unconfirmed');
  ok((await call('POST', '/api/devices/' + first.id, { on: false, confirm: true })).status === 200 && !fakes[0].on, 'gate opens when confirmed');

  ok((await call('POST', '/api/devices', { address: '8.8.8.8' })).status === 400, 'no internet addresses');
  ok((await call('POST', '/api/devices', { address: addresses[3] })).status === 200, 'add by address');
  fakes[3].server.close(); fakes[3].server.closeAllConnections(); await hub.poll();
  ok((await call('GET', '/api/devices')).body.devices.find((x) => x.type === 'ulo').online === false, 'notices a dead device');
  ok((await call('POST', '/api/devices/ulo-dd44', { on: true })).status === 502, 'reports a failed command');

  const saved = JSON.parse(fs.readFileSync(data, 'utf8'));
  ok(saved.code === hub.code && saved.devices.length === 4, 'remembers code and devices');
  ok((await fetch(base + '/app.html')).status === 200, 'serves the app');
  for (const bad of ['/package.json', '/server/home-server.js', '/assets/../package.json', '/assets/%2e%2e/package.json']) {
    ok((await fetch(base + bad)).status === 404, 'does not serve ' + bad);
  }
  for (let i = 0; i < 11; i++) await call('GET', '/api/devices', null, 'NOPENOPE');
  ok((await call('GET', '/api/devices', null, 'NOPENOPE')).status === 429, 'slows down guessing');

  // Password hashing over plain http gives the same hash as the built-in one.
  const window = { TextEncoder, Uint8Array, DataView };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../assets/js/accounts.js'), 'utf8'), { window, self: window, globalThis: window, TextEncoder, Uint8Array, DataView });
  const A = window.UloAccounts;
  for (const pw of ['Lamp12345', 'x'.repeat(90), 'Ọkụ 2027']) {
    const salt = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
    const want = nodeCrypto.pbkdf2Sync(pw, Buffer.from(salt, 'hex'), 1000, 32, 'sha256').toString('hex');
    ok(await A.hashPassword(pw, salt, 1000) === want, 'fallback hash matches for ' + pw.slice(0, 12));
  }

  hub.server.close(); hub.server.closeAllConnections();
  fakes.slice(0, 3).forEach((f) => { f.server.close(); f.server.closeAllConnections(); });
  fs.rmSync(data, { force: true });
  console.log('home-server.test.js: ' + count + ' checks passed');
})().catch((e) => { console.error(e); process.exit(1); });

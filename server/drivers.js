/* How the Ụlọ home server talks to each kind of device. Plain HTTP on the
   home network only; nothing here touches the internet. */
'use strict';
var http = require('http');

function getJson(address, path, timeout) {
  return new Promise(function (resolve, reject) {
    var req = http.get('http://' + address + path, { timeout: timeout || 2500, agent: false }, function (res) {
      var body = '';
      res.setEncoding('utf8');
      res.on('data', function (c) { body += c; if (body.length > 65536) req.destroy(new Error('too big')); });
      res.on('end', function () {
        if (res.statusCode !== 200) return reject(new Error('HTTP ' + res.statusCode));
        try { resolve(JSON.parse(body)); } catch (e) { reject(new Error('not JSON')); }
      });
    });
    var timer = setTimeout(function () { req.destroy(new Error('timeout')); }, timeout || 2500);
    req.on('timeout', function () { req.destroy(new Error('timeout')); });
    req.on('error', reject);
    req.on('close', function () { clearTimeout(timer); });
  });
}
function must(v) { if (typeof v !== 'boolean') throw new Error('unexpected reply'); return v; }
function power(j) {
  var v = j.POWER !== undefined ? j.POWER : j.POWER1;
  if (v !== 'ON' && v !== 'OFF') throw new Error('unexpected reply');
  return v === 'ON';
}

/* Each driver: probe(address) -> {uid,name} or null; get -> on; set -> on.
   Only the first relay of a multi-channel device is used. */
var DRIVERS = {
  /* Shelly Gen2 and newer (RPC). */
  shelly2: {
    probe: async function (a, t) {
      var j = await getJson(a, '/shelly', t);
      if (!(j.gen >= 2) || !j.mac) return null;
      if (j.auth_en) return { locked: 'Shelly at ' + a + ' has a password. Switch it off on the device to use it.' };
      await getJson(a, '/rpc/Switch.GetStatus?id=0', t);
      return { uid: 'shelly-' + j.mac, name: j.name || j.id };
    },
    get: async function (a) { return must((await getJson(a, '/rpc/Switch.GetStatus?id=0')).output); },
    set: async function (a, on) { await getJson(a, '/rpc/Switch.Set?id=0&on=' + !!on); return this.get(a); }
  },
  /* Shelly Gen1. */
  shelly1: {
    probe: async function (a, t) {
      var j = await getJson(a, '/shelly', t);
      if (j.gen || !j.type || !j.mac) return null;
      if (j.auth) return { locked: 'Shelly at ' + a + ' has a password. Switch it off on the device to use it.' };
      await getJson(a, '/relay/0', t);
      return { uid: 'shelly-' + j.mac, name: j.type + ' ' + String(j.mac).slice(-4) };
    },
    get: async function (a) { return must((await getJson(a, '/relay/0')).ison); },
    set: async function (a, on) { return must((await getJson(a, '/relay/0?turn=' + (on ? 'on' : 'off'))).ison); }
  },
  /* Tasmota firmware (many Sonoff and generic Wi-Fi plugs). */
  tasmota: {
    probe: async function (a, t) {
      var j = await getJson(a, '/cm?cmnd=Status%200', t);
      if (!j.Status || !j.StatusNET || !j.StatusNET.Mac) return null;
      var names = [].concat(j.Status.FriendlyName || []);
      return { uid: 'tasmota-' + String(j.StatusNET.Mac).replace(/:/g, ''), name: j.Status.DeviceName || names[0] || 'Tasmota' };
    },
    get: async function (a) { return power(await getJson(a, '/cm?cmnd=Power')); },
    set: async function (a, on) { return power(await getJson(a, '/cm?cmnd=Power%20' + (on ? 'On' : 'Off'))); }
  },
  /* Ụlọ's own hardware: the small protocol in docs/LOCAL_SERVER.md. */
  ulo: {
    probe: async function (a, t) {
      var j = await getJson(a, '/ulo', t);
      return j.ulo === 1 && j.id ? { uid: 'ulo-' + j.id, name: j.name || j.id } : null;
    },
    get: async function (a) { return must((await getJson(a, '/ulo')).on); },
    set: async function (a, on) { return must((await getJson(a, '/ulo/set?on=' + (on ? 1 : 0))).on); }
  }
};

/* Ask one address what it is. */
async function identify(address, timeout) {
  var types = Object.keys(DRIVERS);
  for (var i = 0; i < types.length; i++) {
    try {
      var found = await DRIVERS[types[i]].probe(address, timeout);
      if (found) return Object.assign({ type: types[i], address: address }, found);
    } catch (e) {
      // Nothing is listening there: no point trying the other kinds.
      if (/timeout|ECONNREFUSED|EHOSTUNREACH|ENETUNREACH|EHOSTDOWN/.test(e.code || e.message)) return null;
    }
  }
  return null;
}

module.exports = { DRIVERS: DRIVERS, identify: identify, getJson: getJson };

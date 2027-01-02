/* Ụlọ Local Hub — on-premise home server engine (simulated).
   The Ụlọ Bridge IS the server: it lives in the house, discovers devices
   on the home network and talks to them point-to-point. No cloud, no
   internet round-trip: command goes hub -> device, acknowledgement comes
   device -> hub, both inside the house. Works when NEPA/internet is down
   (hub + router on inverter/UPS). Pure logic, testable in Node; the
   browser panel in app.html is a simulation of the real Bridge. */
(function (global) {
  'use strict';

  var PROTOCOLS = {
    wifi_lan: { label: 'Wi-Fi LAN', discovery: 'mDNS/SSDP', ack: true,
      note: 'Direct TCP/UDP to the device on the home network. No vendor cloud.' },
    zigbee: { label: 'Zigbee', discovery: 'Zigbee permit-join', ack: true,
      note: 'Mesh radio via the Bridge coordinator dongle. No Wi-Fi needed.' },
    matter: { label: 'Matter / Thread', discovery: 'Matter commissioning (mDNS)', ack: true,
      note: 'Local Matter controller on the Bridge; Thread border router built in.' },
    rf433: { label: 'RF 433MHz', discovery: 'RF learn (clone remote)', ack: false,
      note: 'One-way blast like the original remote; state is assumed, not confirmed.' },
    ir: { label: 'Infrared', discovery: 'IR learn (38kHz)', ack: false,
      note: 'One-way blast at TV/AC; state is assumed, not confirmed.' },
    ble: { label: 'Bluetooth LE', discovery: 'BLE scan', ack: true,
      note: 'Short-range direct link for locks/sensors near the Bridge.' }
  };
  var UNSAFE = ['unlock_gate', 'unlock_door', 'open_gate', 'disarm_alarm'];
  var DISCOVERY_METHODS = ['mdns', 'ssdp', 'zigbee_join', 'matter_commission', 'rf_learn', 'ir_learn', 'ble_scan'];

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function slug(s) {
    return String(s || 'device').toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'device';
  }

  /* Simulated devices a Nigerian home might already own. Addresses are
     private LAN IPs / radio ids — nothing here leaves the house. */
  var SEED_DEVICES = [
    { id: 'parlour-light', name: 'Parlour light', room: 'Parlour', protocol: 'zigbee',
      address: 'zigbee:0x8f3a', kind: 'light', state: { on: true } },
    { id: 'parlour-switch', name: 'Parlour wall switch', room: 'Parlour', protocol: 'wifi_lan',
      address: '192.168.1.42', kind: 'switch', state: { on: false } },
    { id: 'bedroom-fan', name: 'Bedroom fan', room: 'Bedroom', protocol: 'rf433',
      address: 'rf:433.92MHz code A', kind: 'fan', state: { on: false, speed: 0 } },
    { id: 'parlour-tv', name: 'Parlour TV', room: 'Parlour', protocol: 'ir',
      address: 'ir:38kHz learned', kind: 'tv', state: { on: false } },
    { id: 'kitchen-plug', name: 'Kitchen smart plug', room: 'Kitchen', protocol: 'matter',
      address: 'matter:node-7', kind: 'plug', state: { on: true, watts: 118 } },
    { id: 'gate-sensor', name: 'Gate contact sensor', room: 'Compound', protocol: 'zigbee',
      address: 'zigbee:0x41c2', kind: 'sensor', state: { open: false } }
  ];

  function createHub(opts) {
    opts = opts || {};
    var hub = {
      name: opts.name || 'Ụlọ Bridge (home server)',
      hostname: opts.hostname || 'ulo.local',
      lanIp: opts.lanIp || '192.168.1.10',
      internet: opts.internet !== false,   // WAN up/down — irrelevant to local control
      lanUp: true,                          // home network itself
      power: opts.power || 'nepa',          // nepa | inverter | generator
      devices: {}, order: [], queue: [], log: [], seq: 0
    };
    (opts.devices || SEED_DEVICES).forEach(function (d) { registerDevice(hub, d); });
    log(hub, 'hub', hub.name + ' online at ' + hub.hostname + ' (' + hub.lanIp + ') — local control ready, internet not required');
    return hub;
  }

  function log(hub, type, text) {
    hub.log.push({ seq: ++hub.seq, type: type, text: text });
    if (hub.log.length > 80) hub.log.shift();
  }

  function registerDevice(hub, d) {
    d = d || {};
    var protocol = PROTOCOLS[d.protocol] ? d.protocol : 'wifi_lan';
    var id = slug(d.id || d.name);
    if (hub.devices[id]) id = id + '-' + (++hub.seq);
    var dev = {
      id: id, name: d.name || id, room: d.room || 'Home', protocol: protocol,
      address: d.address || '192.168.1.' + (50 + hub.order.length),
      kind: d.kind || 'switch', online: d.online !== false,
      state: clone(d.state || { on: false }),
      discoveredVia: PROTOCOLS[protocol].discovery
    };
    hub.devices[id] = dev; hub.order.push(id);
    log(hub, 'discovery', 'Found ' + dev.name + ' via ' + dev.discoveredVia + ' at ' + dev.address + ' (' + PROTOCOLS[protocol].label + ')');
    return dev;
  }

  /* Simulated LAN discovery sweep: mDNS + SSDP on Wi-Fi, permit-join on
     Zigbee, commissioning for Matter, learn mode for RF/IR. Returns the
     registry — in the real Bridge these are actual network broadcasts,
     all inside the house. */
  function discover(hub, candidates) {
    var found = [];
    (candidates || []).forEach(function (c) {
      if (hub.devices[slug(c.id || c.name)]) return;
      found.push(registerDevice(hub, c));
    });
    log(hub, 'discovery', 'Discovery sweep complete (mDNS/SSDP/Zigbee/Matter/RF/IR learn): ' +
      hub.order.length + ' device(s) registered locally');
    return found;
  }

  function setInternet(hub, up) {
    hub.internet = !!up;
    log(hub, 'hub', up ? 'Internet is back — local control unchanged'
      : 'Internet down — Ụlọ keeps working: commands stay inside the house');
    return hubStatus(hub);
  }
  function setLan(hub, up) {
    hub.lanUp = !!up;
    log(hub, 'hub', up ? 'Home network back — flushing queued commands'
      : 'Home network down — commands will queue on the Bridge');
    return up ? flushQueue(hub) : [];
  }
  function setPower(hub, source) {
    hub.power = source;
    log(hub, 'hub', 'Power source: ' + source + ' — Bridge stays up on inverter/UPS');
    return hubStatus(hub);
  }

  /* Direct point-to-point command: hub -> device, ack device -> hub.
     Never routed through the internet, so hub.internet is not consulted.
     RF/IR are one-way: sent, but honestly reported as unconfirmed. */
  function sendCommand(hub, deviceId, command, value) {
    var dev = hub.devices[deviceId];
    if (!dev) return { ok: false, error: 'unknown_device', deviceId: deviceId };
    if (UNSAFE.indexOf(command) !== -1) {
      log(hub, 'safety', 'Blocked ' + command + ' for ' + dev.name + ' — gates/locks/alarm need explicit authenticated confirmation');
      return { ok: false, error: 'unsafe_blocked', deviceId: deviceId, command: command };
    }
    if (!hub.lanUp || !dev.online) {
      var queued = { deviceId: deviceId, command: command, value: value, queuedAtSeq: hub.seq + 1 };
      hub.queue.push(queued);
      log(hub, 'queue', 'Queued ' + command + ' for ' + dev.name + ' (' + (!hub.lanUp ? 'home network down' : 'device offline') + ') — will send when reachable');
      return { ok: true, queued: true, deviceId: deviceId, command: command, queueLength: hub.queue.length };
    }
    return deliver(hub, dev, command, value);
  }

  function deliver(hub, dev, command, value) {
    if (command === 'toggle') dev.state.on = !dev.state.on;
    else if (command === 'on' || command === 'off') dev.state.on = command === 'on';
    else if (command === 'set') dev.state = Object.assign({}, dev.state, value || {});
    else dev.state[command] = value === undefined ? true : value;
    var ack = PROTOCOLS[dev.protocol].ack;
    var ms = dev.protocol === 'wifi_lan' || dev.protocol === 'matter' ? 12
      : dev.protocol === 'zigbee' ? 38 : dev.protocol === 'ble' ? 55 : 90;
    log(hub, 'command', hub.hostname + ' -> ' + dev.name + ' [' + PROTOCOLS[dev.protocol].label + ' ' + dev.address + '] ' +
      command + (ack ? ' · ack received in ~' + ms + 'ms (local)' : ' · sent one-way, state assumed (no ack on ' + PROTOCOLS[dev.protocol].label + ')'));
    return { ok: true, queued: false, deviceId: dev.id, command: command,
      ack: ack, confirmed: ack, latencyMs: ms, via: 'local', internetUsed: false,
      state: clone(dev.state) };
  }

  function flushQueue(hub) {
    var results = [], pending = [];
    hub.queue.forEach(function (q) {
      var dev = hub.devices[q.deviceId];
      if (hub.lanUp && dev && dev.online) results.push(deliver(hub, dev, q.command, q.value));
      else pending.push(q);
    });
    hub.queue = pending;
    if (results.length) log(hub, 'queue', 'Flushed ' + results.length + ' queued command(s) locally');
    return results;
  }

  function setDeviceOnline(hub, deviceId, online) {
    var dev = hub.devices[deviceId];
    if (!dev) return null;
    dev.online = !!online;
    log(hub, 'device', dev.name + (online ? ' back on the home network' : ' went offline'));
    if (online) flushQueue(hub);
    return dev;
  }

  function hubStatus(hub) {
    var online = hub.order.filter(function (id) { return hub.devices[id].online; }).length;
    return {
      name: hub.name, hostname: hub.hostname, lanIp: hub.lanIp,
      internet: hub.internet, lanUp: hub.lanUp, power: hub.power,
      localControl: hub.lanUp,            // true even with internet down
      cloudRequired: false,
      devicesTotal: hub.order.length, devicesOnline: online,
      queued: hub.queue.length,
      summary: hub.lanUp
        ? 'Local server running in your house — ' + online + '/' + hub.order.length +
          ' devices reachable directly' + (hub.internet ? '' : ' (internet down, no problem)')
        : 'Home network down — commands queue on the Bridge'
    };
  }

  var api = {
    PROTOCOLS: PROTOCOLS, DISCOVERY_METHODS: DISCOVERY_METHODS, SEED_DEVICES: SEED_DEVICES,
    createHub: createHub, registerDevice: registerDevice, discover: discover,
    sendCommand: sendCommand, flushQueue: flushQueue,
    setInternet: setInternet, setLan: setLan, setPower: setPower,
    setDeviceOnline: setDeviceOnline, hubStatus: hubStatus
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.UloLocalHub = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* Browser panel (simulation): renders hub status + direct device control. */
(function () {
  if (typeof document === 'undefined' || !window.UloLocalHub) return;
  document.addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('localHubPanel');
    if (!root) return;
    var H = window.UloLocalHub, hub = H.createHub({});
    function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
    function render() {
      root.textContent = '';
      var st = H.hubStatus(hub);
      var head = el('div', 'hub-head');
      head.appendChild(el('strong', '', st.name));
      head.appendChild(el('span', 'hub-badge' + (st.localControl ? ' on' : ''), st.localControl ? 'LOCAL · ONLINE' : 'LAN DOWN'));
      root.appendChild(head);
      root.appendChild(el('p', 'hint', st.summary + ' · ' + st.hostname + ' (' + st.lanIp + ') · power: ' + st.power +
        ' · internet: ' + (st.internet ? 'up' : 'DOWN — still working') + ' · queued: ' + st.queued));
      var toggles = el('div', 'chips');
      [['internet', st.internet ? 'Simulate internet down' : 'Internet back'],
       ['lan', st.lanUp ? 'Simulate home network down' : 'Home network back'],
       ['power', st.power === 'nepa' ? 'NEPA don go (inverter)' : 'NEPA don come']].forEach(function (t) {
        var b = el('button', '', t[1]); b.type = 'button';
        b.addEventListener('click', function () {
          if (t[0] === 'internet') H.setInternet(hub, !hub.internet);
          if (t[0] === 'lan') H.setLan(hub, !hub.lanUp);
          if (t[0] === 'power') H.setPower(hub, hub.power === 'nepa' ? 'inverter' : 'nepa');
          render();
        });
        toggles.appendChild(b);
      });
      root.appendChild(toggles);
      var list = el('div', 'hub-devices');
      hub.order.forEach(function (id) {
        var d = hub.devices[id];
        var row = el('button', 'hub-device' + (d.state.on ? ' on' : ''));
        row.type = 'button';
        row.appendChild(el('strong', '', d.name));
        row.appendChild(el('small', '', d.room + ' · ' + H.PROTOCOLS[d.protocol].label + ' · ' + d.address +
          ' · ' + (d.online ? (d.state.on ? 'ON' : 'OFF') : 'offline')));
        row.addEventListener('click', function () { H.sendCommand(hub, id, 'toggle'); render(); });
        list.appendChild(row);
      });
      root.appendChild(list);
      var logEl = el('ul', 'events hub-log');
      hub.log.slice(-6).reverse().forEach(function (l) { logEl.appendChild(el('li', '', l.text)); });
      root.appendChild(logEl);
    }
    render();
  });
})();

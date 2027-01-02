/* Local on-premise hub tests. Run: node tests/local-hub.test.js */
'use strict';
const assert = require('assert');
const H = require('../assets/js/local-hub.js');
let n = 0;
function ok(cond, msg) { assert.ok(cond, msg); n++; }

// Registry + discovery
const hub = H.createHub({});
ok(H.hubStatus(hub).devicesTotal === 6, 'seed devices registered');
ok(H.hubStatus(hub).cloudRequired === false, 'no cloud required');
['wifi_lan','zigbee','matter','rf433','ir','ble'].forEach(p => ok(H.PROTOCOLS[p], 'protocol ' + p));
const found = H.discover(hub, [{ name: 'Study bulb', protocol: 'wifi_lan', room: 'Study' },
  { name: 'Parlour light', protocol: 'zigbee' }]);
ok(found.length === 1 && hub.devices['study-bulb'], 'discovery adds new, skips known');
ok(hub.devices['parlour-switch'].discoveredVia === 'mDNS/SSDP', 'wifi discovery method recorded');

// Direct point-to-point command + ack, no internet used
let r = H.sendCommand(hub, 'parlour-switch', 'on');
ok(r.ok && r.ack && r.confirmed && r.via === 'local' && r.internetUsed === false, 'wifi ack local');
ok(hub.devices['parlour-switch'].state.on === true, 'state applied');
r = H.sendCommand(hub, 'parlour-light', 'toggle');
ok(r.ok && r.ack && hub.devices['parlour-light'].state.on === false, 'zigbee toggle ack');

// RF/IR one-way: sent but honestly unconfirmed
r = H.sendCommand(hub, 'bedroom-fan', 'on');
ok(r.ok && !r.ack && !r.confirmed && r.internetUsed === false, 'rf one-way unconfirmed');
r = H.sendCommand(hub, 'parlour-tv', 'on');
ok(r.ok && !r.confirmed, 'ir one-way unconfirmed');

// Internet down: local control keeps working (the whole point)
H.setInternet(hub, false);
ok(H.hubStatus(hub).localControl === true, 'local control with internet down');
r = H.sendCommand(hub, 'kitchen-plug', 'off');
ok(r.ok && r.ack && hub.devices['kitchen-plug'].state.on === false, 'matter works offline-internet');
H.setPower(hub, 'inverter');
ok(H.hubStatus(hub).localControl === true, 'inverter power keeps hub up');

// Home network down: queue on the Bridge, flush when back
H.setLan(hub, false);
r = H.sendCommand(hub, 'parlour-light', 'on');
ok(r.ok && r.queued && H.hubStatus(hub).queued === 1, 'queued while LAN down');
ok(hub.devices['parlour-light'].state.on === false, 'not applied while queued');
const flushed = H.setLan(hub, true);
ok(flushed.length === 1 && hub.devices['parlour-light'].state.on === true, 'flush on LAN return');
ok(H.hubStatus(hub).queued === 0, 'queue empty after flush');

// Device offline: queue, flush when device returns
H.setDeviceOnline(hub, 'parlour-switch', false);
r = H.sendCommand(hub, 'parlour-switch', 'off');
ok(r.queued, 'queued for offline device');
H.setDeviceOnline(hub, 'parlour-switch', true);
ok(hub.devices['parlour-switch'].state.on === false, 'applied when device returns');

// Safety + unknown device
ok(H.sendCommand(hub, 'parlour-light', 'unlock_gate').error === 'unsafe_blocked', 'unlock blocked');
ok(H.sendCommand(hub, 'parlour-light', 'disarm_alarm').error === 'unsafe_blocked', 'disarm blocked');
ok(H.sendCommand(hub, 'nope', 'on').error === 'unknown_device', 'unknown device');
ok(hub.log.length > 5, 'event log recorded');

console.log('local-hub.test.js: ' + n + ' checks passed');

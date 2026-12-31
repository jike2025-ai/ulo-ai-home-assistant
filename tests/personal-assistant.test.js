/* Personal assistant tests. Run: node tests/personal-assistant.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const PA = require('../assets/js/personal-assistant.js');
let n = 0;
function ok(cond, msg) { assert.ok(cond, msg); n++; }
function read(rel) { return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8'); }

const ALL = { contacts:true, calendar:true, tasks:true, calls:true,
  messages:true, reservations:true, home_monitoring:true };

// Privacy by default: nothing paired, nothing shared, every gate explains.
let s = PA.createAssistantState({});
ok(!s.paired && !s.contacts.length && !s.calendar.length && !s.tasks.length, 'unpaired shares nothing');
ok(PA.PERMISSIONS.every(p => s.permissions[p] === false), 'all permissions opt-in, default off');
ok(!PA.incomingCall(s, 'Nkechi').ok, 'call blocked before pairing');
ok(!PA.briefing(s).ok, 'briefing blocked before pairing');
ok(!PA.evaluateHome(s).ok, 'home monitoring blocked before pairing/permission');

// Pairing seeds only allowed data.
let r = PA.pairPhone(s, { transport:'bluetooth', phoneName:'Judah phone',
  permissions:{ contacts:true, calls:true } });
s = r.state;
ok(r.ok && s.paired && s.transport === 'bluetooth', 'Bluetooth pairing simulated');
ok(s.contacts.some(c => c.name === 'Nkechi'), 'contacts shared after opt-in');
ok(!s.calendar.length && !s.tasks.length, 'calendar/tasks not shared without permission');
ok(!PA.briefing(s).ok, 'briefing explains permissions are off');

// Full opt-in pairing: contacts/calendar/tasks + briefing.
r = PA.pairPhone(s, { transport:'wifi', phoneName:'Judah phone', permissions:ALL });
s = r.state;
ok(s.calendar.length >= 3 && s.tasks.length >= 3, 'calendar + tasks shared after opt-in');
const brief = PA.briefing(s);
ok(brief.ok && /Calendar:/.test(brief.message) && /Tasks:/.test(brief.message), 'briefing covers calendar + tasks');
r = PA.addTask(s, 'Call the electrician'); s = r.state;
ok(r.ok && s.tasks[0].title === 'Call the electrician', 'add task');

// Nkechi scenario: announce + three choices, then each path.
r = PA.incomingCall(s, 'Nkechi'); s = r.state;
ok(r.ok && /Nkechi is calling you/.test(r.message), 'announces Nkechi calling');
ok(/pick the call/.test(r.message) && /busy/.test(r.message) && /10 minutes/.test(r.message),
  'offers answer / busy message / callback in 10');
ok(r.choices.join(',') === 'answer,message_busy,callback_10,decline', 'call choices exposed');
r = PA.handleCallAction(s, 'message_busy'); s = r.state;
ok(r.ok && !s.call && /busy/.test(r.message), 'busy message path');
r = PA.incomingCall(s, 'Nkechi'); s = r.state;
r = PA.handleCallAction(s, 'callback_10'); s = r.state;
ok(r.ok && s.tasks.some(t => /Call Nkechi back/.test(t.title) && /10 minutes/.test(t.due)),
  'callback in 10 creates task');
r = PA.incomingCall(s, 'Nkechi'); s = r.state;
r = PA.handleCallAction(s, 'answer'); s = r.state;
ok(r.ok && s.call.status === 'connected', 'answer path connects (simulated)');
r = PA.handleCallAction(s, 'end'); s = r.state;
ok(r.ok && !s.call, 'end call');

// Permission switches clear shared data immediately.
r = PA.setPermission(s, 'contacts', false); s = r.state;
ok(!s.contacts.length, 'contacts cleared when permission off');
r = PA.setPermission(s, 'messages', false); s = r.state;
r = PA.incomingCall(s, 'Nkechi'); s = r.state;
ok(!PA.handleCallAction(s, 'message_busy').ok, 'busy message blocked without messages permission');
r = PA.setPermission(s, 'contacts', true); s = r.state;
r = PA.setPermission(s, 'messages', true); s = r.state;

// Reservations: missing details never booked; complete request is simulated
// pending provider confirmation, never claimed as really booked.
let missing = PA.makeReservation(s, { place:'Demo restaurant' });
ok(!missing.ok && missing.missing.includes('date') && missing.missing.includes('time'),
  'reservation asks for missing details');
r = PA.makeReservation(s, { place:'Demo restaurant, Awka', date:'Tomorrow', time:'19:00', partySize:2 });
s = r.state;
ok(r.ok && r.reservation.status === 'simulated_pending_provider_confirmation',
  'reservation honestly pending provider confirmation');
ok(s.calendar.some(e => /Reservation/.test(e.title)), 'reservation added to calendar');
const noRes = PA.setPermission(s, 'reservations', false).state;
ok(!PA.makeReservation(noRes, { place:'X', date:'Tomorrow', time:'19:00' }).ok,
  'reservation blocked without permission');

// Home monitoring: cooking temperature + unattended stove.
r = PA.simulateScenario(s, 'cooking_hot'); s = r.state;
ok(r.ok && r.alerts.some(a => a.id === 'cooking-danger'), 'cooking danger alert');
ok(r.alerts.some(a => a.id === 'cooking-unattended'), 'unattended stove alert');
ok(/check the food/i.test(r.message), 'cooking alert tells owner to check food');
// Safety: no switch-off without explicit confirmation.
let blocked = PA.applyHomeAction(s, 'turn_off_stove', false);
ok(!blocked.ok && blocked.needsConfirmation && blocked.state.home.stoveOn,
  'stove not switched off without confirmation');
r = PA.applyHomeAction(s, 'turn_off_stove', true); s = r.state;
ok(r.ok && !s.home.stoveOn, 'stove off after confirmation');

// Shower left on: alert asks, confirmation turns it off.
r = PA.simulateScenario(s, 'shower_left_on'); s = r.state;
ok(r.ok && r.alerts.some(a => a.id === 'shower-left-on'), 'shower left-on alert');
ok(/turn it off\?/.test(r.message), 'shower alert asks owner');
blocked = PA.applyHomeAction(s, 'turn_off_shower', false);
ok(!blocked.ok && blocked.state.home.showerOn, 'shower not switched off without confirmation');
r = PA.applyHomeAction(s, 'turn_off_shower', true); s = r.state;
ok(r.ok && !s.home.showerOn && s.home.showerMinutes === 0, 'shower off after confirmation');

// Other home alerts + normal check.
s.home.smoke = true; s.home.leak = true; s.home.fridgeTempC = 11; s.home.tankLevelPct = 10;
const home = PA.evaluateHome(s);
['smoke','water-leak','fridge-warm','tank-low'].forEach(id =>
  ok(home.alerts.some(a => a.id === id), 'home alert ' + id));
const calm = PA.evaluateHome(PA.pairPhone({}, { permissions:ALL }).state);
ok(calm.ok && !calm.alerts.length && /normal/.test(calm.message), 'normal home check');

// Unpair clears everything shared.
r = PA.unpairPhone(s); s = r.state;
ok(r.ok && !s.paired && !s.contacts.length && !s.calendar.length && !s.tasks.length && !s.call,
  'unpair clears shared data');
ok(PA.PERMISSIONS.every(p => s.permissions[p] === false), 'unpair resets permissions');

// Voice/text command parsing stays specific.
ok(PA.parsePersonalCommand('pair my phone by bluetooth').intent === 'pair_phone', 'parse pair phone');
ok(PA.parsePersonalCommand('Nkechi is calling').caller === 'Nkechi', 'parse Nkechi calling');
ok(PA.parsePersonalCommand('message her I am busy').action === 'message_busy', 'parse busy message');
ok(PA.parsePersonalCommand('call her back in 10 minutes').action === 'callback_10', 'parse callback');
ok(PA.parsePersonalCommand('my briefing').intent === 'briefing', 'parse briefing');
ok(PA.parsePersonalCommand('remind me to buy fuel').title === 'buy fuel', 'parse add task');
ok(PA.parsePersonalCommand('book a table').intent === 'reservation_demo', 'parse reservation');
ok(PA.parsePersonalCommand('check the cooking').intent === 'cooking_check', 'parse cooking check');
ok(PA.parsePersonalCommand('shower check').intent === 'shower_check', 'parse shower check');
ok(PA.parsePersonalCommand('yes turn off the shower').confirmed === true, 'parse confirmed shower off');
ok(PA.parsePersonalCommand('turn on the light') === null, 'device commands not stolen');
ok(PA.parsePersonalCommand('open Netflix') === null, 'TV commands not stolen');
ok(PA.parsePersonalCommand('movie night') === null, 'routine commands not stolen');

// App wiring: UI, script, service worker cache.
const appHtml = read('app.html');
ok(appHtml.includes('id="assistantStatus"') && appHtml.includes('data-assistant="nkechi_call"'),
  'app has personal assistant UI + Nkechi scenario');
ok(appHtml.includes('assets/js/personal-assistant.js'), 'app loads personal-assistant.js');
const simpleApp = read('assets/js/simple-app.js');
ok(simpleApp.includes('handlePersonalCommand(raw)'), 'Ask Ụlọ routes personal commands');
ok(simpleApp.includes('renderAssistant()'), 'assistant renders on init');
const sw = read('sw.js');
ok(sw.includes('personal-assistant.js') && sw.includes('ulo-ai-app-v18-local-hub'), 'service worker caches assistant, v10');

console.log('personal-assistant.test.js: ' + n + ' checks passed');

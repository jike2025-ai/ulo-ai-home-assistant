/* Ụlọ AI personal assistant — phone pairing, calls, calendar/tasks,
   reservations and whole-home monitoring.
   Pure logic first (testable in Node), browser/app adapters second.

   Browser/demo behaviour is SIMULATED. A web page cannot silently read a
   phone's contacts, calendar, calls or messages. The real product pairs
   through the Ụlọ phone app (Bluetooth/Wi-Fi to the Bridge) and only uses
   contacts/calendar/tasks/calls/messages after explicit per-permission
   opt-in on the phone. Reservations are only real when a provider confirms
   them. Home alerts need Bridge sensors (temperature, water flow, smoke,
   leak); Ụlọ asks before switching anything safety-related off. */
(function (global) {
  'use strict';

  var PERMISSIONS = ['contacts','calendar','tasks','calls','messages','reservations','home_monitoring'];
  var PERMISSION_LABELS = {
    contacts:'Contacts', calendar:'Calendar', tasks:'Tasks & reminders',
    calls:'Incoming calls', messages:'Reply by message',
    reservations:'Reservations', home_monitoring:'Home monitoring'
  };
  var TRANSPORTS = {
    bluetooth:'Bluetooth', wifi:'Wi-Fi (same home network)',
    app:'Ụlọ phone app'
  };

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function clean(s, n) { return String(s || '').trim().slice(0, n || 120); }

  function normalizePermissions(input) {
    var out = {};
    PERMISSIONS.forEach(function (p) { out[p] = !!(input && input[p]); });
    return out;
  }

  /* Demo data stands in for what the paired phone would share after the
     owner grants each permission. It is seeded ONLY for granted
     permissions and cleared again when a permission is switched off. */
  function demoContacts() {
    return [
      { name:'Nkechi', relation:'Family', favourite:true },
      { name:'Mama', relation:'Family', favourite:true },
      { name:'Chinedu', relation:'Friend', favourite:false },
      { name:'Landlord', relation:'Home', favourite:false }
    ];
  }
  function demoCalendar() {
    return [
      { title:'Miva class / study block', when:'Today · 19:00', kind:'school' },
      { title:'Client CCTV survey call', when:'Tomorrow · 10:00', kind:'work' },
      { title:'Generator service reminder', when:'Saturday · 09:00', kind:'home' }
    ];
  }
  function demoTasks() {
    return [
      { id:'task-fuel', title:'Check generator fuel level', due:'Today', done:false },
      { id:'task-prepaid', title:'Top up prepaid meter before it finishes', due:'Today', done:false },
      { id:'task-quote', title:'Send CCTV quote to client', due:'Tomorrow', done:false }
    ];
  }
  function defaultHome() {
    return {
      kitchenTempC: 31, stoveOn:false, cookingMinutes:0, unattendedMinutes:0,
      showerOn:false, showerMinutes:0, waterFlowLpm:0,
      fridgeTempC:4, smoke:false, leak:false, tankLevelPct:72
    };
  }

  function createAssistantState(input) {
    input = input || {};
    var permissions = normalizePermissions(input.permissions);
    var paired = !!input.paired;
    return {
      paired: paired,
      transport: TRANSPORTS[input.transport] ? input.transport : 'bluetooth',
      phoneName: clean(input.phoneName, 60),
      permissions: permissions,
      contacts: paired && permissions.contacts ? (input.contacts || demoContacts()) : [],
      calendar: paired && permissions.calendar ? (input.calendar || demoCalendar()) : [],
      tasks: paired && permissions.tasks ? (input.tasks || demoTasks()) : [],
      reservations: Array.isArray(input.reservations) ? input.reservations.slice(0, 20) : [],
      call: input.call || null,
      home: Object.assign(defaultHome(), input.home || {}),
      alerts: Array.isArray(input.alerts) ? input.alerts.slice(0, 20) : [],
      activity: Array.isArray(input.activity) ? input.activity.slice(0, 30) : [],
      simulated: true
    };
  }

  function log(state, text) {
    state.activity.unshift({ text: clean(text, 180) });
    state.activity = state.activity.slice(0, 30);
  }
  function result(state, ok, message, extra) {
    var out = { ok:ok, state:state, message:message, simulated:true };
    if (extra) Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
    return out;
  }
  function gate(state, permission) {
    if (!state.paired) return '📱 Pair your phone first — Ụlọ cannot see contacts, calendar, tasks or calls until you pair and allow each one.';
    if (permission && !state.permissions[permission]) {
      return '🔐 ' + PERMISSION_LABELS[permission] + ' permission is off. Turn it on in Personal Assistant if you want Ụlọ to use it.';
    }
    return '';
  }

  function pairPhone(state, options) {
    options = options || {};
    var s = createAssistantState(state);
    s.paired = true;
    s.transport = TRANSPORTS[options.transport] ? options.transport : s.transport;
    s.phoneName = clean(options.phoneName, 60) || s.phoneName || 'My phone';
    if (options.permissions) s.permissions = normalizePermissions(options.permissions);
    // Seed only what the owner allowed.
    s.contacts = s.permissions.contacts ? demoContacts() : [];
    s.calendar = s.permissions.calendar ? demoCalendar() : [];
    s.tasks = s.permissions.tasks ? demoTasks() : [];
    var allowed = PERMISSIONS.filter(function (p) { return s.permissions[p]; })
      .map(function (p) { return PERMISSION_LABELS[p]; });
    log(s, '📱 Phone paired by ' + TRANSPORTS[s.transport] + ' (simulated)');
    return result(s, true,
      '📱 ' + s.phoneName + ' paired by ' + TRANSPORTS[s.transport] + ' (simulated). ' +
      (allowed.length ? 'Allowed: ' + allowed.join(', ') + '.' : 'No permissions allowed yet — turn on only what you want Ụlọ to use.') +
      ' You can unpair or switch any permission off at any time.');
  }

  function unpairPhone(state) {
    var s = createAssistantState(state);
    s.paired = false; s.call = null;
    s.permissions = normalizePermissions({});
    s.contacts = []; s.calendar = []; s.tasks = [];
    log(s, '📱 Phone unpaired; shared contacts/calendar/tasks cleared');
    return result(s, true, '📱 Phone unpaired (simulated). Ụlọ has cleared the shared contacts, calendar and tasks from this demo.');
  }

  function setPermission(state, permission, enabled) {
    var s = createAssistantState(state);
    if (PERMISSIONS.indexOf(permission) === -1) return result(s, false, 'Unknown permission.');
    s.permissions[permission] = !!enabled;
    if (permission === 'contacts') s.contacts = enabled && s.paired ? demoContacts() : [];
    if (permission === 'calendar') s.calendar = enabled && s.paired ? demoCalendar() : [];
    if (permission === 'tasks') s.tasks = enabled && s.paired ? demoTasks() : [];
    if ((permission === 'calls' || permission === 'messages') && !enabled) s.call = null;
    log(s, (enabled ? '✅ ' : '⛔ ') + PERMISSION_LABELS[permission] + ' permission ' + (enabled ? 'on' : 'off'));
    return result(s, true, (enabled ? '✅ ' : '⛔ ') + PERMISSION_LABELS[permission] +
      ' permission ' + (enabled ? 'on (simulated).' : 'off. Ụlọ will not use it.'));
  }

  function findContact(state, name) {
    var wanted = clean(name, 60).toLowerCase();
    return state.contacts.filter(function (c) {
      return c.name.toLowerCase() === wanted;
    })[0] || null;
  }

  function incomingCall(state, callerName) {
    var s = createAssistantState(state);
    var blocked = gate(s, 'calls');
    if (blocked) return result(s, false, blocked);
    var name = clean(callerName, 60) || 'Unknown number';
    var known = s.permissions.contacts ? findContact(s, name) : null;
    s.call = { caller:name, known:!!known, status:'ringing', simulated:true };
    log(s, '📞 Incoming call: ' + name);
    return result(s, true,
      '📞 ' + name + ' is calling you' + (known ? '' : ' (not in shared contacts)') +
      '. Do you want me to pick the call for you, reply by message that you are busy, or tell ' +
      name + ' you will call back in 10 minutes?',
      { call:s.call, choices:['answer','message_busy','callback_10','decline'] });
  }

  function handleCallAction(state, action) {
    var s = createAssistantState(state);
    var blocked = gate(s, 'calls');
    if (blocked) return result(s, false, blocked);
    if (!s.call || (s.call.status !== 'ringing' && action !== 'end')) {
      return result(s, false, '📞 No call is ringing now. Simulate an incoming call first.');
    }
    var caller = s.call.caller;
    if (action === 'answer') {
      s.call.status = 'connected';
      log(s, '📞 Call answered for owner: ' + caller);
      return result(s, true, '📞 Picked the call from ' + caller + ' (simulated). Say “end call” when you finish.', { call:s.call });
    }
    if (action === 'message_busy') {
      var msgBlocked = gate(s, 'messages');
      if (msgBlocked) return result(s, false, msgBlocked);
      s.call = null;
      log(s, '💬 Busy message sent to ' + caller + ' (simulated)');
      return result(s, true, '💬 I don reply ' + caller + ' by message (simulated): “I am busy now, I will call you back shortly.”');
    }
    if (action === 'callback_10') {
      s.call = null;
      if (s.permissions.tasks) {
        s.tasks.unshift({ id:'callback-' + caller.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          title:'Call ' + caller + ' back', due:'In 10 minutes', done:false });
      }
      log(s, '⏰ Callback reminder set: ' + caller + ' in 10 minutes');
      return result(s, true, '⏰ Done (simulated). I will remind you to call ' + caller + ' in 10 minutes' +
        (s.permissions.tasks ? ' and added it to your tasks.' : '. Turn on Tasks permission if you want it saved as a task.'));
    }
    if (action === 'decline') {
      s.call = null;
      log(s, '📞 Call declined: ' + caller);
      return result(s, true, '📞 Declined the call from ' + caller + ' (simulated).');
    }
    if (action === 'end') {
      s.call = null;
      return result(s, true, '📞 Call ended (simulated).');
    }
    return result(s, false, 'Tell me: answer, message busy, call back in 10 minutes, or decline.');
  }

  function briefing(state) {
    var s = createAssistantState(state);
    var blocked = gate(s, null);
    if (blocked) return result(s, false, blocked);
    var parts = [];
    if (s.permissions.calendar && s.calendar.length) {
      parts.push('📅 Calendar: ' + s.calendar.map(function (e) { return e.when + ' — ' + e.title; }).join('; '));
    }
    if (s.permissions.tasks) {
      var open = s.tasks.filter(function (t) { return !t.done; });
      parts.push('✅ Tasks: ' + (open.length
        ? open.map(function (t) { return t.title + ' (' + t.due + ')'; }).join('; ')
        : 'nothing open'));
    }
    var homeAlerts = s.permissions.home_monitoring ? evaluateHome(s).alerts : [];
    if (homeAlerts.length) parts.push('🏠 Home: ' + homeAlerts.map(function (a) { return a.message; }).join(' '));
    if (!parts.length) {
      return result(s, false, '🔐 Calendar, Tasks and Home monitoring are all off, so I have nothing to brief you on. Turn on what you want Ụlọ to check.');
    }
    return result(s, true, '🌅 Your briefing (simulated): ' + parts.join(' '));
  }

  function addTask(state, title, due) {
    var s = createAssistantState(state);
    var blocked = gate(s, 'tasks');
    if (blocked) return result(s, false, blocked);
    var text = clean(title, 140);
    if (!text) return result(s, false, 'What should I remind you about?');
    s.tasks.unshift({ id:'task-' + Date.now().toString(36), title:text,
      due:clean(due, 40) || 'Today', done:false });
    log(s, '✅ Task added: ' + text);
    return result(s, true, '✅ Added to your tasks (simulated): ' + text + '.');
  }

  function makeReservation(state, request) {
    var s = createAssistantState(state);
    var blocked = gate(s, 'reservations');
    if (blocked) return result(s, false, blocked);
    request = request || {};
    var missing = [];
    if (!clean(request.place)) missing.push('place');
    if (!clean(request.date)) missing.push('date');
    if (!clean(request.time)) missing.push('time');
    if (missing.length) {
      return result(s, false, '🍽️ I can arrange the reservation, but I still need: ' +
        missing.join(', ') + '. Nothing has been booked yet.', { missing:missing });
    }
    var reservation = {
      type: clean(request.type, 40) || 'restaurant',
      place: clean(request.place, 80), date: clean(request.date, 40),
      time: clean(request.time, 20), partySize: Math.max(1, Math.min(50, +request.partySize || 2)),
      status:'simulated_pending_provider_confirmation'
    };
    s.reservations.unshift(reservation);
    if (s.permissions.calendar) {
      s.calendar.unshift({ title:'Reservation — ' + reservation.place,
        when:reservation.date + ' · ' + reservation.time, kind:'reservation' });
    }
    log(s, '🍽️ Reservation requested: ' + reservation.place);
    return result(s, true,
      '🍽️ Reservation request prepared (simulated): ' + reservation.place + ', ' +
      reservation.date + ' at ' + reservation.time + ' for ' + reservation.partySize +
      '. In the real product Ụlọ only says “booked” after the restaurant/provider confirms.',
      { reservation:reservation });
  }

  /* ---------------- whole-home monitoring ----------------
     Thresholds are deliberately conservative and every alert explains
     itself. Ụlọ never switches a stove/shower/water off on its own in
     this layer: it asks, and applyHomeAction requires confirmation. */
  var HOME_THRESHOLDS = {
    kitchenTempWarnC: 55, kitchenTempDangerC: 80,
    unattendedCookingMinutes: 20, showerMinutes: 15,
    fridgeTempWarnC: 8, tankLowPct: 15
  };

  function evaluateHome(state, thresholds) {
    var s = createAssistantState(state);
    var t = Object.assign({}, HOME_THRESHOLDS, thresholds || {});
    var h = s.home, alerts = [];
    function add(id, severity, message, suggestedAction) {
      alerts.push({ id:id, severity:severity, message:message,
        suggestedAction:suggestedAction || null, requiresConfirmation:!!suggestedAction });
    }
    if (!s.permissions.home_monitoring) {
      return { ok:false, alerts:[], message:gate(s, 'home_monitoring') ||
        '🔐 Home monitoring is off.' };
    }
    if (h.smoke) add('smoke', 'danger',
      '🚨 Smoke detected in the kitchen. Check the house now and get everybody safe first.', null);
    if (h.stoveOn && h.kitchenTempC >= t.kitchenTempDangerC) add('cooking-danger', 'danger',
      '🔥 Kitchen temperature is very high (' + h.kitchenTempC + '°C) while cooking. Go and check the food now — it may be burning.',
      'turn_off_stove');
    else if (h.stoveOn && h.kitchenTempC >= t.kitchenTempWarnC) add('cooking-hot', 'warning',
      '🍳 You are cooking and the kitchen temperature is getting high (' + h.kitchenTempC + '°C). Please check the food.',
      'turn_off_stove');
    if (h.stoveOn && h.unattendedMinutes >= t.unattendedCookingMinutes) add('cooking-unattended', 'warning',
      '🍳 The stove has been on unattended for ' + h.unattendedMinutes + ' minutes. Do you want me to turn it off, or are you still cooking?',
      'turn_off_stove');
    if (h.showerOn && h.showerMinutes >= t.showerMinutes) add('shower-left-on', 'warning',
      '🚿 The shower has been running for ' + h.showerMinutes + ' minutes. Do you want me to turn it off?',
      'turn_off_shower');
    if (h.leak) add('water-leak', 'danger',
      '💧 Water leak detected. Check the bathroom/kitchen pipes now.', 'turn_off_water');
    if (h.fridgeTempC >= t.fridgeTempWarnC) add('fridge-warm', 'warning',
      '🧊 Fridge temperature is ' + h.fridgeTempC + '°C — food may spoil. Check power/fridge door.', null);
    if (h.tankLevelPct <= t.tankLowPct) add('tank-low', 'info',
      '💧 Water tank is low (' + h.tankLevelPct + '%). Consider pumping water when power allows.', null);
    s.alerts = alerts;
    return { ok:true, state:s, alerts:alerts,
      message: alerts.length ? alerts.map(function (a) { return a.message; }).join(' ')
        : '🏠 Home check complete (simulated): cooking, shower, fridge, water and smoke all look normal.' };
  }

  function applyHomeAction(state, action, confirmed) {
    var s = createAssistantState(state);
    var blocked = gate(s, 'home_monitoring');
    if (blocked) return result(s, false, blocked);
    if (!confirmed) {
      return result(s, false,
        '✋ I will not switch that off until you confirm. Say “yes, turn it off” if you want me to proceed.',
        { needsConfirmation:true, action:action });
    }
    if (action === 'turn_off_shower') {
      s.home.showerOn = false; s.home.showerMinutes = 0; s.home.waterFlowLpm = 0;
      log(s, '🚿 Shower turned off after owner confirmation (simulated)');
      return result(s, true, '🚿 Shower don off (simulated), as you confirmed.');
    }
    if (action === 'turn_off_stove') {
      s.home.stoveOn = false; s.home.cookingMinutes = 0; s.home.unattendedMinutes = 0;
      log(s, '🍳 Stove turned off after owner confirmation (simulated)');
      return result(s, true, '🍳 Stove don off (simulated), as you confirmed. Still go and check the food.');
    }
    if (action === 'turn_off_water') {
      s.home.showerOn = false; s.home.waterFlowLpm = 0;
      log(s, '💧 Water shut off after owner confirmation (simulated)');
      return result(s, true, '💧 Water shut off (simulated), as you confirmed. Check the leak before turning it back on.');
    }
    return result(s, false, 'I do not know that home action yet.');
  }

  function simulateScenario(state, scenario) {
    var s = createAssistantState(state);
    if (scenario === 'nkechi_call') return incomingCall(s, 'Nkechi');
    if (scenario === 'cooking_hot') {
      s.home.stoveOn = true; s.home.kitchenTempC = 86;
      s.home.cookingMinutes = 35; s.home.unattendedMinutes = 25;
      var hot = evaluateHome(s);
      return result(hot.state || s, hot.ok, hot.message, { alerts:hot.alerts });
    }
    if (scenario === 'shower_left_on') {
      s.home.showerOn = true; s.home.showerMinutes = 22; s.home.waterFlowLpm = 9;
      var shower = evaluateHome(s);
      return result(shower.state || s, shower.ok, shower.message, { alerts:shower.alerts });
    }
    if (scenario === 'briefing') return briefing(s);
    if (scenario === 'reservation') {
      return makeReservation(s, { type:'restaurant', place:'Demo restaurant, Awka',
        date:'Tomorrow', time:'19:00', partySize:2 });
    }
    return result(s, false, 'Unknown personal-assistant scenario.');
  }

  /* Text/voice commands for the Ask Ụlọ box. Deliberately specific so it
     never steals ordinary device/TV/routine commands from parser.js. */
  function parsePersonalCommand(raw) {
    var text = clean(raw, 240).toLowerCase();
    if (!text) return null;
    if (/\b(pair|connect)\b.*\b(phone|bluetooth)\b/.test(text)) return { intent:'pair_phone' };
    if (/\bunpair\b.*\bphone\b/.test(text)) return { intent:'unpair_phone' };
    if (/\b(simulate|test)\b.*\bcall\b|\bnkechi\b.*\bcalling\b|\bincoming call\b/.test(text)) {
      return { intent:'incoming_call', caller:/nkechi/.test(text) ? 'Nkechi' : 'Nkechi' };
    }
    if (/^(answer|pick|pick up|pick am|answer am)\b.*\b(call|am)?\b/.test(text) && /\b(call|pick|answer)\b/.test(text)) {
      return { intent:'call_action', action:'answer' };
    }
    if (/\b(message|reply|text)\b.*\b(busy|her|him|them|nkechi)\b|\btell (her|him|them).*\bbusy\b/.test(text)) {
      return { intent:'call_action', action:'message_busy' };
    }
    if (/\bcall (her|him|them|nkechi)? ?back\b.*\b10\b|\bcallback\b/.test(text)) {
      return { intent:'call_action', action:'callback_10' };
    }
    if (/\b(decline|reject)\b.*\bcall\b/.test(text)) return { intent:'call_action', action:'decline' };
    if (/\bend call\b/.test(text)) return { intent:'call_action', action:'end' };
    if (/\b(briefing|my calendar|my tasks|wetin dey today|what(s| is)? (on|happening|planned)( for)? today)\b/.test(text)) return { intent:'briefing' };
    var task = text.match(/\b(?:remind me to|add task)\s+(.+)/);
    if (task) return { intent:'add_task', title:task[1] };
    if (/\b(reserve|reservation|book a table)\b/.test(text)) return { intent:'reservation_demo' };
    if (/^(yes|yeah|oya)\b.*\b(turn|switch|put)? ?(it |am )?off\b/.test(text) && !/shower|stove|cooker/.test(text)) {
      return { intent:'home_action', action:'confirm_pending', confirmed:true };
    }
    if (/\b(stove|cooker|gas)\b/.test(text) && /\b(off|stop)\b/.test(text)) {
      return { intent:'home_action', action:'turn_off_stove', confirmed:/^yes\b/.test(text) };
    }
    if (/\b(cooking|kitchen temperature|food.*hot|stove)\b.*\b(check|hot|temperature|alert)?\b/.test(text) &&
        /\b(cooking|kitchen|food|stove)\b/.test(text)) return { intent:'cooking_check' };
    if (/\bshower\b/.test(text) && /\b(off|turn off|stop)\b/.test(text)) {
      return { intent:'home_action', action:'turn_off_shower', confirmed:/\byes\b/.test(text) };
    }
    if (/\bshower\b/.test(text)) return { intent:'shower_check' };
    if (/\b(home check|check.*house|everything.*ok|monitor.*home)\b/.test(text)) return { intent:'home_check' };
    return null;
  }

  var api = {
    PERMISSIONS:PERMISSIONS, PERMISSION_LABELS:PERMISSION_LABELS, TRANSPORTS:TRANSPORTS,
    HOME_THRESHOLDS:HOME_THRESHOLDS, createAssistantState:createAssistantState,
    pairPhone:pairPhone, unpairPhone:unpairPhone, setPermission:setPermission,
    incomingCall:incomingCall, handleCallAction:handleCallAction,
    briefing:briefing, addTask:addTask, makeReservation:makeReservation,
    evaluateHome:evaluateHome, applyHomeAction:applyHomeAction,
    simulateScenario:simulateScenario, parsePersonalCommand:parsePersonalCommand
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.UloPersonalAssistant = api;
})(typeof window !== 'undefined' ? window : globalThis);

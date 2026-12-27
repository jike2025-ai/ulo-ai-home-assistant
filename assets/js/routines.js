/* Ụlọ AI routines + smart-TV control (Alexa/Echo-style, Nigerian-first).
   Pure logic first (testable in Node), browser/app adapters second.
   Browser/demo control is SIMULATED. Real TV control arrives through the
   Ụlọ Bridge: IR learn/blast, HDMI-CEC, Android/Google TV network control,
   Samsung/LG/compatible smart-TV APIs and Matter where the TV supports it.
   Safety: routines/TV/gesture/sound commands NEVER unlock a gate/door or
   disarm the alarm without explicit authenticated app confirmation. */
(function (global) {
  'use strict';

  var TRIGGERS = [
    'manual','voice','time','sunrise','sunset','device_state','motion','door',
    'arrival','departure','power_nepa_return','power_nepa_out','power_generator',
    'gesture','clap','tap','camera_person','temperature','humidity'
  ];
  var ACTION_TYPES = [
    'device','scene','tv','announce','reminder','timer','alarm_clock','music',
    'radio','camera','arm','notify','delay','power_mode'
  ];
  var UNSAFE_ACTIONS = ['unlock_gate','unlock_door','open_gate','disarm_alarm'];

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function slug(s) {
    return String(s || 'routine').toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'routine';
  }
  function sanitizeAction(a) {
    a = a || {};
    var type = ACTION_TYPES.indexOf(a.type) !== -1 ? a.type : 'announce';
    var out = { type: type };
    ['device','scene','command','app','text','mode','channel','input','station'].forEach(function (k) {
      if (a[k] !== undefined) out[k] = String(a[k]).slice(0, 160);
    });
    if (a.on !== undefined) out.on = !!a.on;
    if (a.minutes !== undefined) out.minutes = Math.max(0, Math.min(1440, +a.minutes || 0));
    if (a.seconds !== undefined) out.seconds = Math.max(0, Math.min(3600, +a.seconds || 0));
    if (a.blocked) out.blocked = true;
    if (a.volume !== undefined) out.volume = Math.max(0, Math.min(100, +a.volume || 0));
    // Unsafe intents are never smuggled through a routine action.
    if (UNSAFE_ACTIONS.indexOf(out.command) !== -1 || UNSAFE_ACTIONS.indexOf(out.mode) !== -1) {
      return { type:'announce', text:'🔐 That security action needs authenticated app confirmation.', blocked:true };
    }
    if (type === 'arm' && out.mode === 'disarmed') {
      return { type:'announce', text:'🔐 Disarming needs authenticated app confirmation.', blocked:true };
    }
    return out;
  }
  function createRoutine(input) {
    input = input || {};
    var name = String(input.name || 'My routine').trim().slice(0, 80) || 'My routine';
    var trigger = input.trigger || {};
    var triggerType = TRIGGERS.indexOf(trigger.type) !== -1 ? trigger.type : 'manual';
    return {
      id: input.id ? slug(input.id) : slug(name),
      name: name,
      icon: String(input.icon || '⚡').slice(0, 4),
      enabled: input.enabled !== false,
      trigger: {
        type: triggerType,
        phrase: trigger.phrase ? String(trigger.phrase).slice(0, 120) : '',
        time: /^\d{2}:\d{2}$/.test(trigger.time || '') ? trigger.time : '',
        event: trigger.event ? String(trigger.event).slice(0, 80) : '',
        days: Array.isArray(trigger.days) ? trigger.days.filter(function (d) { return d >= 0 && d <= 6; }) : []
      },
      conditions: clone(input.conditions || {}),
      actions: (Array.isArray(input.actions) ? input.actions : []).slice(0, 24).map(sanitizeAction)
    };
  }

  var DEFAULT_ROUTINES = [
    { id:'nepa-returns', name:'NEPA Don Come', icon:'⚡', trigger:{type:'power_nepa_return'},
      actions:[{type:'power_mode',mode:'nepa'},{type:'announce',text:'⚡ NEPA don come! Inverter dey charge.'},
        {type:'device',device:'fridge',on:true},{type:'notify',text:'NEPA power restored'}] },
    { id:'nepa-goes-inverter', name:'NEPA Don Go · Inverter Saver', icon:'🔋', trigger:{type:'power_nepa_out'},
      actions:[{type:'power_mode',mode:'inverter'},{type:'device',device:'ac',on:false},
        {type:'device',device:'pump',on:false},{type:'announce',text:'🔋 NEPA don go. Inverter saver don on; heavy load off.'}] },
    { id:'generator-mode', name:'Generator Mode', icon:'⛽', trigger:{type:'power_generator'},
      actions:[{type:'power_mode',mode:'generator'},{type:'announce',text:'⛽ Generator mode. Fuel and load dey monitored.'},
        {type:'reminder',text:'Check generator fuel',minutes:120}] },
    { id:'welcome-home', name:'Welcome Home', icon:'🏠', trigger:{type:'arrival'},
      actions:[{type:'scene',scene:'welcome-home'},{type:'announce',text:'Welcome home o!'},
        {type:'tv',command:'power_on'}] },
    { id:'good-night', name:'Good Night', icon:'🌙', trigger:{type:'voice',phrase:'good night'},
      actions:[{type:'scene',scene:'good-night'},{type:'tv',command:'power_off'},
        {type:'arm',mode:'home'},{type:'announce',text:'Good night. Alarm armed · Home.'}] },
    { id:'movie-night', name:'Movie Night', icon:'🎬', trigger:{type:'voice',phrase:'movie night'},
      actions:[{type:'scene',scene:'movie-night'},{type:'tv',command:'open_app',app:'Netflix'},
        {type:'tv',command:'volume_set',volume:28}] },
    { id:'morning-briefing', name:'Morning Briefing', icon:'🌅', trigger:{type:'time',time:'06:30'},
      actions:[{type:'announce',text:'Good morning! NEPA, inverter, prepaid and today plan ready.'},
        {type:'device',device:'light',on:true},{type:'radio',station:'Morning radio'}] },
    { id:'prayer-study', name:'Prayer / Study Time', icon:'🙏', trigger:{type:'manual'},
      actions:[{type:'device',device:'light',on:true},{type:'tv',command:'mute'},
        {type:'timer',text:'Prayer / study timer',minutes:30},
        {type:'announce',text:'Prayer/study time. TV muted, light on.'}] },
    { id:'school-work-departure', name:'School / Work Departure', icon:'🎒', trigger:{type:'departure'},
      actions:[{type:'device',device:'light',on:false},{type:'device',device:'tv',on:false},
        {type:'device',device:'ac',on:false},{type:'arm',mode:'away'},
        {type:'announce',text:'Departure mode: lights/TV/AC off, alarm armed · Away.'}] },
    { id:'water-pump-reminder', name:'Water Pump Reminder', icon:'💧', trigger:{type:'device_state',event:'pump_on'},
      actions:[{type:'reminder',text:'Turn off water pump / check tank level',minutes:20},
        {type:'notify',text:'Water pump has been running'}] },
    { id:'security-away', name:'Security Away', icon:'🛡️', trigger:{type:'manual'},
      actions:[{type:'arm',mode:'away'},{type:'camera',command:'watch'},
        {type:'announce',text:'Security Away armed. Gate camera watching.'}] },
    { id:'sunset-lights', name:'Sunset Compound Lights', icon:'🌇', trigger:{type:'sunset'},
      actions:[{type:'device',device:'light',on:true},{type:'announce',text:'Sunset: compound/parlour lights on.'}] },
    { id:'gate-motion-light', name:'Gate Motion Light', icon:'📷', trigger:{type:'camera_person'},
      actions:[{type:'device',device:'light',on:true},{type:'notify',text:'Person/motion at gate camera'}] },
    { id:'clap-welcome', name:'Double Clap Welcome', icon:'👏', trigger:{type:'clap',event:'double_clap'},
      actions:[{type:'scene',scene:'welcome-home'}] }
  ].map(createRoutine);

  function conditionsPass(routine, ctx) {
    ctx = ctx || {}; var c = routine.conditions || {};
    if (c.power && ctx.power !== c.power) return false;
    if (c.arm && ctx.arm !== c.arm) return false;
    if (c.home === true && ctx.home !== true) return false;
    if (c.home === false && ctx.home !== false) return false;
    if (c.after && ctx.time && ctx.time < c.after) return false;
    if (c.before && ctx.time && ctx.time > c.before) return false;
    return true;
  }
  function triggerMatches(routine, event) {
    if (!routine.enabled || !event) return false;
    var t = routine.trigger;
    if (event.type === 'manual') return event.routineId === routine.id;
    if (t.type !== event.type) return false;
    if (t.type === 'voice') {
      return String(event.phrase || '').toLowerCase().indexOf(String(t.phrase || '').toLowerCase()) !== -1 && !!t.phrase;
    }
    if (t.type === 'time') {
      if (event.time !== t.time) return false;
      return !t.days.length || t.days.indexOf(event.day) !== -1;
    }
    if (t.event) return event.event === t.event;
    return true;
  }
  function planExecution(routine, event, ctx) {
    var r = createRoutine(routine);
    if (!triggerMatches(r, event) || !conditionsPass(r, ctx)) {
      return { routineId:r.id, name:r.name, run:false, steps:[], reason:'trigger_or_condition_not_met' };
    }
    return { routineId:r.id, name:r.name, run:true, steps:r.actions.map(sanitizeAction),
             startedAt:(ctx && ctx.now) || null };
  }
  function matchingRoutines(routines, event, ctx) {
    return (routines || []).map(function (r) { return planExecution(r, event, ctx); })
      .filter(function (p) { return p.run; });
  }
  function duplicateRoutine(routine, existingIds) {
    var copy = createRoutine(clone(routine));
    var base = copy.id + '-copy', id = base, n = 2;
    existingIds = existingIds || [];
    while (existingIds.indexOf(id) !== -1) id = base + '-' + (n++);
    copy.id = id; copy.name = (copy.name + ' copy').slice(0, 80);
    return copy;
  }

  /* ---------------- Smart TV ---------------- */
  var TV_PROFILES = {
    ir:      { label:'IR learn/blast (any TV with remote)', transport:'bridge-ir',
               capabilities:['power','volume','mute','channel','input','navigation','play_pause','settings'] },
    cec:     { label:'HDMI-CEC', transport:'bridge-hdmi-cec',
               capabilities:['power','volume','mute','input','navigation','play_pause'] },
    android: { label:'Android TV / Google TV', transport:'network-android-tv',
               capabilities:['power','volume','mute','channel','input','navigation','play_pause','apps','favourites','settings','search'] },
    samsung: { label:'Samsung Smart TV (Tizen)', transport:'network-samsung',
               capabilities:['power','volume','mute','channel','input','navigation','play_pause','apps','favourites','settings'] },
    lg:      { label:'LG Smart TV (webOS)', transport:'network-lg-webos',
               capabilities:['power','volume','mute','channel','input','navigation','play_pause','apps','favourites','settings','pointer'] },
    matter:  { label:'Matter TV / streaming device', transport:'matter',
               capabilities:['power','volume','mute','input','play_pause','apps'] },
    generic: { label:'Generic smart TV (limited)', transport:'network-generic',
               capabilities:['power','volume','mute','input','play_pause'] }
  };
  var TV_APPS = ['Netflix','Prime Video','YouTube','Showmax','DStv','GOtv','Apple TV','Disney+','Spotify','Browser'];
  function createTvState(profile) {
    return { profile: TV_PROFILES[profile] ? profile : 'android', power:false, volume:20, muted:false,
             channel:1, input:'HDMI 1', app:'Home', playing:false, favourites:['Netflix','YouTube'],
             picture:'Standard', sound:'Standard', simulated:true };
  }
  function tvCapability(state, cap) {
    var p = TV_PROFILES[state.profile] || TV_PROFILES.generic;
    return p.capabilities.indexOf(cap) !== -1;
  }
  function applyTvCommand(state, cmd) {
    var s = Object.assign(createTvState(state && state.profile), clone(state || {}));
    cmd = cmd || {};
    var command = String(cmd.command || '');
    function result(ok, message) {
      return { ok:ok, state:s, message:message, simulated:true,
               transport:(TV_PROFILES[s.profile] || {}).transport || 'simulated' };
    }
    if (command === 'power_on' || command === 'power_toggle' && !s.power) {
      s.power = true; return result(true, '📺 TV on (simulated · ' + TV_PROFILES[s.profile].label + ')');
    }
    if (command === 'power_off' || command === 'power_toggle') {
      s.power = false; s.playing = false; return result(true, '📺 TV off (simulated)');
    }
    if (!s.power) { s.power = true; } // app/volume commands wake a smart TV in the demo
    if (command === 'volume_up') { s.volume = Math.min(100, s.volume + (cmd.step || 5)); s.muted = false; }
    else if (command === 'volume_down') { s.volume = Math.max(0, s.volume - (cmd.step || 5)); }
    else if (command === 'volume_set') { s.volume = Math.max(0, Math.min(100, +cmd.volume || 0)); s.muted = s.volume === 0; }
    else if (command === 'mute') { s.muted = true; }
    else if (command === 'unmute') { s.muted = false; }
    else if (command === 'channel_up') { s.channel = Math.min(999, s.channel + 1); s.app = 'Live TV'; }
    else if (command === 'channel_down') { s.channel = Math.max(1, s.channel - 1); s.app = 'Live TV'; }
    else if (command === 'channel_set') { s.channel = Math.max(1, Math.min(999, +cmd.channel || 1)); s.app = 'Live TV'; }
    else if (command === 'input') { s.input = String(cmd.input || 'HDMI 1').slice(0, 24); }
    else if (command === 'open_app') {
      if (!tvCapability(s, 'apps')) return result(false, '📺 This TV profile cannot launch apps directly; use IR/CEC navigation or a streaming stick.');
      s.app = String(cmd.app || 'Home').slice(0, 40); s.playing = true;
      return result(true, '📺 Opening ' + s.app + ' on TV (simulated)');
    }
    else if (command === 'play') { s.playing = true; }
    else if (command === 'pause') { s.playing = false; }
    else if (command === 'play_pause') { s.playing = !s.playing; }
    else if (command === 'favourite') {
      var fav = String(cmd.app || s.app || '').slice(0, 40);
      if (fav && s.favourites.indexOf(fav) === -1) s.favourites.push(fav);
      return result(true, '⭐ Saved ' + fav + ' to TV favourites (simulated)');
    }
    else if (command === 'open_favourite') {
      var pick = s.favourites[0] || 'Netflix';
      return applyTvCommand(s, { command:'open_app', app:pick });
    }
    else if (command === 'picture') { s.picture = String(cmd.mode || 'Movie').slice(0, 24); }
    else if (command === 'sound') { s.sound = String(cmd.mode || 'Cinema').slice(0, 24); }
    else if (['nav_up','nav_down','nav_left','nav_right','nav_ok','back','home','menu'].indexOf(command) !== -1) {
      return result(true, '📺 TV ' + command.replace('nav_', '').toUpperCase() + ' (simulated)');
    }
    else return result(false, '📺 I no sabi that TV command yet.');
    return result(true, '📺 TV ' + (s.power ? 'on' : 'off') + ' · Volume ' + (s.muted ? 'muted' : s.volume) +
      ' · ' + s.app + ' · Channel ' + s.channel + ' · ' + s.input + (s.playing ? ' · Playing' : ' · Paused') + ' (simulated)');
  }

  var api = { TRIGGERS:TRIGGERS, ACTION_TYPES:ACTION_TYPES, DEFAULT_ROUTINES:DEFAULT_ROUTINES,
    createRoutine:createRoutine, sanitizeAction:sanitizeAction, triggerMatches:triggerMatches,
    conditionsPass:conditionsPass, planExecution:planExecution, matchingRoutines:matchingRoutines,
    duplicateRoutine:duplicateRoutine, TV_PROFILES:TV_PROFILES, TV_APPS:TV_APPS,
    createTvState:createTvState, applyTvCommand:applyTvCommand, tvCapability:tvCapability };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.UloRoutines = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* Ụlọ AI simple app (Phase 2.0 PWA) — Home · Rooms · Camera · Ask Ụlọ.
   Devices and camera are SIMULATED. Real control/monitoring arrives with
   the Ụlọ Bridge hub in the home (docs/ARCHITECTURE_V2.md). */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  var LANGS = {
    igbo:    { tag:'Ụlọ gị. Asụsụ gị.', greet:'Nnọọ n’ụlọ gị', scenes:'Ihe nkiri ụlọ', fav:'Ihe ị na-eji ọtụtụ',
               rooms:'Ime ụlọ', camera:'Igwefoto', alarm:'Mkpu nchekwa', ask:'Jụọ Ụlọ',
               examples:['gbanye ọkụ','gbanyụọ fan','mepee ụzọ','ụra ọma','gbanye alarm','kedu ka ị mere'],
               on:'Ọ dị mma ✅', off:'Emechiela ✅', unknown:'Ndo, aghọtaghị m. Nwaa ọzọ.', hello:'Nnọọ! Kedu ka m ga-esi nyere gị aka?' },
    yoruba:  { tag:'Ilé rẹ. Èdè rẹ.', greet:'Ẹ kú abọ̀ sí ilé', scenes:'Àwọn ìṣẹ̀lẹ̀ ilé', fav:'Àwọn ohun tí o ń lò jù',
               rooms:'Àwọn yàrá', camera:'Kámẹ́rà', alarm:'Ìkìlọ̀ ààbò', ask:'Béèrè lọ́wọ́ Ụlọ',
               examples:['tan ìmọ́lẹ̀','pa ìmọ́lẹ̀','ṣí ìlẹ̀kùn','o dáàrọ̀','tan alarm','báwo ni'],
               on:'Ó dára ✅', off:'Mo ti pa á ✅', unknown:'Má bínú, mi ò yé mi. Gbìyànjú mọ́.', hello:'Ẹ kú abọ̀! Báwo ni mo ṣe lè ràn ọ́ lọ́wọ́?' },
    hausa:   { tag:'Gidanka. Harshenka.', greet:'Barka da zuwa gida', scenes:'Yanayin gida', fav:'Abubuwan da kake amfani da su',
               rooms:'Ɗakuna', camera:'Kyamara', alarm:'Ƙararrawa', ask:'Tambayi Ụlọ',
               examples:['kunna haske','kashe fan','bude kofa','sai da safe','kunna alarm','sannu'],
               on:'To, an kunna ✅', off:'An kashe ✅', unknown:'Yi haƙuri, ban gane ba. Sake gwadawa.', hello:'Sannu! Ta yaya zan taimaka?' },
    pidgin:  { tag:'Na your house. Na your language.', greet:'Welcome home o', scenes:'Wetin you wan run?', fav:'Things wey you dey use pass',
               rooms:'Rooms dem', camera:'Kamera', alarm:'Alarm', ask:'Ask Ụlọ',
               examples:['put on light','abeg off light','NEPA don go','how far','arm alarm','who dey gate'],
               on:'Correct ✅ e don on:', off:'Correct ✅ e don off:', unknown:'No vex, I no understand that one. Abeg try am again.', hello:'How far! Wetin you wan make I do for you?' },
    english: { tag:'Your Home. Your Language.', greet:'Welcome home', scenes:'Scenes', fav:'Favourites',
               rooms:'Rooms', camera:'Camera', alarm:'Alarm', ask:'Ask Ụlọ',
               examples:['turn on the light','turn off fan','good night','arm alarm','check camera','good evening'],
               on:'Done ✅', off:'Done, switched off ✅', unknown:'Sorry, I did not understand. Try again.', hello:'Welcome! How can I help?' }
  };

  var DEVICES = [
    { id:'light',  icon:'💡', name:'Parlour Light', room:'Parlour',  fav:true },
    { id:'fan',    icon:'🌀', name:'Parlour Fan',   room:'Parlour',  fav:true },
    { id:'tv',     icon:'📺', name:'TV',            room:'Parlour',  fav:true },
    { id:'ac',     icon:'❄️', name:'AC',            room:'Bedroom',  fav:true },
    { id:'door',   icon:'🚪', name:'Gate',          room:'Compound', fav:true, openable:true },
    { id:'socket', icon:'🔌', name:'Smart Socket',  room:'Kitchen',  fav:true },
    { id:'bedlight', icon:'🛏️', name:'Bedroom Light', room:'Bedroom' },
    { id:'pump',   icon:'💧', name:'Water Pump',    room:'Compound' },
    { id:'fridge', icon:'🧊', name:'Fridge',        room:'Kitchen' },
    { id:'lock',   icon:'🔐', name:'Front Door Lock', room:'Parlour', openable:true }
  ];
  var SCENES = [
    { id:'welcome-home', icon:'🏠', name:'Welcome Home' },
    { id:'movie-night',  icon:'🎬', name:'Movie Night' },
    { id:'good-night',   icon:'🌙', name:'Good Night' },
    { id:'nepa-don-go',  icon:'🔋', name:'NEPA Don Go' },
    { id:'generator',    icon:'⛽', name:'Generator' }
  ];

  var state = { lang:'english', power:'nepa', arm:'disarmed', devices:{}, events:[] };
  try {
    var saved = JSON.parse(localStorage.getItem('ulo-simple-app') || '{}');
    if (saved.lang && LANGS[saved.lang]) state.lang = saved.lang;
    if (saved.devices) state.devices = saved.devices;
    if (saved.arm) state.arm = saved.arm;
  } catch (e) { /* fresh state */ }
  DEVICES.forEach(function (d) { if (state.devices[d.id] === undefined) state.devices[d.id] = (d.id === 'fridge' || d.id === 'lock'); });
  function save() {
    try { localStorage.setItem('ulo-simple-app', JSON.stringify({ lang:state.lang, devices:state.devices, arm:state.arm })); } catch (e) {}
  }
  function L() { return LANGS[state.lang] || LANGS.english; }
  function t(en, pcm) { return state.lang === 'pidgin' ? pcm : en; } // Pidgin stays Pidgin all through (Philip Nuhu feedback)
  function device(id) { return DEVICES.filter(function (d) { return d.id === id; })[0]; }
  function nowTime() { return new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }); }

  /* ---------- views ---------- */
  function show(view) {
    $$('.view').forEach(function (v) { v.classList.toggle('active', v.id === 'view-' + view); });
    $$('.bottomnav button').forEach(function (b) { b.classList.toggle('active', b.dataset.view === view); });
    window.scrollTo(0, 0);
  }
  $$('.bottomnav button').forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.view); }); });
  $('#securityCard').addEventListener('click', function () { show('camera'); });

  /* ---------- devices ---------- */
  function tile(d) {
    var on = !!state.devices[d.id];
    var label = d.openable ? (on ? 'LOCKED/CLOSED' : 'OPEN') : (on ? 'ON' : 'OFF');
    return '<button type="button" class="tile' + (on ? ' on' : '') + '" data-device="' + d.id +
      '" aria-pressed="' + on + '"><span class="state">' + label + '</span><span class="icon">' + d.icon +
      '</span><strong>' + d.name + '</strong><small>' + d.room + '</small></button>';
  }
  function renderDevices() {
    $('#favTiles').innerHTML = DEVICES.filter(function (d) { return d.fav; }).map(tile).join('');
    var rooms = [];
    DEVICES.forEach(function (d) { if (rooms.indexOf(d.room) === -1) rooms.push(d.room); });
    $('#roomList').innerHTML = rooms.map(function (r) {
      return '<div class="room"><h2>' + r + '</h2><div class="tiles">' +
        DEVICES.filter(function (d) { return d.room === r; }).map(tile).join('') + '</div></div>';
    }).join('');
    $$('[data-device]').forEach(function (b) {
      b.addEventListener('click', function () { toggleDevice(b.dataset.device); });
    });
  }
  function toggleDevice(id, force) {
    state.devices[id] = force !== undefined ? force : !state.devices[id];
    save(); renderDevices();
    return state.devices[id];
  }

  /* ---------- scenes & power ---------- */
  function renderScenes() {
    $('#sceneRow').innerHTML = SCENES.map(function (s) {
      return '<button type="button" data-scene="' + s.id + '">' + s.icon + ' ' + s.name + '</button>';
    }).join('');
    $$('[data-scene]').forEach(function (b) {
      b.addEventListener('click', function () { runScene(b.dataset.scene); say(sceneReply(b.dataset.scene)); });
    });
  }
  function runScene(id) {
    if (id === 'welcome-home') { toggleDevice('light', true); toggleDevice('fan', true); }
    if (id === 'movie-night')  { toggleDevice('tv', true); toggleDevice('light', false); toggleDevice('ac', true); }
    if (id === 'good-night')   { toggleDevice('light', false); toggleDevice('tv', false); toggleDevice('fan', true); setArm('home'); }
    if (id === 'nepa-don-go')  { setPower('inverter'); toggleDevice('ac', false); toggleDevice('pump', false); }
    if (id === 'generator')    { setPower('generator'); }
    renderDevices();
  }
  function sceneReply(id) {
    var s = SCENES.filter(function (x) { return x.id === id; })[0];
    var pcm = { 'welcome-home':'Welcome home o','movie-night':'Movie night don set','good-night':'Good night o, sleep well','nepa-don-go':'NEPA don go, inverter don carry am','generator':'Generator mode don set' };
    if (state.lang === 'pidgin') return 'Correct ✅ ' + (pcm[id] || id) + '.';
    return (s ? s.icon + ' ' + s.name : id) + ' ✅';
  }
  function setPower(p) {
    state.power = p;
    $('#powerLine').textContent = p === 'nepa' ? '⚡ NEPA dey · Inverter 86%'
      : p === 'inverter' ? t('🔋 NEPA don go · Inverter 86% · load-shedding on','🔋 NEPA don go · Inverter na 86% · I don off heavy load')
      : t('⛽ Generator mode · fuel 62%','⛽ Generator dey run · fuel na 62%');
    $('#powerToggle').textContent = p === 'nepa' ? 'NEPA don go' : 'NEPA don come';
  }
  $('#powerToggle').addEventListener('click', function () {
    if (state.power === 'nepa') { runScene('nepa-don-go'); say(t('🔋 Inverter mode. AC and pump off to save battery.','🔋 Inverter don carry am. I don off AC and pump make battery last.')); }
    else { setPower('nepa'); say(t('⚡ NEPA don come!','⚡ NEPA don come o! Inverter dey charge now.')); }
  });

  /* ---------- camera & alarm (simulated) ---------- */
  function logEvent(text) {
    state.events.unshift({ text:text, time:nowTime() });
    $('#eventList').innerHTML = state.events.slice(0, 8).map(function (e) {
      return '<li>' + e.text + '<small>' + e.time + ' · simulated</small></li>';
    }).join('');
  }
  function renderArm() {
    $$('[data-arm]').forEach(function (b) { b.classList.toggle('active', b.dataset.arm === state.arm); });
    var armed = state.arm !== 'disarmed';
    $('#secTitle').textContent = armed ? t('Alarm armed · ','Alarm don set · ') + (state.arm === 'home' ? t('Home','For house') : t('Away','Nobody for house')) : t('Alarm disarmed','Alarm never set');
    $('#secSub').textContent = armed ? t('Gate camera monitoring · tap for Camera','Gate kamera dey watch · tap make you see am') : t('Tap to open Camera & security','Tap make you open kamera and security');
    $('#secIcon').textContent = armed ? '🛡️' : '🔓';
    $('#securityCard').classList.toggle('armed', armed);
    save();
  }
  function setArm(mode) {
    state.arm = mode; renderArm();
    logEvent(mode === 'disarmed' ? t('🔓 Alarm disarmed','🔓 Alarm don off') : t('🛡️ Alarm armed (','🛡️ Alarm don set (') + mode + ')');
  }
  $$('[data-arm]').forEach(function (b) { b.addEventListener('click', function () { setArm(b.dataset.arm); }); });

  var alertActive = false;
  function cameraEvent(kind) {
    var person = $('#person'), box = $('#motionBox');
    person.classList.add('show'); box.hidden = false;
    $('#feedStatus').textContent = kind === 'intruder' ? t('⚠️ Person at the gate — checking…','⚠️ Person dey gate — make I check am…') : t('Motion detected at the gate','Something don move for gate');
    setTimeout(function () { person.classList.remove('show'); box.hidden = true;
      if (!alertActive) $('#feedStatus').textContent = t('Monitoring… no motion','I dey watch… nothing dey move'); }, 6000);

    if (kind === 'motion') { logEvent(t('📷 Motion at gate camera','📷 Something move for gate kamera')); return; }
    if (state.arm === 'disarmed') {
      logEvent(t('📷 Person at gate (alarm disarmed — no siren)','📷 Person dey gate (alarm never set — siren no go blow)'));
      say(t('📷 Person dey gate. Alarm disarmed, so no siren.','📷 Person dey gate o. Alarm never set, na why siren no blow.'));
      return;
    }
    alertActive = true;
    $('#alertBox').hidden = false;
    $('#camBadge').hidden = false;
    $('#securityCard').classList.add('alerting');
    $('#feedStatus').textContent = t('🚨 INTRUDER ALERT — siren sounding (simulated)','🚨 WAHALA FOR GATE — siren dey blow (na demo)');
    $('#secTitle').textContent = t('🚨 Intruder alert at gate','🚨 Person wey no suppose dey gate don show');
    logEvent(t('🚨 Intruder alert — person at gate, siren + snapshot sent (simulated)','🚨 Alert for gate — person dey there, siren and picture don go (na demo)'));
    toggleDevice('light', true); renderDevices();
    beep();
  }
  function clearAlert(note) {
    alertActive = false;
    $('#alertBox').hidden = true;
    $('#camBadge').hidden = true;
    $('#securityCard').classList.remove('alerting');
    $('#feedStatus').textContent = t('Monitoring… no motion','I dey watch… nothing dey move');
    renderArm(); logEvent(note);
  }
  $('#motionBtn').addEventListener('click', function () { cameraEvent('motion'); });
  $('#intruderBtn').addEventListener('click', function () { cameraEvent('intruder'); });
  $('#ackBtn').addEventListener('click', function () { clearAlert(t('✅ Alert acknowledged by owner','✅ Owner don see the alert')); });
  $('#falseBtn').addEventListener('click', function () { clearAlert(t('ℹ️ Marked “not an intruder” — Ụlọ learns this zone','ℹ️ No be intruder — Ụlọ go remember this side')); });
  function beep() {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.35, 0.7].forEach(function (t) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 880; g.gain.value = 0.04;
        o.connect(g); g.connect(ctx.destination);
        o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.25);
      });
    } catch (e) { /* visual alarm still shows */ }
  }
  setInterval(function () { $('#feedClock').textContent = new Date().toLocaleTimeString(); }, 1000);

  /* ---------- Ask Ụlọ ---------- */
  function bubble(text, who) {
    var div = document.createElement('div');
    div.className = 'msg ' + who; div.textContent = text;
    $('#chat').appendChild(div); div.scrollIntoView({ block:'nearest' });
  }
  function say(text) { bubble(text, 'ai'); }
  function handleCommand(raw) {
    bubble(raw, 'me');
    try { var n = (+localStorage.getItem('ulo-try-count') || 0) + 1; localStorage.setItem('ulo-try-count', n);
      var tc = $('#tryCount'); if (tc) tc.textContent = t('Commands you have tried on this device: ','Commands wey you don try for this phone: ') + n + t(' (counted only here, never sent anywhere)',' (na only for here we count am, e no dey go anywhere)'); } catch (e) {}
    var p = window.UloParser.parseCommand(raw, { preferredLanguage: state.lang });
    var d = p.device ? device(p.device) : null;
    if (p.intent === 'greeting') return say(L().hello);
    if (p.intent === 'scene') { runScene(p.scene); return say(sceneReply(p.scene)); }
    if (p.intent === 'energy_status') return say($('#powerLine').textContent + t(' · Prepaid ₦4,250 (simulated)',' · Prepaid na ₦4,250 (na demo)'));
    if (p.intent === 'arm_alarm') { setArm('away'); return say(t('🛡️ Alarm armed. Gate camera dey watch.','🛡️ Alarm don set. Gate kamera dey watch well-well.')); }
    if (p.intent === 'disarm_alarm') { setArm('disarmed'); clearAlert(t('🔓 Alarm disarmed by voice (app-confirmed in real home)','🔓 Na voice off alarm (for real house, app go confirm am)')); return say(t('🔓 Alarm disarmed.','🔓 Alarm don off. No wahala.')); }
    if (p.intent === 'camera_status') { show('camera'); return say(alertActive ? t('🚨 Person dey gate — alert active!','🚨 Person dey gate o — alert still dey on!') : t('📷 Gate camera clear. No intruder.','📷 Gate kamera clear. Nobody dey there.')); }
    if ((p.intent === 'turn_on' || p.intent === 'turn_off') && d) {
      toggleDevice(d.id, p.intent === 'turn_on');
      return say((p.intent === 'turn_on' ? L().on : L().off) + ' ' + d.icon + ' ' + d.name);
    }
    if ((p.intent === 'open' || p.intent === 'close') && (d || true)) {
      var target = d && d.openable ? d : device('door');
      toggleDevice(target.id, p.intent === 'close');
      return say(state.lang === 'pidgin' ? (p.intent === 'open' ? '🔓 I don open ' : '🔐 I don close/lock ') + target.name + ' (na demo)' : (p.intent === 'open' ? '🔓 Opened ' : '🔐 Closed/locked ') + target.name + ' (simulated)');
    }
    if (p.intent === 'device_query' && d) return say(state.lang === 'pidgin' ? d.icon + ' ' + d.name + ' dey ' + (state.devices[d.id] ? 'ON' : 'OFF') + ' now.' : d.icon + ' ' + d.name + ' is ' + (state.devices[d.id] ? 'ON' : 'OFF'));
    return say(L().unknown);
  }
  $('#cmdForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('#cmdInput').value.trim(); if (!v) return;
    $('#cmdInput').value = ''; handleCommand(v);
  });
  $('#micBtn').addEventListener('click', function () {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { say(t('🎤 Voice input no dey this browser — type am instead.','🎤 Voice no dey work for this browser — abeg type am.')); return; }
    var r = new SR();
    r.lang = { igbo:'ig-NG', yoruba:'yo-NG', hausa:'ha-NG', pidgin:'en-NG', english:'en-NG' }[state.lang];
    r.onresult = function (e) { handleCommand(e.results[0][0].transcript); };
    r.onerror = function () { say(t('🎤 I no hear well — try again.','🎤 I no hear you well — abeg try again.')); };
    r.start();
  });

  /* ---------- language ---------- */
  function renderLang() {
    var l = L();
    $('#langSelect').value = state.lang;
    $('#tagline').textContent = l.tag;
    $('#greeting').textContent = l.greet;
    $('#scenesTitle').textContent = l.scenes;
    $('#favTitle').textContent = l.fav;
    $('#roomsTitle').textContent = l.rooms;
    $('#cameraTitle').textContent = l.camera;
    $('#alarmTitle').textContent = l.alarm;
    $('#askTitle').textContent = l.ask;
    $('#exampleChips').innerHTML = l.examples.map(function (x) {
      return '<button type="button" data-example="' + x + '">' + x + '</button>';
    }).join('');
    $$('[data-example]').forEach(function (b) {
      b.addEventListener('click', function () { handleCommand(b.dataset.example); });
    });
    var nav = $$('.bottomnav small');
    if (nav.length === 4) { nav[0].textContent = t('Home','House'); nav[1].textContent = t('Rooms','Rooms dem'); nav[2].textContent = t('Camera','Kamera'); nav[3].textContent = t('Ask Ụlọ','Ask Ụlọ'); }
    $('#sendBtn').textContent = t('Send','Send am');
    $('#cmdInput').placeholder = state.lang === 'pidgin' ? 'Try am: put on light' : 'Try: gbanye ọkụ';
    $('#askHint').textContent = t('Talk to Ụlọ in your language. In the real home, this brain lives in the Ụlọ Bridge.','Talk to Ụlọ for your own language. For real house, na inside Ụlọ Bridge this brain go dey.');
    $('#ackBtn').textContent = t('I don see am','I don see am');
    $('#falseBtn').textContent = t('Not an intruder','No be intruder');
    $('#alertTitle').textContent = t('🚨 Intruder alert','🚨 Wahala for gate');
    $('#alertText').textContent = t('Person detected at the gate while alarm is armed.','Person dey gate and alarm don set.');
    renderArm(); setPower(state.power);
    save();
  }
  $('#langSelect').addEventListener('change', function () { state.lang = this.value; renderLang(); say(L().hello); });

  /* ---------- PWA ---------- */
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferredInstall = e; $('#installBtn').hidden = false;
  });
  $('#installBtn').addEventListener('click', function () {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    deferredInstall.userChoice.then(function () { $('#installBtn').hidden = true; deferredInstall = null; });
  });
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* demo still works online */ });
  }

  /* ---------- init ---------- */
  renderLang(); renderDevices(); renderScenes(); renderArm(); setPower('nepa');
  logEvent(t('📷 Gate camera connected (simulated)','📷 Gate kamera don connect (na demo)'));
  say(L().hello);
})();

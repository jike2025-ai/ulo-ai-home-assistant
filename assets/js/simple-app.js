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
               examples:['put on light','abeg off light','NEPA don go','how far','arm alarm','who dey gate','open Netflix','volume up','prayer time','Nkechi is calling','my briefing'],
               on:'Correct ✅ e don on:', off:'Correct ✅ e don off:', unknown:'No vex, I no understand that one. Abeg try am again.', hello:'How far! Wetin you wan make I do for you?' },
    english: { tag:'Your Home. Your Language.', greet:'Welcome home', scenes:'Scenes', fav:'Favourites',
               rooms:'Rooms', camera:'Camera', alarm:'Alarm', ask:'Ask Ụlọ',
               examples:['turn on the light','turn off fan','good night','arm alarm','check camera','open Netflix','volume up','morning briefing','Nkechi is calling','my briefing'],
               on:'Done ✅', off:'Done, switched off ✅', unknown:'Sorry, I did not understand. Try again.', hello:'Welcome! How can I help?' }
  };

  /* Replies follow the language detected in each utterance (parser.js),
     overriding the selected UI/default language for that reply only. */
  var REPLY = {
    igbo: { scene:{'welcome-home':'Nnọọ n’ụlọ gị','movie-night':'Ihe nkiri abalị adịla njikere','good-night':'Ụra ọma, hie ụra nke ọma','nepa-don-go':'Ọkụ agaa, inverter eburula ya','generator':'Ụdị generator adịla njikere'},
      energy:function(power){return (power==='nepa'?'⚡ Ọkụ NEPA dị':'🔋 Inverter na-arụ ọrụ')+' · Inverter 86% · Prepaid ₦4,250 (ihe ngosi)';},
      armed:'🛡️ Alarm agbanyela. Igwefoto ọnụ ụzọ na-ele anya.', disarmed:'🔓 Alarm agbanyụọla. Ọ dịghị nsogbu.',
      cameraClear:'📷 Igwefoto ọnụ ụzọ dị ọcha. Ọ dịghị onye mbịarambịa.', cameraAlert:'🚨 Mmadụ nọ n’ọnụ ụzọ — mkpu na-arụ ọrụ!',
      opened:function(n){return '🔓 Emepeela '+n+' (ihe ngosi)';}, closed:function(n){return '🔐 Emechiela '+n+' (ihe ngosi)';},
      state:function(n,on){return n+(on?' agbanyela.':' agbanyụọla.');},
      tried:function(n){return 'Iwu ị nwara na ngwaọrụ a: '+n+' (a na-agụ ya naanị ebe a, anaghị eziga ya ebe ọ bụla)';},
      micError:'🎤 Voice adịghị na browser a — dee ya.', noHear:'🎤 Anụghị m nke ọma — nwaa ọzọ.' },
    yoruba: { scene:{'welcome-home':'Ẹ kú abọ̀ sí ilé','movie-night':'Àkókò fíìmù ti ṣetán','good-night':'O dáàrọ̀, sùn dáadáa','nepa-don-go':'Iná ti lọ, inverter ti gbé e','generator':'Ìpò generator ti ṣetán'},
      energy:function(power){return (power==='nepa'?'⚡ Iná NEPA wà':'🔋 Inverter ń ṣiṣẹ́')+' · Inverter 86% · Prepaid ₦4,250 (àfihàn)';},
      armed:'🛡️ Alarm ti tàn. Kámẹ́rà ẹnu ọ̀nà ń ṣọ́.', disarmed:'🔓 Alarm ti pa. Kò sí ìṣòro.',
      cameraClear:'📷 Kámẹ́rà ẹnu ọ̀nà mọ́. Kò sí olè.', cameraAlert:'🚨 Ènìyàn wà ní ẹnu ọ̀nà — ìkìlọ̀ ń ṣiṣẹ́!',
      opened:function(n){return '🔓 Mo ti ṣí '+n+' (àfihàn)';}, closed:function(n){return '🔐 Mo ti tì '+n+' (àfihàn)';},
      state:function(n,on){return n+(on?' ti tàn.':' ti pa.');},
      tried:function(n){return 'Àwọn àṣẹ tí o ti dán wò lórí ẹ̀rọ yìí: '+n+' (níbí nìkan ni a ń kà á, a kì í rán an sí ibikíbi)';},
      micError:'🎤 Ohùn kò sí nínú browser yìí — kọ ọ́ sílẹ̀.', noHear:'🎤 Mi ò gbọ́ dáadáa — gbìyànjú mọ́.' },
    hausa: { scene:{'welcome-home':'Barka da zuwa gida','movie-night':'Lokacin fim ya shirya','good-night':'Sai da safe, ka kwanta lafiya','nepa-don-go':'Wuta ta tafi, inverter ya dauka','generator':'Yanayin janareto ya shirya'},
      energy:function(power){return (power==='nepa'?'⚡ Wutar NEPA tana nan':'🔋 Inverter yana aiki')+' · Inverter 86% · Prepaid ₦4,250 (gwaji)';},
      armed:'🛡️ An kunna ƙararrawa. Kyamarar ƙofa tana kallo.', disarmed:'🔓 An kashe ƙararrawa. Babu matsala.',
      cameraClear:'📷 Kyamarar ƙofa babu kowa. Babu mai kutse.', cameraAlert:'🚨 Mutum yana ƙofa — faɗakarwa tana aiki!',
      opened:function(n){return '🔓 An bude '+n+' (gwaji)';}, closed:function(n){return '🔐 An rufe '+n+' (gwaji)';},
      state:function(n,on){return n+(on?' yana kunne.':' a kashe yake.');},
      tried:function(n){return 'Umarni da ka gwada a wannan na’ura: '+n+' (ana ƙirgawa a nan kawai, ba a aika ko’ina)';},
      micError:'🎤 Murya babu a wannan browser — rubuta shi.', noHear:'🎤 Ban ji da kyau ba — sake gwadawa.' },
    pidgin: { scene:{'welcome-home':'Welcome home o','movie-night':'Movie night don set','good-night':'Good night o, sleep well','nepa-don-go':'NEPA don go, inverter don carry am','generator':'Generator mode don set'},
      energy:function(power){return (power==='nepa'?'⚡ NEPA dey':'🔋 Inverter dey carry am')+' · Inverter na 86% · Prepaid na ₦4,250 (na demo)';},
      armed:'🛡️ Alarm don set. Gate kamera dey watch well-well.', disarmed:'🔓 Alarm don off. No wahala.',
      cameraClear:'📷 Gate kamera clear. Nobody dey there.', cameraAlert:'🚨 Person dey gate o — alert still dey on!',
      opened:function(n){return '🔓 I don open '+n+' (na demo)';}, closed:function(n){return '🔐 I don close/lock '+n+' (na demo)';},
      state:function(n,on){return n+' dey '+(on?'ON':'OFF')+' now.';},
      tried:function(n){return 'Commands wey you don try for this phone: '+n+' (na only for here we count am, e no dey go anywhere)';},
      micError:'🎤 Voice no dey work for this browser — abeg type am.', noHear:'🎤 I no hear you well — abeg try again.' },
    english: { scene:{'welcome-home':'Welcome home','movie-night':'Movie night is set','good-night':'Good night, sleep well','nepa-don-go':'NEPA is out, inverter has taken over','generator':'Generator mode is set'},
      energy:function(power){return (power==='nepa'?'⚡ NEPA power is on':'🔋 Inverter is supplying power')+' · Inverter 86% · Prepaid ₦4,250 (simulated)';},
      armed:'🛡️ Alarm armed. Gate camera is watching.', disarmed:'🔓 Alarm disarmed.',
      cameraClear:'📷 Gate camera clear. No intruder.', cameraAlert:'🚨 Person at the gate — alert active!',
      opened:function(n){return '🔓 Opened '+n+' (simulated)';}, closed:function(n){return '🔐 Closed/locked '+n+' (simulated)';},
      state:function(n,on){return n+' is '+(on?'ON':'OFF');},
      tried:function(n){return 'Commands you have tried on this device: '+n+' (counted only here, never sent anywhere)';},
      micError:'🎤 Voice input is not available in this browser — type it instead.', noHear:'🎤 I did not hear clearly — try again.' }
  };
  function replyPack(lang) { return REPLY[lang] || REPLY.english; }

  var DEVICES = [
    { id:'light',  icon:'LT', name:'Parlour Light', room:'Parlour',  fav:true },
    { id:'fan',    icon:'FN', name:'Parlour Fan',   room:'Parlour',  fav:true },
    { id:'tv',     icon:'TV', name:'TV',            room:'Parlour',  fav:true },
    { id:'ac',     icon:'AC', name:'AC',            room:'Bedroom',  fav:true },
    { id:'door',   icon:'GT', name:'Gate',          room:'Compound', fav:true, openable:true },
    { id:'socket', icon:'SK', name:'Smart Socket',  room:'Kitchen',  fav:true },
    { id:'bedlight', icon:'BL', name:'Bedroom Light', room:'Bedroom' },
    { id:'pump',   icon:'WP', name:'Water Pump',    room:'Compound' },
    { id:'fridge', icon:'FR', name:'Fridge',        room:'Kitchen' },
    { id:'lock',   icon:'LK', name:'Front Door Lock', room:'Parlour', openable:true }
  ];
  var ICONS = {
    light:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c1 1 1 1.5 1 2.500h6c0-1 0-1.500 1-2.500A6 6 0 0 0 12 3Z"/>',
    fan:'<circle cx="12" cy="12" r="2"/><path d="M12 10c-2-6 4-8 4-4 0 2-2 3-4 4M14 12c6-2 8 4 4 4-2 0-3-2-4-4M12 14c2 6-4 8-4 4 0-2 2-3 4-4M10 12c-6 2-8-4-4-4 2 0 3 2 4 4"/>',
    tv:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/>',
    ac:'<rect x="3" y="5" width="18" height="8" rx="2"/><path d="M7 10h10M7 16l-1 3M12 16v3M17 16l1 3"/>',
    door:'<path d="M3 21V8l9-4 9 4v13M7 21V11M12 21V11M17 21V11"/>',
    socket:'<rect x="4" y="4" width="16" height="16" rx="5"/><path d="M9 10v3M15 10v3"/>',
    bedlight:'<path d="M8 3h8l3 8H5l3-8ZM12 11v9M8 21h8"/>',
    pump:'<path d="M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11Z"/>',
    fridge:'<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 10h12M9 6v2M9 13v3"/>',
    lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
  };
  var SCENES = [
    { id:'welcome-home', icon:'WH', name:'Welcome Home' },
    { id:'movie-night',  icon:'MN', name:'Movie Night' },
    { id:'good-night',   icon:'GN', name:'Good Night' },
    { id:'nepa-don-go',  icon:'NEPA', name:'NEPA Don Go' },
    { id:'generator',    icon:'GEN', name:'Generator' }
  ];

  var SCENE_ICONS = {
    'welcome-home':'<path d="m4 11 8-7 8 7"/><path d="M6 9.500V20h12V9.500"/><path d="M10 20v-5h4v5"/>',
    'movie-night':'<rect x="3" y="9" width="18" height="11" rx="2"/><path d="m3 9 17-5 1 3M8 7.500 11 9M13 6l3 3"/>',
    'good-night':'<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z"/>',
    'nepa-don-go':'<path d="M13 2 4 14h7l-1 8 9-12h-7Z"/>',
    'generator':'<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M7 7V4h5v3M13 10l-3 4h4l-3 4"/>'
  };

  var state = { lang:'english', power:'nepa', arm:'disarmed', devices:{}, events:[], tv:null, routines:null, routineHistory:[], reminders:[], assistant:null };
  try {
    var saved = JSON.parse(localStorage.getItem('ulo-simple-app') || '{}');
    if (saved.power) state.power = saved.power;
    if (saved.reminders) state.reminders = saved.reminders;
    if (saved.lang && LANGS[saved.lang]) state.lang = saved.lang;
    if (saved.devices) state.devices = saved.devices;
    if (saved.arm) state.arm = saved.arm;
    if (saved.tv) state.tv = saved.tv;
    if (saved.routines) state.routines = saved.routines;
    if (saved.routineHistory) state.routineHistory = saved.routineHistory;
    if (saved.assistant) state.assistant = saved.assistant;
  } catch (e) { /* fresh state */ }
  DEVICES.forEach(function (d) { if (state.devices[d.id] === undefined) state.devices[d.id] = (d.id === 'fridge' || d.id === 'lock'); });
  function save() {
    try { localStorage.setItem('ulo-simple-app', JSON.stringify({ power:state.power, reminders:state.reminders, lang:state.lang, devices:state.devices, arm:state.arm, tv:state.tv, routines:state.routines, routineHistory:state.routineHistory, assistant:state.assistant })); } catch (e) {}
  }
  function L() { return LANGS[state.lang] || LANGS.english; }
  function t(en, pcm, lang) { return (lang || state.lang) === 'pidgin' ? pcm : en; } // Pidgin stays Pidgin all through (Philip Nuhu feedback)
  /* ---------- accounts, profile, settings & self-learning ----------
     Local-first simulation (accounts.js): email signup/login with salted
     PBKDF2 password hashes, feature-limited guest (no time limit), member profile/settings and
     opt-in learning. Real server accounts arrive in Phase 2.3. */
  var AC = window.UloAccounts;
  var accountStore = AC ? AC.createStore({}) : null;
  try {
    if (AC) accountStore = AC.createStore(JSON.parse(localStorage.getItem('ulo-accounts-v1') || '{}'));
  } catch (e) { /* fresh account store */ }
  function saveAccounts() {
    try { localStorage.setItem('ulo-accounts-v1', JSON.stringify(accountStore)); } catch (e) {}
  }
  var FORGET_KEY = 'ulo-forget-on-close', booted = false;
  function accountStatus() { return AC ? AC.sessionStatus(accountStore) : { signedIn:false }; }
  function requireMember(capability) {
    if (!AC) return true;
    if (AC.can(accountStore, capability)) return true;
    say(AC.gateMessage(capability));
    if (accountStatus().signedIn) show('profile'); else showOnboarding('signup');
    return false;
  }
  function recordLearning(event) {
    if (!AC) return;
    var res = AC.recordInteraction(accountStore, event);
    if (res.learned) { accountStore = res.store; saveAccounts(); renderAccount(); }
  }
  function applyAccountResult(res, goHome) {
    if (!res) return;
    var wasSignedIn = accountStatus().signedIn;
    accountStore = res.store; saveAccounts(); renderAccount();
    if (wasSignedIn && !accountStatus().signedIn) clearPrivateData();
    var el = $('#accountStatus'); if (el) el.textContent = res.message || '';
    var ob = $('#onboardingStatus'); if (ob) ob.textContent = res.ok ? '' : (res.message || '');
    if (res.message) say(res.message);
    if (res.ok && res.user) {
      state.lang = res.user.settings.language; save(); renderLang();
    }
    if (res.ok && goHome) enterApp();
    else if (wasSignedIn && !accountStatus().signedIn) showOnboarding('login');
  }
  function clearPrivateData() {
    if (PA) { state.assistant = PA.createAssistantState({}); pendingHomeAction = null; renderAssistant(); }
    $('#chat').innerHTML = ''; save();
  }
  function accountError() {
    var msg = 'Ụlọ could not secure your password in this browser. Open the app over https and try again.';
    $('#onboardingStatus').textContent = msg; $('#accountStatus').textContent = msg;
  }

  function showOnboarding(tab) {
    document.body.classList.add('auth-locked');
    if (window.UloServices) window.UloServices.close();
    var titles = { signup:['Sign Up','Create an account to get started'],
      login:['Welcome','Log in to continue to your account'],
      guest:['Guest','Look around first. No account needed.'] };
    tab = titles[tab] ? tab : 'signup';
    $$('[data-ob-tab]').forEach(function (b) { b.classList.toggle('active', b.dataset.obTab === tab); });
    $('#onboardingStatus').textContent = '';
    $('#obSignupForm').hidden = tab !== 'signup';
    $('#obLoginForm').hidden = tab !== 'login';
    $('#obGuestPanel').hidden = tab !== 'guest';
    $('#onboardingTitle').textContent = titles[tab][0];
    $('#onboardingSub').textContent = titles[tab][1];
    // On phones each form is its own page; a launch starts on the welcome page.
    obPage(booted ? tab : 'welcome');
    // A launch starts in the dark; coming back from inside the app is already lit.
    if (booted && window.UloLamp) window.UloLamp.light();
    window.scrollTo(0, 0);
  }
  /* "Remember me" unticked: the sign-in lasts until this tab or app is closed. */
  function rememberSignIn(remember) {
    try {
      if (remember) localStorage.removeItem(FORGET_KEY);
      else { localStorage.setItem(FORGET_KEY, '1'); sessionStorage.setItem(FORGET_KEY, '1'); }
    } catch (e) { /* storage blocked: nothing is kept anyway */ }
  }
  function forgetClosedSession() {
    try {
      if (!localStorage.getItem(FORGET_KEY) || sessionStorage.getItem(FORGET_KEY)) return;
      localStorage.removeItem(FORGET_KEY);
    } catch (e) { return; }
    if (accountStatus().signedIn) { accountStore = AC.logout(accountStore).store; saveAccounts(); clearPrivateData(); renderAccount(); }
  }
  function obPage(page) { $('#onboarding').setAttribute('data-page', page); }
  function enterApp() {
    document.body.classList.remove('auth-locked');
    // Drop the form page from history so Back does not return to it.
    if (history.state && history.state.ob) history.back();
    show('home');
  }
  function renderAccount() {
    if (!AC || !$('#accountChip')) return;
    var st = accountStatus();
    var chip = $('#accountChip');
    $('#authPanel').hidden = st.signedIn;
    $('#memberPanel').hidden = !(st.signedIn && st.role === 'member');
    $('#guestPanelActive').hidden = !(st.signedIn && st.role === 'guest');
    if (!st.signedIn) {
      chip.textContent = st.expired ? 'Session ended — sign in / create account'
        : 'Sign in / Create account / Guest';
      if (st.expired && st.message) $('#accountStatus').textContent = st.message;
      return;
    }
    if (st.role === 'guest') {
      chip.textContent = 'Guest · limited features · no time limit — tap for full access';
      $('#guestExpiry').textContent = 'Limited features · no time limit';
      return;
    }
    var u = st.user, p = u.profile, s = u.settings;
    chip.textContent = p.displayName + ' · Member · ' + p.homeName;
    var avatar = $('#profileAvatar');
    avatar.textContent = p.avatarInitials; avatar.style.background = p.avatarColor;
    $('#profileName').textContent = p.displayName;
    $('#profileEmail').textContent = u.email + ' · ' + p.homeName +
      (p.city ? ' · ' + p.city : '');
    $('#pfDisplayName').value = p.displayName;
    $('#pfPreferredName').value = p.preferredName;
    $('#pfHomeName').value = p.homeName;
    $('#pfCity').value = p.city;
    $('#pfRole').value = p.householdRole;
    $('#pfLanguage').value = p.language;
    $('#pfAvatarColor').value = p.avatarColor;
    $('#setVoiceReplies').checked = s.voiceReplies;
    $('#setWakeWord').checked = s.wakeWord;
    $('#setNotifications').checked = s.notifications;
    $('#setLearning').checked = s.learningEnabled;
    $('#setRoutineSuggestions').checked = s.routineSuggestions;
    $('#setPersonalization').checked = s.personalization;
    $('#setQuietHours').value = s.quietHours;
    $('#setTempUnit').value = s.temperatureUnit;
    var ins = AC.learningInsights(u);
    $('#learningSummary').textContent = s.learningEnabled
      ? '🧠 Learning ON for ' + p.preferredName + ': ' + ins.interactions +
        ' interactions' + (ins.topLanguage ? ' · mostly ' + ins.topLanguage.key : '') +
        (ins.topDevice ? ' · favourite device ' + ins.topDevice.key : '') +
        ' · ' + ins.taughtPhrases + ' taught phrase(s). Counts only, on this device.'
      : '🧠 Learning is OFF. Switch it on in Settings and Ụlọ will learn your ' +
        'language, favourite devices, scenes and active hours — tied to your profile.';
    $('#learningSuggestions').innerHTML = (s.routineSuggestions ? ins.suggestions : [])
      .map(function (x) { return '<li>💡 ' + escapeHtml(x) + '</li>'; }).join('');
    $('#taughtList').innerHTML = u.learning.taughtPhrases.map(function (x) {
      return '<li>“' + escapeHtml(x.phrase) + '” → ' + escapeHtml(x.action) +
        '<small>taught phrase · ' + escapeHtml(x.language) + '</small></li>';
    }).join('');
  }
  function initAccounts() {
    if (!AC || !$('#accountChip')) return;
    $('#accountChip').addEventListener('click', function () { show('profile'); });
    $$('[data-ob-tab]').forEach(function (b) {
      b.addEventListener('click', function () { showOnboarding(b.dataset.obTab); });
    });
    $$('[data-ob-switch]').forEach(function (b) {
      b.addEventListener('click', function () { showOnboarding(b.dataset.obSwitch); });
    });
    $('#obSignupForm').addEventListener('submit', function (e) {
      e.preventDefault();
      AC.register(accountStore, { name:$('#obSignupName').value,
        email:$('#obSignupEmail').value, password:$('#obSignupPassword').value,
        language:$('#obSignupLanguage').value, city:$('#obSignupCity').value,
        learningEnabled:$('#obSignupLearning').checked })
        .then(function (res) { $('#obSignupPassword').value = ''; if (res.ok) rememberSignIn(true); applyAccountResult(res, true); }).catch(accountError);
    });
    $('#obLoginForm').addEventListener('submit', function (e) {
      e.preventDefault();
      AC.login(accountStore, { email:$('#obLoginEmail').value,
        password:$('#obLoginPassword').value })
        .then(function (res) { $('#obLoginPassword').value = ''; if (res.ok) rememberSignIn($('#obRemember').checked); applyAccountResult(res, true); }).catch(accountError);
    });
    $$('[data-ob-go]').forEach(function (b) {
      b.addEventListener('click', function () {
        showOnboarding(b.dataset.obGo);
        // A history entry lets the phone's Back button return to the welcome page.
        history.pushState({ ob: b.dataset.obGo }, '');
      });
    });
    $('#obBack').addEventListener('click', function () {
      if (history.state && history.state.ob) history.back(); else obPage('welcome');
    });
    window.addEventListener('popstate', function (e) {
      if (!document.body.classList.contains('auth-locked')) return;
      if (e.state && e.state.ob) showOnboarding(e.state.ob); else obPage('welcome');
    });
    $('#obForgot').addEventListener('click', function () {
      $('#onboardingStatus').textContent = 'Passwords are kept only on this device, so there is no email reset yet. You can create a new account with another email, or continue as guest.';
    });
    $$('[data-ob-social]').forEach(function (b) {
      b.addEventListener('click', function () {
        $('#onboardingStatus').textContent = b.dataset.obSocial + ' sign-in is not available yet. Please use your email for now.';
      });
    });
    $('#obGuestBtn').addEventListener('click', function () {
      applyAccountResult(AC.startGuest(accountStore), true);
    });

    $$('[data-auth-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-auth-tab]').forEach(function (x) { x.classList.toggle('active', x === b); });
        $('#loginForm').hidden = b.dataset.authTab !== 'login';
        $('#signupForm').hidden = b.dataset.authTab !== 'signup';
        $('#guestPanel').hidden = b.dataset.authTab !== 'guest';
      });
    });
    $('#signupForm').addEventListener('submit', function (e) {
      e.preventDefault();
      AC.register(accountStore, { name:$('#signupName').value,
        email:$('#signupEmail').value, password:$('#signupPassword').value,
        language:$('#signupLanguage').value, city:$('#signupCity').value,
        learningEnabled:$('#signupLearning').checked })
        .then(function (res) { $('#signupPassword').value = ''; if (res.ok) rememberSignIn(true); applyAccountResult(res, true); }).catch(accountError);
    });
    $('#loginForm').addEventListener('submit', function (e) {
      e.preventDefault();
      AC.login(accountStore, { email:$('#loginEmail').value,
        password:$('#loginPassword').value })
        .then(function (res) { $('#loginPassword').value = ''; if (res.ok) rememberSignIn(true); applyAccountResult(res, true); }).catch(accountError);
    });
    $('#guestBtn').addEventListener('click', function () {
      applyAccountResult(AC.startGuest(accountStore), true);
    });
    $('#guestEndBtn').addEventListener('click', function () {
      applyAccountResult(AC.logout(accountStore), false);
    });
    $('#guestUpgradeBtn').addEventListener('click', function () {
      applyAccountResult(AC.logout(accountStore), false);
      showOnboarding('signup');
    });
    $('#profileForm').addEventListener('submit', function (e) {
      e.preventDefault();
      applyAccountResult(AC.updateProfile(accountStore, {
        displayName:$('#pfDisplayName').value, preferredName:$('#pfPreferredName').value,
        homeName:$('#pfHomeName').value, city:$('#pfCity').value,
        householdRole:$('#pfRole').value, language:$('#pfLanguage').value,
        avatarColor:$('#pfAvatarColor').value }), false);
    });
    $('#saveSettingsBtn').addEventListener('click', function () {
      applyAccountResult(AC.updateSettings(accountStore, {
        voiceReplies:$('#setVoiceReplies').checked, wakeWord:$('#setWakeWord').checked,
        notifications:$('#setNotifications').checked,
        learningEnabled:$('#setLearning').checked,
        routineSuggestions:$('#setRoutineSuggestions').checked,
        personalization:$('#setPersonalization').checked,
        quietHours:$('#setQuietHours').value, temperatureUnit:$('#setTempUnit').value }), false);
    });
    $('#teachBtn').addEventListener('click', function () {
      var res = AC.teachPhrase(accountStore, { phrase:$('#teachPhrase').value,
        action:$('#teachAction').value });
      if (res.ok) {
        var sel = $('#teachAction');
        res.message = '🧠 Learned: “' + $('#teachPhrase').value.trim() + '” → ' + sel.options[sel.selectedIndex].text + '.';
        $('#teachPhrase').value = '';
      }
      applyAccountResult(res, false);
    });
    $('#forgetBtn').addEventListener('click', function () {
      applyAccountResult(AC.forgetLearning(accountStore), false);
    });
    $('#changePasswordBtn').addEventListener('click', function () {
      AC.changePassword(accountStore, { currentPassword:$('#curPassword').value,
        newPassword:$('#newPassword').value }).then(function (res) {
        $('#curPassword').value = ''; $('#newPassword').value = '';
        applyAccountResult(res, false);
      });
    });
    $('#signOutBtn').addEventListener('click', function () {
      applyAccountResult(AC.logout(accountStore), false);
    });
    $('#deleteAccountBtn').addEventListener('click', function () {
      if (!window.confirm('Delete your account, profile and learning from this device?')) return;
      AC.deleteAccount(accountStore, { password:$('#curPassword').value })
        .then(function (res) { $('#curPassword').value = ''; applyAccountResult(res, false); }).catch(accountError);
    });
    renderAccount();
  }
  function device(id) { return DEVICES.filter(function (d) { return d.id === id; })[0]; }
  function nowTime() { return new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }); }

  /* ---------- views ---------- */
  function show(view) {
    $$('.view').forEach(function (v) { v.classList.toggle('active', v.id === 'view-' + view); });
    $$('.bottomnav button').forEach(function (b) { b.classList.toggle('active', b.dataset.view === view); });
    if (view === 'ask' && $('#toast')) $('#toast').hidden = true;
    window.scrollTo(0, 0);
  }
  $$('.bottomnav button').forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.view); }); });
  $('#securityCard').addEventListener('click', function () { show('camera'); });

  /* ---------- devices ---------- */
  function tile(d) {
    var on = !!state.devices[d.id];
    var label = d.openable ? (on ? 'LOCKED' : 'OPEN') : (on ? 'ON' : 'OFF');
    return '<button type="button" class="tile' + (on ? ' on' : '') + '" data-device="' + d.id +
      '" aria-pressed="' + on + '"><span class="state">' + label + '</span><span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24">' + ICONS[d.id] +
      '</svg></span><strong>' + d.name + '</strong><small>' + d.room + '</small></button>';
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
      b.addEventListener('click', function () {
        var d = device(b.dataset.device);
        if (d.openable && state.devices[d.id]) confirmOpen(d); else toggleDevice(d.id);
      });
    });
  }
  /* source: 'physical' = changed at the device itself, 'quiet' = just catching up with it. */
  function toggleDevice(id, force, source) {
    var before = !!state.devices[id];
    var next = force !== undefined ? !!force : !before;
    if (!source && before !== next && window.UloHome && !window.UloHome.allow(id, next)) return before;
    state.devices[id] = force !== undefined ? force : !state.devices[id];
    if (id === 'tv' && state.tv) { state.tv.power = !!state.devices.tv; if (!state.tv.power) state.tv.playing = false; }
    save(); renderDevices(); renderTv();
    if (before !== !!state.devices[id]) {
      if (source !== 'quiet' && window.UloServices) window.UloServices.changed(id, !!state.devices[id]);
      if (!source && window.UloHome) window.UloHome.changed(id, !!state.devices[id]);
    }
    return state.devices[id];
  }

  /* Opening a gate or unlocking a door always needs a tap to confirm. */
  function confirmOpen(d) {
    $('#confirmText').textContent = t('Open ' + d.name + '?', 'You sure say make I open ' + d.name + '?');
    $('#confirmSheet').hidden = false;
    $('#confirmYes').onclick = function () {
      $('#confirmSheet').hidden = true; toggleDevice(d.id, false);
      say(replyPack(state.lang).opened(d.name));
    };
    $('#confirmNo').onclick = function () { $('#confirmSheet').hidden = true; };
    $('#confirmNo').focus();
  }
  function canArm() { return !AC || AC.can(accountStore, 'alarm_control'); }

  /* ---------- scenes & power ---------- */
  function renderScenes() {
    $('#sceneRow').innerHTML = SCENES.map(function (s) {
      return '<button type="button" data-scene="' + s.id + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + SCENE_ICONS[s.id] + '</svg><span>' + s.name + '</span></button>';
    }).join('');
    $$('[data-scene]').forEach(function (b) {
      b.addEventListener('click', function () { runScene(b.dataset.scene); say(sceneReply(b.dataset.scene)); });
    });
  }
  function runScene(id) {
    if (id === 'welcome-home') { toggleDevice('light', true); toggleDevice('fan', true); }
    if (id === 'movie-night')  { toggleDevice('tv', true); if (R) runTv({ command:'open_app', app:'Netflix' }, true); toggleDevice('light', false); toggleDevice('ac', true); }
    if (id === 'good-night')   { toggleDevice('light', false); toggleDevice('tv', false); if (R) runTv({ command:'power_off' }, true); toggleDevice('fan', true); if (canArm() && state.arm === 'disarmed') setArm('home'); }
    if (id === 'nepa-don-go')  { setPower('inverter'); toggleDevice('ac', false); toggleDevice('pump', false); }
    if (id === 'generator')    { setPower('generator'); }
    if (id === 'nepa-don-come') { setPower('nepa'); }
    renderDevices();
  }
  function sceneReply(id, lang) {
    var useLang = lang || state.lang;
    var pack = replyPack(useLang);
    var s = SCENES.filter(function (x) { return x.id === id; })[0];
    return (useLang === 'pidgin' ? 'Correct ✅ ' : '✅ ') + (pack.scene[id] || (s ? s.name : id)) + '.';
  }
  function setPower(p) {
    state.power = p; save();
    $('#appShell').dataset.power = p;
    $('#powerLine').textContent = p === 'nepa' ? 'NEPA power on · Inverter 86%'
      : p === 'inverter' ? t('🔋 NEPA don go · Inverter 86% · load-shedding on','🔋 NEPA don go · Inverter na 86% · I don off heavy load')
      : t('⛽ Generator mode · fuel 62%','⛽ Generator dey run · fuel na 62%');
    $('#powerToggle').textContent = p === 'nepa' ? 'NEPA don go' : 'NEPA don come';
  }
  $('#powerToggle').addEventListener('click', function () {
    if (state.power === 'nepa') { if (!fireRoutines({ type:'power_nepa_out' }).length) runScene('nepa-don-go'); say(t('🔋 Inverter mode. AC and pump off to save battery.','🔋 Inverter don carry am. I don off AC and pump make battery last.')); }
    else { fireRoutines({ type:'power_nepa_return' }); setPower('nepa'); say(t('⚡ NEPA don come!','⚡ NEPA don come o! Inverter dey charge now.')); }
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
    $('#securityCard').classList.toggle('armed', armed);
    save();
  }
  function setArm(mode) {
    state.arm = mode; renderArm();
    if (window.UloServices) window.UloServices.armed(mode);
    logEvent(mode === 'disarmed' ? t('🔓 Alarm disarmed','🔓 Alarm don off') : t('🛡️ Alarm armed (','🛡️ Alarm don set (') + mode + ')');
  }
  $$('[data-arm]').forEach(function (b) { b.addEventListener('click', function () { if (requireMember('alarm_control')) setArm(b.dataset.arm); }); });

  var alertActive = false;
  function cameraEvent(kind) {
    var person = $('#person'), box = $('#motionBox');
    person.classList.add('show'); box.hidden = false;
    $('#feedStatus').textContent = kind === 'intruder' ? t('⚠️ Person at the gate — checking…','⚠️ Person dey gate — make I check am…') : t('Motion detected at the gate','Something don move for gate');
    setTimeout(function () { person.classList.remove('show'); box.hidden = true;
      if (!alertActive) $('#feedStatus').textContent = t('Monitoring… no motion','I dey watch… nothing dey move'); }, 6000);

    fireRoutines({ type:'camera_person' });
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
    toggleDevice('light', true);
    notify(t('Person at the gate while the alarm is armed.','Person dey gate and alarm don set.'));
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


  /* ---------- routines + smart TV (simulated; Bridge IR/CEC/network later) ---------- */
  var R = window.UloRoutines;
  if (R) {
    if (!state.tv) state.tv = R.createTvState('android');
    if (!state.routines || !state.routines.length) state.routines = R.DEFAULT_ROUTINES;
    state.routines = state.routines.map(function (r) { return R.createRoutine(r); });
  }
  function routineCtx() {
    var d = new Date();
    return { power:state.power, arm:state.arm, home:state.arm !== 'away',
      time:String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'),
      now:d.toISOString() };
  }
  function renderTv() {
    var el = $('#tvScreen'); if (!el || !R) return;
    var tv = state.tv;
    el.textContent = tv.power
      ? '📺 ' + tv.app + ' · Volume ' + (tv.muted ? 'muted' : tv.volume) + ' · Channel ' + tv.channel +
        ' · ' + tv.input + ' · ' + (tv.playing ? '▶ Playing' : '⏸ Paused') + ' · simulated'
      : '📺 TV off · simulated';
    var sel = $('#tvProfile'); if (sel) sel.value = tv.profile;
    toggleDeviceSilent('tv', tv.power);
  }
  function toggleDeviceSilent(id, on) {
    if (state.devices[id] !== on) {
      if (window.UloHome && !window.UloHome.allow(id, on)) return;
      state.devices[id] = on; save(); renderDevices();
      if (window.UloHome) window.UloHome.changed(id, on);
    }
  }
  function runTv(cmd, quiet) {
    if (!R) return '';
    var res = R.applyTvCommand(state.tv, cmd);
    state.tv = res.state; save(); renderTv();
    if (!quiet) say(res.message);
    return res.message;
  }
  function renderRoutines() {
    var el = $('#routineChips'); if (!el || !R) return;
    el.innerHTML = state.routines.map(function (r) {
      return '<button type="button" data-routine="' + escapeHtml(r.id) + '" aria-pressed="' + r.enabled + '">' +
        escapeHtml(r.icon) + ' ' + escapeHtml(r.name) + (r.enabled ? '' : ' (off)') + '</button>';
    }).join('');
    $$('[data-routine]').forEach(function (b) {
      b.addEventListener('click', function () { fireRoutines({ type:'manual', routineId:b.dataset.routine }); });
    });
    var hist = $('#routineHistory');
    if (hist) hist.innerHTML = state.routineHistory.slice(0, 5).map(function (h) {
      return '<li>⚡ ' + escapeHtml(h.name) + '<small>' + escapeHtml(h.time) + ' · ' + h.steps + ' steps · simulated</small></li>';
    }).join('');
  }
  function executeRoutinePlan(plan) {
    var notes = [];
    plan.steps.forEach(function (a) {
      if (a.type === 'device' && device(a.device)) toggleDevice(a.device, a.on);
      else if (a.type === 'scene') runScene(a.scene);
      else if (a.type === 'tv') notes.push(runTv({ command:a.command, app:a.app, volume:a.volume, channel:a.channel, input:a.input }, true));
      else if (a.type === 'power_mode') setPower(a.mode);
      else if (a.type === 'arm') { if (canArm()) setArm(a.mode); else notes.push('🔐 Alarm is for members only.'); }
      else if (a.type === 'camera') logEvent('📷 Camera watch (routine, simulated)');
      else if (a.type === 'reminder' || a.type === 'timer' || a.type === 'alarm_clock') {
        if (a.minutes) state.reminders.push({ text:a.text || 'Reminder', due:Date.now() + a.minutes * 60000 });
        notes.push('⏰ ' + (a.text || 'Reminder') + (a.minutes ? ' in ' + a.minutes + ' min' : '') + ' (simulated)');
      }
      else if (a.type === 'music' || a.type === 'radio') notes.push('🎵 ' + (a.station || a.text || 'Music/radio') + ' (simulated)');
      else if (a.type === 'delay') notes.push('⏳ Wait ' + (a.seconds || 0) + 's (simulated)');
      else if (a.text) notes.push(a.text);
    });
    state.routineHistory.unshift({ name:plan.name, time:nowTime(), steps:plan.steps.length });
    state.routineHistory = state.routineHistory.slice(0, 20);
    save(); renderDevices(); renderRoutines(); renderTv();
    var status = $('#routineStatus');
    if (status) status.textContent = '⚡ Routine ran: ' + plan.name + ' · ' + plan.steps.length + ' steps (simulated)';
    say('⚡ ' + plan.name + (notes.length ? ' — ' + notes.join(' ') : ' done (simulated).'));
  }
  function fireRoutines(event) {
    if (!R) return [];
    var plans = R.matchingRoutines(state.routines, event, routineCtx());
    plans.forEach(executeRoutinePlan);
    return plans;
  }
  (function initRoutinesTv() {
    if (!R || !$('#routineChips')) return;
    renderRoutines(); renderTv();
    var remote = [
      ['⏻ Power','power_toggle'],['🔊 Vol +','volume_up'],['🔉 Vol −','volume_down'],
      ['🔇 Mute','mute'],['⏭ Channel +','channel_up'],['⏮ Channel −','channel_down'],
      ['▶ Play','play'],['⏸ Pause','pause'],['⭐ Favourite','favourite'],['⭐ Open favourite','open_favourite'],
      ['HDMI 1','input:HDMI 1'],['HDMI 2','input:HDMI 2'],['🏠 Home','home'],['↩ Back','back']
    ];
    $('#tvRemote').innerHTML = remote.map(function (x) {
      return '<button type="button" data-tv="' + x[1] + '">' + x[0] + '</button>';
    }).join('');
    $('#tvApps').innerHTML = R.TV_APPS.map(function (a) {
      return '<button type="button" data-tv-app="' + a + '">' + a + '</button>';
    }).join('');
    $$('[data-tv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.dataset.tv;
        if (v.indexOf('input:') === 0) runTv({ command:'input', input:v.slice(6) });
        else runTv({ command:v });
      });
    });
    $$('[data-tv-app]').forEach(function (b) {
      b.addEventListener('click', function () { runTv({ command:'open_app', app:b.dataset.tvApp }); });
    });
    $('#tvProfile').addEventListener('change', function () {
      state.tv.profile = this.value; save(); renderTv();
      say('📺 TV type set: ' + R.TV_PROFILES[this.value].label + ' (simulated now, Bridge later).');
    });
    $('#addRoutineBtn').addEventListener('click', function () {
      if (!requireMember('routines_create')) return;
      var name = $('#routineName').value.trim();
      if (!name) { say(t('Type a routine name first.','Abeg type routine name first.')); return; }
      var r = R.createRoutine({ name:name, icon:'✨', trigger:{ type:'manual' },
        actions:[{ type:'announce', text:'✨ ' + name + ' routine ran (simulated).' },
                 { type:'device', device:'light', on:true }] });
      if (state.routines.some(function (x) { return x.id === r.id; })) r = R.duplicateRoutine(r, state.routines.map(function (x) { return x.id; }));
      state.routines.push(r); $('#routineName').value = ''; save(); renderRoutines();
      say('⚡ Routine added: ' + r.name + '. Tap it to test-run.');
    });
    // Time routines: check each minute, once per routine per day (local only).
    var fired = {};
    setInterval(function () {
      var d = new Date(), hhmm = String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
      var key = d.toDateString() + ' ' + hhmm;
      if (fired[key]) return; fired[key] = true;
      fireRoutines({ type:'time', time:hhmm, day:d.getDay() });
    }, 30000);
  })();

  // Timers and reminders now actually ring (while the app is open).
  setInterval(function () {
    var now = Date.now();
    var due = state.reminders.filter(function (x) { return x.due && x.due <= now; });
    if (!due.length) return;
    state.reminders = state.reminders.filter(function (x) { return !(x.due && x.due <= now); });
    save();
    due.forEach(function (x) { say('⏰ ' + x.text); notify(x.text); beep(); });
  }, 5000);
  function memberSettings() {
    var st = accountStatus();
    return st.signedIn && st.user ? st.user.settings : null;
  }
  function notify(body) {
    var s = memberSettings();
    if (s && !s.notifications) return;
    if (!window.Notification || Notification.permission !== 'granted') return;
    try { new Notification('Ụlọ AI', { body:body, icon:'assets/icons/icon-192.png' }); } catch (e) {}
  }
  function quietNow(range) {
    var m = String(range || '').match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/);
    if (!m) return false;
    var d = new Date(), now = d.getHours() * 60 + d.getMinutes();
    var from = +m[1] * 60 + +m[2], to = +m[3] * 60 + +m[4];
    return from <= to ? now >= from && now < to : now >= from || now < to;
  }

  /* ---------- personal assistant: phone pairing, calls, calendar/tasks,
     reservations and whole-home monitoring (simulated; real pairing via
     the Ụlọ phone app + Bridge, per-permission opt-in only) ---------- */
  var PA = window.UloPersonalAssistant;
  if (PA) state.assistant = PA.createAssistantState(state.assistant || {});
  var pendingHomeAction = null;
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
    });
  }
  function renderAssistant() {
    if (!PA || !$('#assistantStatus')) return;
    var a = state.assistant;
    var allowed = PA.PERMISSIONS.filter(function (p) { return a.permissions[p]; })
      .map(function (p) { return PA.PERMISSION_LABELS[p]; });
    $('#assistantStatus').textContent = a.paired
      ? '📱 ' + (a.phoneName || 'My phone') + ' paired by ' + PA.TRANSPORTS[a.transport] +
        ' (simulated)' + (allowed.length ? ' · Allowed: ' + allowed.join(', ') : ' · No permissions allowed yet') +
        (a.call ? ' · 📞 ' + a.call.caller + ' is ' + a.call.status : '')
      : '📱 Phone not paired (simulated). Ụlọ cannot see contacts, calendar, tasks or calls until you pair and allow each one.';
    var sel = $('#pairTransport'); if (sel) sel.value = a.transport;
    $('#permissionGrid').innerHTML = PA.PERMISSIONS.map(function (p) {
      return '<label><input type="checkbox" data-permission="' + p + '"' +
        (a.permissions[p] ? ' checked' : '') + '> ' + PA.PERMISSION_LABELS[p] + '</label>';
    }).join('');
    $$('[data-permission]').forEach(function (box) {
      box.addEventListener('change', function () {
        if (!requireMember('personal_assistant')) { box.checked = !box.checked; return; }
        applyAssistantResult(PA.setPermission(state.assistant, box.dataset.permission, box.checked));
      });
    });
    var lists = [];
    if (a.contacts.length) lists.push('<div class="assistant-list"><strong>👥 Contacts (shared, simulated)</strong>' +
      a.contacts.map(function (c) { return escapeHtml(c.name) + ' <small>' + escapeHtml(c.relation) + '</small>'; }).join(' · ') + '</div>');
    if (a.calendar.length) lists.push('<div class="assistant-list"><strong>📅 Calendar (simulated)</strong>' +
      a.calendar.map(function (e) { return escapeHtml(e.when) + ' — ' + escapeHtml(e.title); }).join('<br>') + '</div>');
    if (a.tasks.length) lists.push('<div class="assistant-list"><strong>✅ Tasks (simulated)</strong>' +
      a.tasks.map(function (task) { return (task.done ? '☑️ ' : '⬜ ') + escapeHtml(task.title) + ' <small>' + escapeHtml(task.due) + '</small>'; }).join('<br>') + '</div>');
    if (a.reservations.length) lists.push('<div class="assistant-list"><strong>🍽️ Reservations</strong>' +
      a.reservations.map(function (r) { return escapeHtml(r.place) + ' · ' + escapeHtml(r.date) + ' ' + escapeHtml(r.time) +
        ' <small>simulated — provider confirmation still needed</small>'; }).join('<br>') + '</div>');
    if (a.permissions.home_monitoring) {
      var home = PA.evaluateHome(a);
      lists.push('<div class="assistant-list"><strong>🏠 Home monitoring (simulated sensors)</strong>' +
        escapeHtml(home.message) + '</div>');
    }
    $('#assistantLists').innerHTML = lists.join('');
    $('#assistantActivity').innerHTML = a.activity.slice(0, 5).map(function (item) {
      return '<li>' + escapeHtml(item.text) + '<small>personal assistant · simulated</small></li>';
    }).join('');
  }
  function applyAssistantResult(res) {
    if (!res) return;
    if (res.state) state.assistant = PA.createAssistantState(res.state);
    save(); renderAssistant();
    if (res.message) say(res.message);
    return res;
  }
  function runAssistantAction(action) {
    if (!PA || !requireMember('personal_assistant')) return;
    var a = state.assistant;
    if (action === 'nkechi_call' || action === 'cooking_hot' ||
        action === 'shower_left_on' || action === 'briefing' || action === 'reservation') {
      pendingHomeAction = null;
      return applyAssistantResult(PA.simulateScenario(a, action));
    }
    if (['answer','message_busy','callback_10','decline','end'].indexOf(action) !== -1) {
      return applyAssistantResult(PA.handleCallAction(a, action));
    }
    if (action === 'turn_off_shower' || action === 'turn_off_stove') {
      if (pendingHomeAction !== action) {
        pendingHomeAction = action;
        var first = PA.applyHomeAction(a, action, false);
        say(first.message + ' Tap the same button again to confirm.');
        return first;
      }
      pendingHomeAction = null;
      return applyAssistantResult(PA.applyHomeAction(a, action, true));
    }
  }
  (function initAssistant() {
    if (!PA || !$('#assistantStatus')) return;
    renderAssistant();
    $('#pairPhoneBtn').addEventListener('click', function () {
      if (!requireMember('phone_pairing')) return;
      var permissions = {};
      $$('[data-permission]').forEach(function (box) { permissions[box.dataset.permission] = box.checked; });
      // Friendly demo default: if the owner taps Pair with nothing ticked,
      // pair only — permissions stay off until they choose them.
      applyAssistantResult(PA.pairPhone(state.assistant, {
        transport: $('#pairTransport').value, phoneName:'My phone', permissions:permissions
      }));
    });
    $('#unpairPhoneBtn').addEventListener('click', function () {
      pendingHomeAction = null;
      applyAssistantResult(PA.unpairPhone(state.assistant));
    });
    $$('[data-assistant]').forEach(function (b) {
      b.addEventListener('click', function () { runAssistantAction(b.dataset.assistant); });
    });
  })();
  function handlePersonalCommand(raw) {
    if (!PA) return false;
    var p = PA.parsePersonalCommand(raw);
    if (!p) return false;
    if (!requireMember('personal_assistant')) return true;
    var a = state.assistant;
    if (p.intent === 'pair_phone') {
      var permissions = {};
      $$('[data-permission]').forEach(function (box) { permissions[box.dataset.permission] = box.checked; });
      applyAssistantResult(PA.pairPhone(a, { transport:$('#pairTransport') ? $('#pairTransport').value : 'bluetooth',
        phoneName:'My phone', permissions:permissions }));
    }
    else if (p.intent === 'unpair_phone') applyAssistantResult(PA.unpairPhone(a));
    else if (p.intent === 'incoming_call') applyAssistantResult(PA.incomingCall(a, p.caller));
    else if (p.intent === 'call_action') applyAssistantResult(PA.handleCallAction(a, p.action));
    else if (p.intent === 'briefing') applyAssistantResult(PA.briefing(a));
    else if (p.intent === 'add_task') applyAssistantResult(PA.addTask(a, p.title));
    else if (p.intent === 'reservation_demo') applyAssistantResult(PA.simulateScenario(a, 'reservation'));
    else if (p.intent === 'cooking_check') applyAssistantResult(PA.simulateScenario(a, 'cooking_hot'));
    else if (p.intent === 'shower_check') applyAssistantResult(PA.simulateScenario(a, 'shower_left_on'));
    else if (p.intent === 'home_action') {
      if (p.action === 'confirm_pending') {
        if (pendingHomeAction) runAssistantAction(pendingHomeAction);
        else say(t('Nothing is waiting for you to confirm.','Nothing dey wait make you confirm.'));
      }
      else if (p.confirmed) applyAssistantResult(PA.applyHomeAction(a, p.action, true));
      else runAssistantAction(p.action);
    }
    else if (p.intent === 'home_check') {
      var home = PA.evaluateHome(a);
      if (home.state) { state.assistant = PA.createAssistantState(home.state); save(); renderAssistant(); }
      say(home.message);
    }
    else return false;
    return true;
  }

  /* ---------- Ask Ụlọ ---------- */
  function bubble(text, who) {
    var div = document.createElement('div');
    div.className = 'msg ' + who; div.textContent = text;
    $('#chat').appendChild(div); div.scrollIntoView({ block:'nearest' });
  }
  function say(text) {
    bubble(text, 'ai');
    var s = memberSettings();
    if (speakNext && s && s.voiceReplies && !quietNow(s.quietHours) && window.speechSynthesis) {
      var u = new SpeechSynthesisUtterance(String(text).replace(/[^\p{L}\p{M}\p{N}\s.,!?%₦'-]/gu, ''));
      u.lang = 'en-NG'; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
    }
    // Show the reply when the person is not on the Ask screen.
    if (!$('#view-ask').classList.contains('active')) toast(text);
  }
  var speakNext = false, toastTimer = null;
  function toast(text) {
    var el = $('#toast'); el.textContent = text; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.hidden = true; }, 3500);
  }
  function taughtCommands() {
    var st = accountStatus();
    if (!st.signedIn || !st.user) return [];
    return st.user.learning.taughtPhrases.map(function (x) {
      var m = x.action.match(/^(turn_on|turn_off|open|close|scene|arm_alarm):([\w-]*)$/);
      var p = m ? { intent:m[1], device:m[1] === 'scene' ? null : m[2], scene:m[1] === 'scene' ? m[2] : null }
        : window.UloParser.parseCommand(x.action);
      return { phrase:x.phrase, intent:p.intent, device:p.device, scene:p.scene };
    }).filter(function (x) { return x.intent !== 'unknown'; });
  }
  function handleCommand(raw) {
    bubble(raw, 'me');
    var p = window.UloParser.parseCommand(raw, { preferredLanguage: state.lang, learned: taughtCommands() });
    // Auto-detection wins for this reply; state.lang (the saved default/UI
    // language) is deliberately NOT changed, so the next utterance is
    // detected afresh and can switch straight back.
    var lang = LANGS[p.language] ? p.language : state.lang;
    var rl = LANGS[lang], pack = replyPack(lang);
    try { var n = (+localStorage.getItem('ulo-try-count') || 0) + 1; localStorage.setItem('ulo-try-count', n);
      var tc = $('#tryCount'); if (tc) tc.textContent = pack.tried(n); } catch (e) {}
    recordLearning({ language: lang, device: p.device || null, scene: p.scene || null });
    var remembered = window.UloServices && window.UloServices.hear(raw, lang);
    if (remembered) return say(remembered);
    if (handlePersonalCommand(raw)) return;
    var d = p.device ? device(p.device) : null;
    if (p.intent === 'negated') return say(t('Okay, I will not do that.','Okay, I no go do am.'));
    if (p.intent === 'tv_command') { runTv({ command:p.tvCommand, app:p.app, channel:p.channel, input:p.input }); return; }
    if (p.intent === 'routine') { var plans = fireRoutines({ type:'manual', routineId:p.routineId });
      if (!plans.length) say(rl.unknown); return; }
    if (p.intent === 'greeting') return say(rl.hello);
    if (p.intent === 'scene') { runScene(p.scene); return say(sceneReply(p.scene, lang)); }
    if (p.intent === 'energy_status') return say(pack.energy(state.power));
    if (p.intent === 'arm_alarm') { if (!requireMember('alarm_control')) return; setArm('away'); return say(pack.armed); }
    if (p.intent === 'disarm_alarm') { if (!requireMember('alarm_control')) return; setArm('disarmed'); clearAlert(t('🔓 Alarm disarmed by voice (app-confirmed in real home)','🔓 Na voice off alarm (for real house, app go confirm am)')); return say(pack.disarmed); }
    if (p.intent === 'camera_status') { show('camera'); return say(alertActive ? pack.cameraAlert : pack.cameraClear); }
    if ((p.intent === 'turn_on' || p.intent === 'turn_off') && d) {
      toggleDevice(d.id, p.intent === 'turn_on');
      return say((p.intent === 'turn_on' ? rl.on : rl.off) + ' ' + d.name);
    }
    if (p.intent === 'open' || p.intent === 'close') {
      var target = d && d.openable ? d : (d ? null : device('door'));
      if (!target) return say(rl.unknown);
      if (p.intent === 'open') { confirmOpen(target); return say(t('Tap “Yes, open” to confirm.','Tap “Yes, open” make I open am.')); }
      toggleDevice(target.id, true);
      return say(pack.closed(target.name));
    }
    if (p.intent === 'device_query' && d) return say(pack.state(d.name, !!state.devices[d.id]));
    return say(rl.unknown);
  }
  $('#cmdForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('#cmdInput').value.trim(); if (!v) return;
    $('#cmdInput').value = ''; speakNext = true; handleCommand(v); speakNext = false;
  });
  $('#micBtn').addEventListener('click', function () {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { say(replyPack(state.lang).micError); return; }
    var r = new SR();
    r.lang = { igbo:'ig-NG', yoruba:'yo-NG', hausa:'ha-NG', pidgin:'en-NG', english:'en-NG' }[state.lang];
    r.onresult = function (e) { speakNext = true; handleCommand(e.results[0][0].transcript); speakNext = false; };
    r.onerror = function () { say(replyPack(state.lang).noHear); };
    r.start();
  });

  /* ---------- language ---------- */
  function renderLang() {
    var l = L();
    $('#langSelect').value = state.lang;
    $('#tagline').textContent = l.tag;
    $('#greeting').textContent = AC ? AC.personalGreeting(accountStore, l.greet) : l.greet;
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
    if (nav.length === 5) { nav[0].textContent = t('Home','House'); nav[1].textContent = t('Rooms','Rooms dem'); nav[2].textContent = t('Camera','Kamera'); nav[3].textContent = t('Ask Ụlọ','Ask Ụlọ'); nav[4].textContent = t('Profile','Profile'); }
    $('#sendBtn').textContent = t('Send','Send am');
    $('#cmdInput').placeholder = state.lang === 'pidgin' ? 'Try am: put on light' : 'Try: gbanye ọkụ';
    $('#askHint').textContent = t('Talk to Ụlọ in any language — Igbo, Yoruba, Hausa, Pidgin or English. Ụlọ detects it and replies in the same language, whatever your selected default is.','Talk any language — Igbo, Yoruba, Hausa, Pidgin abi English. Ụlọ go detect am, reply you for the same language, no matter wetin you select as default.');
    $('#ackBtn').textContent = t('I don see am','I don see am');
    $('#falseBtn').textContent = t('Not an intruder','No be intruder');
    $('#alertTitle').textContent = t('🚨 Intruder alert','🚨 Wahala for gate');
    $('#alertText').textContent = t('Person detected at the gate while alarm is armed.','Person dey gate and alarm don set.');
    renderArm(); setPower(state.power);
    save();
  }
  $('#langSelect').addEventListener('change', function () { state.lang = this.value; renderLang(); say(L().hello); });

  /* ---------- gestures, sound keywords & taps ----------
     Opt-in only: camera/mic start from their own buttons, analysis is
     local/in-memory, nothing recorded or uploaded. Action map in
     gestures.js can never open gate/lock or disarm alarm. */
  function gestureStatus(msg) { var el = $('#gestureStatus'); if (el) el.textContent = msg; }
  function runGestureEvent(event, source) {
    fireRoutines({ type: event.indexOf('clap') !== -1 ? 'clap' : event.indexOf('tap') !== -1 || event === 'long_press' ? 'tap' : 'gesture', event:event });
    var G = window.UloGestures; if (!G) return;
    var a = G.actionFor(event); if (!a) return;
    gestureStatus(a.label + (source ? ' · ' + source : ''));
    if (a.type === 'toggle') {
      var on = toggleDevice(a.device); var d = device(a.device);
      say(a.label + ' — ' + d.name + ' ' + (on ? 'ON' : 'OFF'));
    } else if (a.type === 'scene') { runScene(a.scene); say(a.label + ' — ' + sceneReply(a.scene)); }
    else if (a.type === 'camera') { show('camera'); say(a.label); }
    else if (a.type === 'greeting') { say(L().hello); }
  }
  (function initGestures() {
    var G = window.UloGestures; if (!G || !$('#tapPad')) return;
    // simulated pose/sound/motion chips (real camera/mic below)
    var sims = ['open_palm','fist','thumbs_up','peace','point','wave','clap','double_clap','snap'];
    $('#gestureSimChips').innerHTML = sims.map(function (e) {
      return '<button type="button" data-gesture="' + e + '">' + G.ACTIONS[e].label + '</button>';
    }).join('');
    $$('[data-gesture]').forEach(function (b) {
      b.addEventListener('click', function () { runGestureEvent(b.dataset.gesture, t('simulated','na simulation')); });
    });
    // tap pad: single/double/triple/long-press
    var taps = new G.TapPatternRecognizer({ onPattern: function (p) { runGestureEvent(p, 'tap pad'); } });
    var downAt = 0, longFired = false;
    $('#tapPad').addEventListener('pointerdown', function () { downAt = Date.now(); longFired = false; });
    $('#tapPad').addEventListener('pointerup', function () {
      var dur = Date.now() - downAt;
      if (taps.press(dur)) { longFired = true; return; }
      if (!longFired) taps.tap();
    });
    // real camera motion gestures (frame differencing, local only)
    var camStream = null, camTimer = null;
    $('#gestureCamBtn').addEventListener('click', function () {
      var btn = this, video = $('#gestureVideo');
      if (camStream) {
        camStream.getTracks().forEach(function (tr) { tr.stop(); }); camStream = null;
        clearInterval(camTimer); video.hidden = true;
        btn.textContent = '📷 Start camera gestures';
        gestureStatus(t('Camera gestures off. Nothing was recorded.','Kamera gesture don off. We no record anything.'));
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        gestureStatus(t('Camera not available in this browser — simulated gestures still work.','Kamera no dey this browser — simulated gesture still dey work.')); return;
      }
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 320, height: 240 }, audio: false })
        .then(function (stream) {
          camStream = stream; video.srcObject = stream; video.hidden = false;
          video.play(); btn.textContent = '⏹️ Stop camera gestures';
          gestureStatus(t('Camera on (local only). Wave or swipe your hand…','Kamera don on (na only here). Wave abi swipe your hand…'));
          var canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 48;
          var ctx = canvas.getContext('2d', { willReadFrequently: true });
          var prev = null, points = [], lastFire = 0;
          camTimer = setInterval(function () {
            if (!camStream || video.readyState < 2) return;
            ctx.drawImage(video, 0, 0, 64, 48);
            var img = ctx.getImageData(0, 0, 64, 48).data, sx = 0, sy = 0, count = 0;
            if (prev) {
              for (var y = 0; y < 48; y++) for (var x = 0; x < 64; x++) {
                var i = (y * 64 + x) * 4;
                if (Math.abs(img[i] - prev[i]) + Math.abs(img[i + 1] - prev[i + 1]) > 90) { sx += x; sy += y; count++; }
              }
            }
            prev = img;
            if (count > 40) {
              points.push({ x: 1 - (sx / count) / 64, y: (sy / count) / 48, t: Date.now() });
              if (points.length > 14) points.shift();
              var g = G.classifyMotionGesture(points);
              if (g && Date.now() - lastFire > 1800) { lastFire = Date.now(); points = []; runGestureEvent(g, t('camera','kamera')); }
            } else if (points.length && Date.now() - points[points.length - 1].t > 900) points = [];
          }, 120);
        })
        .catch(function () { gestureStatus(t('Camera permission denied — simulated gestures still work.','Kamera permission no gree — simulated gesture still dey work.')); });
    });
    // real clap/snap (mic level + centroid, local only, no recording)
    var micStream = null, micTimer = null, audioCtx = null;
    $('#gestureMicBtn').addEventListener('click', function () {
      var btn = this;
      if (micStream) {
        micStream.getTracks().forEach(function (tr) { tr.stop(); }); micStream = null;
        clearInterval(micTimer); if (audioCtx) audioCtx.close();
        btn.textContent = '🎤 Start clap/snap';
        gestureStatus(t('Clap/snap listening off. Nothing was recorded.','Clap/snap don off. We no record anything.'));
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        gestureStatus(t('Mic not available in this browser — simulated clap/snap still work.','Mic no dey this browser — simulated clap/snap still dey work.')); return;
      }
      navigator.mediaDevices.getUserMedia({ audio: true, video: false })
        .then(function (stream) {
          micStream = stream; btn.textContent = '⏹️ Stop clap/snap';
          gestureStatus(t('Listening for clap/snap (local only)…','I dey listen for clap/snap (na only here)…'));
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          var analyser = audioCtx.createAnalyser(); analyser.fftSize = 2048;
          audioCtx.createMediaStreamSource(stream).connect(analyser);
          var freq = new Uint8Array(analyser.frequencyBinCount), frames = [], lastFire = 0;
          micTimer = setInterval(function () {
            analyser.getByteFrequencyData(freq);
            var sum = 0, weighted = 0;
            for (var i = 0; i < freq.length; i++) { sum += freq[i]; weighted += freq[i] * i; }
            var level = Math.min(1, (sum / freq.length) / 90);
            var centroid = sum ? (weighted / sum) * (audioCtx.sampleRate / 2) / freq.length : 0;
            frames.push({ t: Date.now(), level: level, centroid: centroid });
            frames = frames.filter(function (f) { return Date.now() - f.t < 1600; });
            var events = G.detectSoundEvents(frames.map(function (f) {
              return { t: f.t - frames[0].t, level: f.level, centroid: f.centroid };
            }));
            // wait for a possible second burst before firing a single
            var ev = events[events.length - 1];
            if (ev && Date.now() - lastFire > 1400 &&
                (ev.event.indexOf('double') === 0 || Date.now() - frames[0].t - ev.t > 750)) {
              lastFire = Date.now(); frames = []; runGestureEvent(ev.event, 'mic');
            }
          }, 40);
        })
        .catch(function () { gestureStatus(t('Mic permission denied — simulated clap/snap still work.','Mic permission no gree — simulated clap/snap still dey work.')); });
    });
    // wake keyword: opt-in continuous listening for “Ụlọ …”
    var wakeRec = null;
    $('#wakeBtn').addEventListener('click', function () {
      var btn = this, SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (wakeRec) { wakeRec.stop(); wakeRec = null; btn.textContent = '🎙️ Listen for “Ụlọ”';
        gestureStatus(t('Wake-word listening off.','Wake-word listening don off.')); return; }
      if (!SR) { gestureStatus(replyPack(state.lang).micError); return; }
      wakeRec = new SR(); wakeRec.continuous = true; wakeRec.interimResults = false;
      wakeRec.lang = { igbo:'ig-NG', yoruba:'yo-NG', hausa:'ha-NG', pidgin:'en-NG', english:'en-NG' }[state.lang];
      wakeRec.onresult = function (e) {
        var text = e.results[e.results.length - 1][0].transcript;
        var w = G.detectWakeWord(text);
        if (!w.woke) return;
        if (w.command) handleCommand(w.command);
        else say(t('👂 I dey hear you — wetin you wan make I do?','👂 I dey hear you — wetin you wan make I do?'));
      };
      wakeRec.onerror = function () { gestureStatus(replyPack(state.lang).noHear); };
      wakeRec.onend = function () { if (wakeRec) { try { wakeRec.start(); } catch (e) {} } };
      wakeRec.start(); btn.textContent = '⏹️ Stop wake-word listening';
      gestureStatus(t('Listening for “Ụlọ …” — say e.g. “Ụlọ, put on light”.','I dey listen for “Ụlọ …” — talk like “Ụlọ, put on light”.'));
    });
  })();

  /* ---------- settings ---------- */
  /* What the Home services pages may use (services.js). */
  window.UloApp = {
    state:state, show:show, say:say, notify:notify, setArm:setArm, requireMember:requireMember,
    status:accountStatus, command:handleCommand,
    setDevice:toggleDevice, devices:DEVICES,
    deviceName:function (id) { var d = device(id); return d ? d.name : id; },
    signup:function () { showOnboarding('signup'); }
  };
  $('#gearBtn').addEventListener('click', function () {
    if (window.UloServices) return window.UloServices.open('settings');
    show('profile');
    var st = accountStatus();
    var target = st.signedIn && st.role === 'member' ? $('#secSettings') : $('#secApp');
    target.open = true; target.scrollIntoView({ block:'center' });
  });
  function applyTextSize(v) { document.documentElement.style.zoom = v; $('#setTextSize').value = v; }
  try { applyTextSize(localStorage.getItem('ulo-text-size') || '1'); } catch (e) {}
  $('#setTextSize').addEventListener('change', function () {
    applyTextSize(this.value); try { localStorage.setItem('ulo-text-size', this.value); } catch (e) {}
  });
  $('#resetHomeBtn').addEventListener('click', function () {
    if (!window.confirm('Reset all simulated devices to their default state?')) return;
    DEVICES.forEach(function (d) { state.devices[d.id] = (d.id === 'fridge' || d.id === 'lock'); });
    if (state.tv) { state.tv.power = false; state.tv.playing = false; }
    save(); renderDevices(); renderTv(); say(t('Devices reset.','I don reset the devices.'));
  });

  /* ---------- Ask sub-tabs ---------- */
  $$('[data-panel]').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('[data-panel]').forEach(function (x) { x.classList.toggle('active', x === b); });
      $$('.panel').forEach(function (p) { p.classList.toggle('active', p.id === 'panel-' + b.dataset.panel); });
    });
  });

  /* ---------- plans (payments stay off until config.js has a checkout link) ---------- */
  var CFG = window.UloConfig || {};
  if (CFG.plusPrice) $('#plusPrice').textContent = CFG.plusPrice;
  if (CFG.plusCheckoutUrl) $('#plusBtn').textContent = 'Subscribe to Ụlọ Plus';
  $('#plusBtn').addEventListener('click', function () {
    if (CFG.plusCheckoutUrl) window.open(CFG.plusCheckoutUrl, '_blank', 'noopener');
    else window.location.href = 'mailto:' + (CFG.contactEmail || 'cybertechxengineering@gmail.com') +
      '?subject=' + encodeURIComponent('Ụlọ Plus waiting list');
  });
  $('#saveSettingsBtn').addEventListener('click', function () {
    if ($('#setNotifications').checked && window.Notification && Notification.permission === 'default') Notification.requestPermission();
  });

  /* ---------- PWA ---------- */
  var isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  var hintSeen = false; try { hintSeen = !!localStorage.getItem('ulo-ios-hint'); } catch (e) {}
  if (isIos && !standalone && !hintSeen) $('#iosHint').hidden = false;
  $('#iosHintClose').addEventListener('click', function () {
    $('#iosHint').hidden = true; try { localStorage.setItem('ulo-ios-hint', '1'); } catch (e) {}
  });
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
  initAccounts(); renderLang(); renderDevices(); renderScenes(); renderArm(); renderRoutines(); renderTv(); renderAssistant(); renderAccount(); setPower(state.power);
  var start = location.hash.slice(1); if (start === 'ask' || start === 'camera') show(start);
  logEvent(t('Gate camera connected (simulated)','Gate kamera don connect (na demo)'));
  if (AC) forgetClosedSession();
  if (accountStatus().signedIn) { document.body.classList.remove('auth-locked'); say(L().hello); }
  else showOnboarding(accountStore.users.length ? 'login' : 'signup');
  booted = true;
})();

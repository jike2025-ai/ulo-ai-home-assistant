/* Home services: Ụlọ Brain, To-Do, Lighting, Energy, Away mode, Alerts and the settings pages.
   Talks to the main app through the small window.UloApp bridge. */
(function () {
  'use strict';
  var B = window.UloBrain, app = window.UloApp;
  if (!B || !app) return;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- one brain per member ---------- */
  var brain = null, brainId = null;
  function mind() {
    var st = app.status();
    if (!st.signedIn || st.role !== 'member' || !st.user) { brain = brainId = null; return null; }
    if (brainId !== st.user.id) { brainId = st.user.id; brain = B.create(load('ulo-brain-v1:' + brainId, {})); }
    return brain;
  }
  function keep() { if (brain) store('ulo-brain-v1:' + brainId, brain); }
  function myName() { var st = app.status(); return st.user ? st.user.profile.preferredName : ''; }
  function alertUser(text) {
    var b = mind();
    if (b) { b.alerts.unshift({ text:text, at:Date.now(), read:false }); b.alerts = b.alerts.slice(0, 30); keep(); }
    app.say(text); app.notify(text); badge();
  }

  var ICON = {
    brain:'<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 0V7a3 3 0 0 0-3-3Z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 0"/>',
    todo:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8 12 3 3 5-6"/>',
    lights:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.500c.700.700 1 1.500 1 2.500h6c0-1 .300-1.800 1-2.500A6 6 0 0 0 12 3Z"/>',
    energy:'<path d="M13 2 4 14h7l-1 8 9-12h-7Z"/>',
    away:'<path d="M12 3l7 3v5c0 5-3.500 8.500-7 10-3.500-1.500-7-5-7-10V6Z"/>',
    alerts:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4Z"/><path d="M10 21h4"/>',
    home:'<path d="m4 11 8-7 8 7"/><path d="M6 9.500V20h12V9.500"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="M4 7h4M12 7h8M4 17h10M18 17h2"/>',
    privacy:'<rect x="5" y="10" width="14" height="10" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.500 9a2.500 2.500 0 0 1 5 0c0 2-2.500 2-2.500 4M12 17h.010"/>'
  };
  function svg(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>'; }
  function row(label, note, attrs, value) {
    return '<button type="button" class="srow" ' + attrs + '><span><strong>' + label + '</strong>' +
      (note ? '<small>' + note + '</small>' : '') + '</span>' + (value ? '<em>' + value + '</em>' : '') + '<i>›</i></button>';
  }
  function iconRow(page, icon, label) {
    return '<button type="button" class="srow" data-page="' + page + '"><b class="c-' + icon + '">' + svg(icon) + '</b><span><strong>' + label + '</strong></span><i>›</i></button>';
  }
  function swRow(id, label, note, on) {
    return '<label class="srow"><span><strong>' + label + '</strong>' + (note ? '<small>' + note + '</small>' : '') +
      '</span><input type="checkbox" role="switch" id="' + id + '"' + (on ? ' checked' : '') + '></label>';
  }
  function card(inner, cls) { return '<div class="scard ' + (cls || '') + '">' + inner + '</div>'; }
  function when(at) { return new Date(at).toLocaleString([], { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }); }
  function membersOnly() {
    return card('<h2>This needs your account</h2><p class="hint">Ụlọ only remembers things for signed-in members. Nothing personal is kept for guests.</p>' +
      '<button type="button" class="primary-btn" data-act="signup">Create an account</button>');
  }

  /* ---------- on its own: watch, record, act ---------- */
  var acting = false, lastLeft = 0, suggestions = [];
  var temp = load('ulo-temp', 27);
  function label(a) { return 'Switch ' + (a.on ? 'on ' : 'off ') + app.deviceName(a.id); }
  function perform(a) {
    var b = mind(); if (!b) return;
    b.done[a.key] = B.dayKey(Date.now()); acting = true; app.setDevice(a.id, a.on); acting = false;
    B.note(b, 'I switched ' + (a.on ? 'on ' : 'off ') + app.deviceName(a.id) + '. ' + a.why + '.'); keep();
  }
  function think() {
    var b = mind(); if (!b || b.authority === 'watch') { suggestions = []; return; }
    var acts = B.decide(b, { now:Date.now(), temp:temp, devices:app.state.devices, power:app.state.power, away:app.state.arm === 'away' });
    // The temperature is still simulated, so it may not switch real hardware by itself.
    var auto = b.authority === 'auto' ? acts.filter(function (a) { return !(/^(cool|warm)-/.test(a.key) && window.UloHome && window.UloHome.linked(a.id)); }) : [];
    auto.forEach(function (a) { perform(a); alertUser(a.why + '. I switched ' + (a.on ? 'on ' : 'off ') + app.deviceName(a.id) + '.'); });
    acts = acts.filter(function (a) { return auto.indexOf(a) === -1; });
    {
      var fresh = acts.filter(function (a) { return !suggestions.some(function (x) { return x.key === a.key; }); });
      suggestions = acts;
      fresh.forEach(function (a) { alertUser(a.why + '. Open Ụlọ Brain if you want me to ' + label(a).toLowerCase() + '.'); });
    }
  }
  /* The person is going out: check without being asked. */
  function depart(switchOff) {
    var b = mind(); if (!b || Date.now() - lastLeft < 60000) return '';
    lastLeft = Date.now();
    var said = [], left = B.leftBehind(b);
    if (left.length) said.push(B.forgetMessage(left, myName()));
    if (switchOff && b.authority === 'auto') {
      var off = ['ac', 'fan', 'light', 'bedlight', 'tv', 'socket'].filter(function (id) { return app.state.devices[id]; });
      acting = true; off.forEach(function (id) { app.setDevice(id, false); }); acting = false;
      if (off.length) said.push('I switched off ' + off.map(app.deviceName).join(', ') + '.');
    }
    B.note(b, 'You went out. ' + (said.join(' ') || 'Nothing was left behind.')); keep();
    var text = said.join(' ');
    if (text) alertUser(text);
    return text;
  }
  var changed = function (id, on) {
    var b = mind(); if (!b) return;
    if (!acting) {
      if (!on) B.overruled(b, id, Date.now()); else B.learnSwitch(b, id, true, Date.now());
      B.note(b, app.deviceName(id) + (id === 'door' || id === 'lock' ? (on ? ' locked.' : ' opened.') : (on ? ' switched on.' : ' switched off.')));
      keep();
      if (!on && (id === 'door' || id === 'lock')) setTimeout(function () { depart(false); }, 0);
    }
  };

  var MOODS = [
    { id:'night', name:'Night light', color:'#ffd27a', on:true }, { id:'date', name:'Date', color:'#4fd8e8', on:true },
    { id:'party', name:'Owambe', color:'#d65cff', on:true }, { id:'xmas', name:'Christmas', color:'#ff5c6c', on:true },
    { id:'pray', name:'Prayer', color:'#9db8ff', on:true }, { id:'study', name:'Study', color:'#f4f7ff', on:true },
    { id:'off', name:'Lights out', color:'#243056', on:false }
  ];
  var ARM = [['away', 'Armed Away', 'Watches everywhere while the house is empty'],
    ['disarmed', 'Disarmed', 'No siren. Camera still records events'],
    ['home', 'Armed Stay', 'Watches gate and compound while you are inside']];
  var PLACES = ['on the parlour table', 'on the bedroom shelf', 'in the kitchen', 'near the front door', 'with you'];

  /* ---------- pages ---------- */
  var PAGES = {
    brain:['Ụlọ Brain', function () {
      var b = mind(); if (!b) return membersOnly();
      var things = Object.keys(b.things).map(function (k) {
        var t = b.things[k];
        return '<li><strong>' + esc(k) + '</strong> ' + esc(t.place) + '<small>' + (t.by === 'camera' ? 'camera, simulated' : 'you told me') + ' · ' + when(t.at) + '</small></li>';
      }).join('');
      var words = B.top(b.words, 8), langs = B.top(b.langs, 2);
      var left = B.leftBehind(b);
      var AUTH = [['auto', 'Act on my own'], ['ask', 'Ask me first'], ['watch', 'Only watch']];
      var mine = '<h2>What Ụlọ may do</h2>' + card('<div class="segmented">' + AUTH.map(function (x) {
          return '<button type="button" data-auth="' + x[0] + '" class="' + (b.authority === x[0] ? 'active' : '') + '" aria-pressed="' + (b.authority === x[0]) + '">' + x[1] + '</button>';
        }).join('') + '</div><p class="hint">It never opens the gate or a lock, and never disarms the alarm.</p>' +
        '<label>Room temperature now (simulated sensor): <output id="tempOut">' + temp + '°C</output><input type="range" id="temp" min="20" max="36" value="' + temp + '"></label>' +
        '<p class="hint">You seem comfortable at about ' + b.comfort + '°C. Ụlọ adjusts this when you overrule it.</p>' +
        suggestions.map(function (a, i) { return '<button type="button" class="ghost-btn" data-do="' + i + '">' + esc(label(a)) + '</button>'; }).join('')) +
        '<h2>What Ụlọ noticed</h2>' + card(b.log.length ? '<ul class="events">' + b.log.slice(0, 6).map(function (x) { return '<li>' + esc(x.text) + '<small>' + when(x.at) + '</small></li>'; }).join('') + '</ul>' : '<p class="hint">Records appear as you use your home.</p>') +
        '<h2>Library</h2>' + card(Object.keys(B.KNOWLEDGE).concat(Object.keys(b.library)).filter(function (k, i, a) { return a.indexOf(k) === i; }).map(function (k) {
          return '<p><strong>' + esc(k) + '</strong> <span class="hint">' + esc(b.library[k] || B.KNOWLEDGE[k]) + (B.usualPlace(b, k) ? '. Usually ' + esc(B.usualPlace(b, k)) : '') + '</span></p>';
        }).join(''), 'library');
      return card('<form id="tellForm" class="tell"><input id="tellInput" autocomplete="off" aria-label="Tell Ụlọ about you" placeholder="I like jollof rice"><button type="submit">Tell</button></form>' +
          '<p class="hint">Try: “my keys are on the parlour table”, “I leave for work at 7:30”, “where is my wallet”.</p><p class="reply" id="tellReply" aria-live="polite"></p>') +
        '<h2>About you</h2>' + card('<p>' + esc(B.summary(b)) + '</p>' +
          (words.length ? '<p class="hint">Words you use: ' + esc(words.join(', ')) + (langs.length ? '. You mostly speak ' + esc(langs.join(' and ')) : '') + '.</p>' : '')) +
        '<h2>Where your things are</h2>' + card((things ? '<ul class="events">' + things + '</ul>' : '<p class="hint">Nothing yet.</p>') +
          '<p class="hint">Camera recognition is simulated until your camera is linked. Show it something:</p>' +
          '<div class="pair"><select id="seeItem" aria-label="Item">' + B.ITEMS.map(function (x) { return '<option>' + x + '</option>'; }).join('') +
          '</select><select id="seePlace" aria-label="Place">' + PLACES.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></div>' +
          '<button type="button" class="ghost-btn" data-act="see">Camera sees it</button>') +
        '<h2>Before you leave</h2>' + card('<label>I leave at<input type="time" id="leaveTime" value="' + esc(b.leave.time) + '"></label>' +
          '<label>My phone number for SMS<input type="tel" id="smsPhone" value="' + esc(b.phone) + '" placeholder="080…"></label>' +
          '<button type="button" class="primary-btn" data-act="leaving">I am leaving now</button>' +
          (left.length ? '<a class="ghost-btn" id="smsLink" href="sms:' + encodeURIComponent(b.phone) + '?body=' + encodeURIComponent(B.forgetMessage(left, myName())) + '">Send this as an SMS</a>' : '') +
          '<p class="hint">Ụlọ checks at your leaving time on work days while the app is open. Automatic SMS needs an SMS service, which is not connected yet.</p>') + mine;
    }],
    todo:['To-Do', function () {
      var b = mind(); if (!b) return membersOnly();
      var items = b.todos.slice().reverse().map(function (t) {
        return '<li class="todo' + (t.done ? ' done' : '') + '"><label><input type="checkbox" data-todo="' + esc(t.id) + '"' + (t.done ? ' checked' : '') + '><span>' + esc(t.text) +
          (t.due ? '<small>' + when(t.due) + '</small>' : '') + '</span></label><button type="button" data-del="' + esc(t.id) + '" aria-label="Delete">×</button></li>';
      }).join('');
      return card('<form id="todoForm" class="tell"><input id="todoInput" autocomplete="off" aria-label="New reminder" placeholder="Pay light bill at 5pm"><button type="submit">Add</button></form>') +
        (items ? card('<ul class="events">' + items + '</ul>') : card('<p class="hint">Just say it and Ụlọ will remember. For example:</p>' +
          ['Deep clean on Saturday', 'Pay light bill tomorrow', 'Call Mum in 30 minutes'].map(function (x) { return '<button type="button" class="ghost-btn" data-add="' + x + '">' + x + '</button>'; }).join('')));
    }],
    lights:['Lighting', function () {
      var mood = load('ulo-mood', 'night'), m = MOODS.filter(function (x) { return x.id === mood; })[0] || MOODS[0];
      return '<div class="room-art" style="--mood:' + m.color + '" aria-hidden="true"><span class="lamp-a"></span><span class="win"></span><span class="sofa"></span></div>' +
        '<div class="moods">' + MOODS.map(function (x) {
          return '<button type="button" data-mood="' + x.id + '" class="' + (x.id === mood ? 'active' : '') + '" aria-pressed="' + (x.id === mood) + '"><i style="--mood:' + x.color + '"></i>' + x.name + '</button>';
        }).join('') + '</div><p class="hint">The lights switch now (simulated). Colours will apply when colour bulbs are linked.</p>';
    }],
    energy:['Energy', function () {
      var tariff = load('ulo-tariff', 0), s = app.state, e = B.energy(s.devices, tariff);
      var on = Object.keys(s.devices).filter(function (id) { return s.devices[id] && B.WATTS[id]; })
        .sort(function (a, c) { return B.WATTS[c] - B.WATTS[a]; });
      var src = { nepa:'NEPA', inverter:'Inverter', generator:'Generator' }[s.power];
      return card('<div class="big-num">' + e.watts + '<small> W</small></div><p class="hint">Estimated power in use now, on ' + src + '</p>' +
          '<div class="stats"><p><strong>' + e.kwhDay + ' kWh</strong>a day at this rate</p><p><strong>' + (tariff ? '₦' + e.costDay.toLocaleString() : 'Not set') + '</strong>cost a day</p></div>', 'hero-card') +
        '<h2>Biggest users right now</h2>' + card(on.length ? on.map(function (id) {
          return '<div class="bar"><span>' + esc(app.deviceName(id)) + '</span><i style="width:' + Math.max(4, Math.round(B.WATTS[id] / 11)) + '%"></i><em>' + B.WATTS[id] + ' W</em></div>';
        }).join('') : '<p class="hint">Everything is off.</p>') +
        '<h2>Electricity price</h2>' + card('<label>₦ per kWh (check your bill or meter token)<input type="number" min="0" id="tariff" inputmode="decimal" value="' + (tariff || '') + '"></label>' +
          '<p class="hint">Figures use typical wattages. A smart meter will give real readings.</p>');
    }],
    away:['Away & Home', function () {
      return card('<div class="arms">' + ARM.map(function (a) {
        return '<button type="button" data-mode="' + a[0] + '" class="' + (app.state.arm === a[0] ? 'active' : '') + '" aria-pressed="' + (app.state.arm === a[0]) + '"><i>' + svg(a[0] === 'home' ? 'home' : 'away') + '</i>' + a[1] + '</button>';
      }).join('') + '</div><p class="hint">' + ARM.filter(function (a) { return a[0] === app.state.arm; })[0][2] + '.</p>') +
        card(row('Camera', 'Live view and security demo', 'data-tab="camera"') + row('Away routine', 'What Ụlọ does when you go out', 'data-tab="ask"'), 'list');
    }],
    alerts:['Message centre', function () {
      var b = mind(); if (!b) return membersOnly();
      var list = b.alerts.map(function (a) { return '<li class="' + (a.read ? '' : 'unread') + '">' + esc(a.text) + '<small>' + when(a.at) + '</small></li>'; }).join('');
      b.alerts.forEach(function (a) { a.read = true; }); keep(); badge();
      return card(list ? '<ul class="events">' + list + '</ul>' : '<p class="hint">No messages yet. Forgotten items and reminders show here.</p>') +
        '<h2>Device alerts</h2>' + card(Object.keys(app.state.devices).map(function (id) {
          return '<div class="srow"><span><strong>' + esc(app.deviceName(id)) + '</strong></span><em class="online">' + (window.UloHome && window.UloHome.linked(id) ? 'Home server' : 'Simulated') + '</em></div>';
        }).join(''), 'list');
    }],
    home:['Home management', function () {
      var st = app.status(), name = st.user ? st.user.profile.homeName : 'Guest home';
      return card(row('Home name', '', 'data-profile="secProfile"', esc(name)) + row('My Home in 3D', '', 'data-page="home3d"') + row('Rooms and devices', '', 'data-tab="rooms"') +
          row('Phone and assistant', 'Calls, messages, calendar (simulated)', 'data-tab="ask" data-sub="assistant"'), 'list') +
        card(row('Third-party devices', 'Google Home, Tuya and Matter arrive with the Ụlọ Bridge', 'data-act="soon"', 'Not linked'), 'list');
    }],
    settings:['Settings', function () {
      var st = app.status(), member = st.signedIn && st.role === 'member';
      var lang = $('#langSelect').selectedOptions[0].textContent;
      return (member ? card(row('Personal information', '', 'data-profile="secProfile"') + row('Account and security', '', 'data-profile="secAccount"') + row('Voice, learning and quiet hours', '', 'data-profile="secSettings"'), 'list') : '') +
        card(swRow('tone', 'Touch tone', 'A short click when you tap', load('ulo-tone', false)) +
          '<label class="srow"><span><strong>Text size</strong></span><select id="pageTextSize"><option value="1">Normal</option><option value="1.12">Large</option><option value="1.25">Extra large</option></select></label>' +
          row('Language', '', 'data-act="lang"', esc(lang)), 'list') +
        card(row('Home server', 'Control real devices without the internet', 'data-page="server"') + row('Privacy', 'What Ụlọ may remember and see', 'data-page="privacy"') + row('Reset devices', 'Back to the starting state', 'data-act="reset"') + row('About', '', 'data-page="about"'), 'list') +
        (st.signedIn ? '<button type="button" class="signout-btn" data-act="signout">Sign out / switch account</button>' : '');
    }],
    privacy:['Privacy', function () {
      var b = mind(); if (!b) return membersOnly();
      return card(swRow('pLearn', 'Let Ụlọ learn about me', 'Likes, food, habits and the words you use. Stored only on this phone.', b.learn), 'list') +
        card(swRow('pSee', 'Camera may note where things are', 'Simulated today. With a real camera, everyone in the home should know it is on.', b.see), 'list') +
        card(row('AI memory', 'See what Ụlọ remembers', 'data-page="brain"') + row('Delete AI memory', 'Removes everything learned about you', 'data-act="wipe"'), 'list');
    }],
    help:['Help centre', function () {
      return card('<h2>Talking to Ụlọ</h2><p>“Put on light”, “gbanye ọkụ”, “movie night”, “where is my wallet”, “remind me to lock the gate at 10pm”.</p>' +
          '<h2>What is real and what is simulated</h2><p>Devices you link under Settings, Home server, switch for real. Everything else, including camera recognition, alarm, temperature, phone pairing and energy readings, is still simulated.</p>') +
        card('<a class="ghost-btn" href="mailto:cybertechxengineering@gmail.com?subject=Ulo%20AI%20help">Email Cybertechx</a>');
    }],
    about:['About', function () {
      return card('<h2>Ụlọ AI</h2><p>Your home. Your language.</p><p class="hint">Built by Cybertechx Engineering Enterprises / Judah Ike.</p>');
    }]
  };

  /* ---------- page shell ---------- */
  var shell = document.createElement('div');
  shell.className = 'page'; shell.id = 'page'; shell.hidden = true;
  shell.setAttribute('role', 'dialog'); shell.setAttribute('aria-labelledby', 'pageTitle');
  shell.innerHTML = '<div class="page-head"><button type="button" id="pageBack" aria-label="Back">‹</button><h1 id="pageTitle"></h1></div><div class="page-body" id="pageBody"></div>';
  $('#appShell').appendChild(shell);
  var stack = [];
  function render() {
    var id = stack[stack.length - 1];
    shell.hidden = !id;
    document.body.classList.toggle('page-open', !!id);
    if (!id) return;
    $('#pageTitle').textContent = PAGES[id][0];
    $('#pageBody').innerHTML = PAGES[id][1]();
    var ts = $('#pageTextSize'); if (ts) ts.value = $('#setTextSize').value;
  }
  function open(id) {
    if (!PAGES[id]) return;
    stack.push(id); history.pushState({ page:stack.length }, '');
    render(); shell.scrollTop = 0;
  }
  function closeAll() { stack = []; render(); }
  window.addEventListener('popstate', function () { if (stack.length) { stack.pop(); render(); } });
  $('#pageBack').addEventListener('click', function () { history.back(); });
  function goTab(view, sub) {
    closeAll(); app.show(view);
    if (sub) { var s = $('[data-panel="' + sub + '"]'); if (s) s.click(); }
  }

  var ACTIONS = {
    signup:function () { closeAll(); app.signup(); },
    see:function () {
      var b = mind(); if (!b.see) return app.say('Camera noting is off. Switch it on in Privacy.');
      B.see(b, $('#seeItem').value, $('#seePlace').value, Date.now(), 'camera'); keep(); render();
    },
    leaving:function () {
      var b = mind(), left = B.leftBehind(b);
      if (left.length) alertUser(B.forgetMessage(left, myName())); else app.say('You are good to go. Safe journey!');
      render();
    },
    lang:function () { closeAll(); var s = $('#langSelect'); s.focus(); if (s.showPicker) { try { s.showPicker(); } catch (e) {} } },
    reset:function () { $('#resetHomeBtn').click(); },
    signout:function () { closeAll(); $(app.status().role === 'guest' ? '#guestEndBtn' : '#signOutBtn').click(); },
    soon:function () { app.say('Third-party linking arrives with the Ụlọ Bridge.'); },
    wipe:function () {
      if (!window.confirm('Delete everything Ụlọ has learned about you?')) return;
      brain = B.create(); keep(); render(); app.say('AI memory deleted.');
    }
  };

  $('#appShell').addEventListener('click', function (e) {
    var el = e.target.closest('[data-page],[data-act],[data-tab],[data-profile],[data-mood],[data-mode],[data-add],[data-del],[data-auth],[data-do]');
    if (!el) return;
    var d = el.dataset;
    if (d.page) open(d.page);
    else if (d.tab) goTab(d.tab, d.sub);
    else if (d.profile) { goTab('profile'); var sec = document.getElementById(d.profile); sec.open = true; sec.scrollIntoView({ block:'center' }); }
    else if (d.act) ACTIONS[d.act]();
    else if (d.auth) { var bb = mind(); bb.authority = d.auth; keep(); think(); render(); }
    else if (d.do) { perform(suggestions.splice(+d.do, 1)[0]); render(); }
    else if (d.mood) {
      var m = MOODS.filter(function (x) { return x.id === d.mood; })[0];
      store('ulo-mood', m.id); app.setDevice('light', m.on); render();
    }
    else if (d.mode) { if (app.requireMember('alarm_control')) app.setArm(d.mode); else closeAll(); render(); }
    else if (d.add) { B.addTodo(mind(), d.add); keep(); render(); }
    else if (d.del) { var b = mind(); b.todos = b.todos.filter(function (t) { return t.id !== d.del; }); keep(); render(); }
  });
  shell.addEventListener('submit', function (e) {
    e.preventDefault();
    var b = mind(); if (!b) return;
    if (e.target.id === 'todoForm') {
      var v = $('#todoInput').value.trim(); if (!v) return;
      B.addTodo(b, v); keep(); render();
    } else if (e.target.id === 'tellForm') {
      var said = $('#tellInput').value.trim(); if (!said) return;
      var reply = B.hear(b, said) || 'I did not catch that. Try “I like …” or “my keys are on …”.';
      B.observe(b, said); keep(); render(); $('#tellReply').textContent = reply;
    }
  });
  shell.addEventListener('change', function (e) {
    var el = e.target, b = mind();
    if (el.dataset.todo) { b.todos.forEach(function (t) { if (t.id === el.dataset.todo) t.done = el.checked; }); keep(); render(); }
    else if (el.id === 'temp') { temp = +el.value; store('ulo-temp', temp); think(); render(); }
    else if (el.id === 'leaveTime') { b.leave.time = el.value; b.alertedOn = ''; keep(); }
    else if (el.id === 'smsPhone') { b.phone = el.value.replace(/[^\d+ ]/g, ''); keep(); render(); }
    else if (el.id === 'tariff') { store('ulo-tariff', Math.max(0, +el.value || 0)); render(); }
    else if (el.id === 'pLearn') { b.learn = el.checked; keep(); }
    else if (el.id === 'pSee') { b.see = el.checked; keep(); }
    else if (el.id === 'tone') store('ulo-tone', el.checked);
    else if (el.id === 'pageTextSize') { var s = $('#setTextSize'); s.value = el.value; s.dispatchEvent(new Event('change')); }
  });

  var audio = null;
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#appShell button') || !load('ulo-tone', false)) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = 620; g.gain.value = 0.03; o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + 0.04);
    } catch (err) {}
  });

  /* ---------- entry points: Home services, ask bar, Profile list ---------- */
  var SERVICES = [['brain', 'Ụlọ Brain'], ['todo', 'To-Do'], ['lights', 'Lighting'], ['energy', 'Energy'], ['away', 'Away mode'], ['alerts', 'Messages']];
  $('#securityCard').insertAdjacentHTML('afterend', '<div class="services">' + SERVICES.map(function (s) {
    return '<button type="button" data-page="' + s[0] + '" class="c-' + s[0] + '"><i>' + svg(s[0]) + '</i>' + s[1] + '</button>';
  }).join('') + '</div>');
  $('#view-home').insertAdjacentHTML('beforeend', '<form id="homeAsk" class="tell ask-bar"><input id="homeAskInput" autocomplete="off" aria-label="Ask Ụlọ" placeholder="How can I help?"><button type="submit">Ask</button></form>');
  $('#homeAsk').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('#homeAskInput').value.trim(); if (!v) return;
    $('#homeAskInput').value = ''; app.show('ask'); app.command(v);
  });
  $('#secApp').insertAdjacentHTML('beforebegin', card(iconRow('home', 'home', 'Home management') + iconRow('alerts', 'alerts', 'Message centre') +
    iconRow('brain', 'brain', 'Ụlọ Brain') + iconRow('settings', 'settings', 'Settings') + iconRow('privacy', 'privacy', 'Privacy') + iconRow('help', 'help', 'Help centre'), 'list me-list'));

  function badge() {
    var b = mind(), n = b ? b.alerts.filter(function (a) { return !a.read; }).length : 0;
    $$('.services .c-alerts').forEach(function (x) { x.classList.toggle('has-new', n > 0); });
  }

  /* ---------- the watchful part: reminders and leaving time (while the app is open) ---------- */
  /* A deleted account takes its memory with it. */
  function prune() {
    try {
      var ids = load('ulo-accounts-v1', { users:[] }).users.map(function (u) { return u.id; });
      Object.keys(localStorage).forEach(function (k) {
        if ((k.indexOf('ulo-brain-v1:') === 0 || k.indexOf('ulo-plan-v1:') === 0) && ids.indexOf(k.slice(k.indexOf(':') + 1)) === -1) localStorage.removeItem(k);
      });
    } catch (e) {}
  }
  function tick() {
    prune();
    var b = mind(); if (!b) return;
    var now = Date.now();
    b.todos.forEach(function (t) {
      if (t.due && t.due <= now && !t.done && !t.rung) { t.rung = true; keep(); alertUser('⏰ Reminder: ' + t.text); }
    });
    if (B.timeToCheck(b, now)) {
      B.markChecked(b, now); keep();
      var left = B.leftBehind(b);
      if (left.length) alertUser(B.forgetMessage(left, myName()));
    }
    think(); badge();
  }
  setInterval(tick, 20000);
  setTimeout(tick, 1500);

  window.UloServices = {
    open:open, close:closeAll, changed:changed,
    armed:function (mode) { if (mode === 'away') setTimeout(function () { depart(true); }, 0); },
    addPage:function (id, title, html) { PAGES[id] = [title, html]; },
    refresh:render, mind:mind,
    /* Ask Ụlọ and voice: give the brain first look at what was said. */
    hear:function (raw, lang) {
      var b = mind(); if (!b) return null;
      B.observe(b, raw, lang);
      if (B.isLeaving(raw)) { keep(); return depart(true) || 'Safe journey! You have your things.'; }
      var reply = B.hear(b, raw); keep();
      return reply;
    }
  };
})();

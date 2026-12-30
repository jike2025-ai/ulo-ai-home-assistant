/* My Home in 3D: a floor plan made from the rooms your devices are in.
   Generate it, start from a template, describe it to Ụlọ, or build it room by room. */
(function (global) {
  'use strict';
  var COLS = 8, ROWS = 14;
  var TYPES = ['Parlour', 'Bedroom', 'Kitchen', 'Bathroom', 'Dining', 'Study', 'Balcony', 'Compound'];

  /* Arrange named rooms: parlour across the top, others in pairs, outside spaces last. */
  function layout(names) {
    var order = function (n) { return /^parlour/i.test(n) ? 0 : /^balcony/i.test(n) ? 2 : /^compound/i.test(n) ? 3 : 1; };
    var list = names.slice().sort(function (a, b) { return order(a) - order(b); });
    var rooms = [], y = 0;
    function put(name, x, w, h) { rooms.push({ id:'r' + rooms.length, name:name, kind:name.replace(/ \d+$/, ''), x:x, y:y, w:w, h:h }); }
    var mid = list.filter(function (n) { return order(n) === 1; });
    var h = mid.length > 6 ? 2 : 3;
    list.filter(function (n) { return order(n) === 0; }).forEach(function (n) { put(n, 0, COLS, 3); y += 3; });
    for (var i = 0; i < mid.length; i += 2) {
      put(mid[i], 0, mid[i + 1] ? 4 : COLS, h);
      if (mid[i + 1]) put(mid[i + 1], 4, 4, h);
      y += h;
    }
    list.filter(function (n) { return order(n) > 1; }).forEach(function (n) { put(n, 0, COLS, order(n) === 2 ? 1 : 2); y += order(n) === 2 ? 1 : 2; });
    return { rooms:rooms, hub:rooms.length ? rooms[0].id : '' };
  }
  /* “3 bedrooms, a parlour, kitchen and balcony” -> rooms. Rooms that hold devices are always kept. */
  function fromText(text, needed) {
    var t = String(text || '').toLowerCase().replace(/living room|sitting room|palour|parlor/g, 'parlour')
      .replace(/\bone\b/g, '1').replace(/\btwo\b/g, '2').replace(/\bthree\b/g, '3').replace(/\bfour\b/g, '4').replace(/\bfive\b/g, '5');
    var names = [];
    TYPES.forEach(function (type) {
      var k = type.toLowerCase(), m = t.match(new RegExp('(\\d)\\s*-?\\s*' + k));
      var n = m ? Math.min(+m[1], 5) : (t.indexOf(k) !== -1 ? 1 : 0);
      for (var i = 0; i < n; i++) names.push(i ? type + ' ' + (i + 1) : type);
    });
    if (!names.length) return null;
    (needed || []).forEach(function (r) {
      if (!names.some(function (x) { return x.indexOf(r) === 0; })) names.push(r);
    });
    return layout(names);
  }
  var TEMPLATES = {
    'Self-contain':['Parlour', 'Kitchen', 'Bathroom', 'Compound'],
    '2-bedroom flat':['Parlour', 'Bedroom', 'Bedroom 2', 'Kitchen', 'Bathroom', 'Balcony', 'Compound'],
    '3-bedroom bungalow':['Parlour', 'Bedroom', 'Bedroom 2', 'Bedroom 3', 'Kitchen', 'Dining', 'Bathroom', 'Compound']
  };
  /* Which plan room holds each device. */
  function place(plan, devices) {
    var by = {}, loose = [];
    devices.forEach(function (d) {
      var r = plan.rooms.filter(function (x) { return (x.kind || x.name).toLowerCase().indexOf(d.room.toLowerCase()) === 0; })[0];
      if (r) (by[r.id] = by[r.id] || []).push(d); else loose.push(d);
    });
    return { rooms:by, loose:loose };
  }
  function fit(r) {
    r.w = Math.max(2, Math.min(COLS, r.w)); r.h = Math.max(1, Math.min(6, r.h));
    r.x = Math.max(0, Math.min(COLS - r.w, r.x)); r.y = Math.max(0, Math.min(ROWS - r.h, r.y));
    return r;
  }

  var api = { layout:layout, fromText:fromText, place:place, fit:fit, TEMPLATES:TEMPLATES };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  var S = global.UloServices, app = global.UloApp;
  if (!S || !app) return;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var angle = -28, tilt = 55, plan = null, owner = null, picked = '';
  var MARK = { light:'💡', bedlight:'💡', fan:'🌀', tv:'📺', ac:'❄️', socket:'🔌', door:'🚪', lock:'🔒', pump:'💧', fridge:'🧊' };

  function needed() {
    return app.devices.map(function (d) { return d.room; }).filter(function (r, i, a) { return a.indexOf(r) === i; });
  }
  function key() { var st = app.status(); return st.role === 'member' && st.user ? st.user.id : 'guest'; }
  function current() {
    if (owner !== key()) {
      owner = key(); plan = null; picked = '';
      if (owner !== 'guest') try { plan = JSON.parse(localStorage.getItem('ulo-plan-v1:' + owner)); } catch (e) {}
      if (!plan || !plan.rooms) plan = layout(needed().concat('Balcony'));
    }
    return plan;
  }
  function keep() { if (owner !== 'guest') try { localStorage.setItem('ulo-plan-v1:' + owner, JSON.stringify(plan)); } catch (e) {} }
  function use(p, message) { plan = p; picked = ''; keep(); S.refresh(); app.say(message); }

  function stand() { return 'rotateZ(' + -angle + 'deg) rotateX(' + -tilt + 'deg)'; }
  function view() {
    var p = current(), at = place(p, app.devices), state = app.state.devices;
    var rows = Math.max.apply(null, p.rooms.map(function (r) { return r.y + r.h; }).concat(4));
    var cell = Math.min(31, Math.floor(340 / rows));
    var rooms = p.rooms.map(function (r) {
      var here = at.rooms[r.id] || [];
      var lit = here.some(function (d) { return /light/.test(d.id) && state[d.id]; });
      return '<div class="h-room' + (lit ? ' lit' : '') + (r.id === picked ? ' picked' : '') + (/^(balcony|compound)/i.test(r.name) ? ' open-air' : '') +
        '" data-room="' + r.id + '" style="left:' + r.x * cell + 'px;top:' + r.y * cell + 'px;width:' + r.w * cell + 'px;height:' + r.h * cell + 'px">' +
        '<i class="w n"></i><i class="w s"></i><i class="w e"></i><i class="w wst"></i>' +
        '<span class="h-name" style="transform:translate(-50%,-50%) translateZ(34px) ' + stand() + '">' + esc(r.name) + '</span><span class="h-devs">' +
        here.map(function (d) {
          return '<button type="button" class="h-dev' + (state[d.id] ? ' on' : '') + '" data-dev="' + d.id + '" aria-label="' + esc(d.name) + '" style="transform:translateZ(16px) ' + stand() + '">' + MARK[d.id] + '</button>';
        }).join('') +
        (p.hub === r.id ? '<span class="h-hub" style="transform:translateZ(30px) ' + stand() + '">Ụlọ</span>' : '') + '</span></div>';
    }).join('');
    var sel = p.rooms.filter(function (r) { return r.id === picked; })[0];
    var edit = sel ? '<label>Room name<input id="roomName" maxlength="20" value="' + esc(sel.name) + '"></label>' +
        '<div class="nudges">' + [['left', '←'], ['up', '↑'], ['down', '↓'], ['right', '→'], ['wider', 'Wider'], ['narrower', 'Narrower'], ['longer', 'Longer'], ['shorter', 'Shorter']].map(function (a) {
          return '<button type="button" data-plan="' + a[0] + '" aria-label="' + a[0] + '">' + a[1] + '</button>';
        }).join('') + '</div><button type="button" class="ghost-btn" data-plan="hub">Ụlọ device is in this room</button>' +
        '<button type="button" class="danger-btn" data-plan="remove">Remove room</button>'
      : '<p class="hint">Tap a room to move, resize or rename it.</p>';
    return '<div class="stage" id="stage"><div class="floor" style="width:' + COLS * cell + 'px;height:' + rows * cell + 'px;transform:translate(-50%,-50%) rotateX(' + tilt + 'deg) rotateZ(' + angle + 'deg)">' + rooms + '</div></div>' +
      '<div class="pair even"><button type="button" class="ghost-btn" data-plan="turn">Turn</button><button type="button" class="ghost-btn" data-plan="tilt">' + (tilt ? 'Top view' : '3D view') + '</button></div>' +
      '<p class="hint">Drag to turn. Tap a device to switch it (simulated).' + (at.loose.length ? ' Not on the plan: ' + esc(at.loose.map(function (d) { return d.name; }).join(', ')) + '.' : '') + '</p>' +
      '<h2>Make my home</h2><div class="scard"><button type="button" class="primary-btn" data-plan="auto">Generate from my devices</button>' +
      '<form id="describe" class="tell"><input id="describeInput" autocomplete="off" aria-label="Describe your home" placeholder="3 bedrooms, parlour, kitchen"><button type="submit">Build</button></form>' +
      '<div class="chips">' + Object.keys(TEMPLATES).map(function (n) { return '<button type="button" data-template="' + n + '">' + n + '</button>'; }).join('') + '</div></div>' +
      '<h2>Edit rooms</h2><div class="scard">' + edit + '<div class="pair"><select id="newRoom" aria-label="Room type">' + TYPES.map(function (n) { return '<option>' + n + '</option>'; }).join('') +
      '</select><button type="button" class="ghost-btn" data-plan="add">Add room</button></div></div>';
  }
  S.addPage('home3d', 'My Home 3D', view);

  var MOVES = { left:['x', -1], right:['x', 1], up:['y', -1], down:['y', 1], wider:['w', 1], narrower:['w', -1], longer:['h', 1], shorter:['h', -1] };
  var dragged = false;
  $('#page').addEventListener('click', function (e) {
    var el = e.target.closest('[data-dev],[data-plan],[data-template],[data-room]');
    if (!el || dragged) return;
    var d = el.dataset, p = current(), r = p.rooms.filter(function (x) { return x.id === picked; })[0];
    if (d.dev) {
      if (d.dev === 'door' || d.dev === 'lock') return app.say('Use the Home screen for gates and locks, so you can confirm.');
      app.setDevice(d.dev); return S.refresh();
    }
    if (d.template) return use(layout(TEMPLATES[d.template]), d.template + ' template ready.');
    if (d.room) { picked = d.room; return S.refresh(); }
    var a = d.plan;
    if (a === 'turn') angle = angle >= 135 ? -135 : angle + 45;
    else if (a === 'tilt') { tilt = tilt ? 0 : 55; if (!tilt) angle = 0; }
    else if (a === 'auto') return use(layout(needed().concat('Balcony')), 'I drew your home from the rooms your devices are in.');
    else if (a === 'add') {
      var type = $('#newRoom').value, same = p.rooms.filter(function (x) { return (x.kind || x.name) === type; }).length;
      var bottom = Math.max.apply(null, p.rooms.map(function (x) { return x.y + x.h; }).concat(0));
      if (bottom + 2 > ROWS) return app.say('The plan is full. Make some rooms shorter first.');
      var room = { id:'u' + Date.now().toString(36), name:same ? type + ' ' + (same + 1) : type, kind:type, x:0, y:bottom, w:4, h:2 };
      p.rooms.push(room); picked = room.id;
    }
    else if (r && a === 'hub') p.hub = r.id;
    else if (r && a === 'remove') { p.rooms = p.rooms.filter(function (x) { return x !== r; }); picked = ''; }
    else if (r && MOVES[a]) { r[MOVES[a][0]] += MOVES[a][1]; fit(r); }
    keep(); S.refresh();
  });
  $('#page').addEventListener('submit', function (e) {
    if (e.target.id !== 'describe') return;
    e.preventDefault();
    var p = fromText($('#describeInput').value, needed());
    if (p) use(p, 'Your home plan is ready. Adjust any room below.');
    else app.say('Tell me the rooms, like “2 bedrooms, parlour and balcony”.');
  });
  $('#page').addEventListener('change', function (e) {
    if (e.target.id !== 'roomName') return;
    var r = current().rooms.filter(function (x) { return x.id === picked; })[0], name = e.target.value.trim();
    if (r && name) { r.name = name; keep(); S.refresh(); }
  });
  var startX = null, startAngle = 0;
  $('#page').addEventListener('pointerdown', function (e) {
    dragged = false;
    if (e.target.closest('#stage')) { startX = e.clientX; startAngle = angle; }
  });
  window.addEventListener('pointermove', function (e) {
    if (startX === null || Math.abs(e.clientX - startX) < 8) return;
    dragged = true; angle = Math.round(startAngle + (e.clientX - startX) / 2); S.refresh();
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function () { startX = null; }); });

  $('#securityCard').insertAdjacentHTML('afterend', '<button type="button" class="home3d-card" data-page="home3d"><i aria-hidden="true"></i><span><strong>My Home in 3D</strong><small>See every room and device</small></span><b aria-hidden="true">›</b></button>');
})(typeof window !== 'undefined' ? window : globalThis);

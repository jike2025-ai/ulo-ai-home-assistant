/* Ụlọ Brain: what Ụlọ remembers about one member. Pure logic, no DOM.
   Stored only on this device. Camera sightings are simulated until the Ụlọ Bridge
   can link a real camera and recognise objects. */
(function (global) {
  'use strict';

  var ITEMS = ['wallet', 'keys', 'phone', 'work bag', 'laptop', 'glasses', 'id card', 'cup'];
  var ALIASES = { key:'keys', purse:'wallet', bag:'work bag', handbag:'work bag', 'phone charger':'charger',
    spectacles:'glasses', 'identity card':'id card' };
  var CARRY = { wallet:1, keys:1, phone:1, 'work bag':1, laptop:1, glasses:1, 'id card':1 };
  var STOP = ('the a an and or to of in on at is am are was be i my me you your it this that for with do does did ' +
    'can could will would please abeg make no not put turn what where when who how dey na go don con wey una ' +
    'light fan off tv set').split(' ');

  function clip(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n || 80); }
  function itemName(raw) {
    var n = clip(raw, 30).toLowerCase().replace(/^(my|the)\s+/, '').replace(/[.?!]+$/, '');
    return ALIASES[n] || n;
  }

  function create(input) {
    var i = input && typeof input === 'object' ? input : {};
    var b = { learn:i.learn !== false, see:i.see !== false, phone:clip(i.phone, 20),
      leave:{ time:/^\d\d:\d\d$/.test(i.leave && i.leave.time) ? i.leave.time : '', days:[1, 2, 3, 4, 5] },
      facts:[], things:{}, todos:[], words:{}, langs:{}, alerts:[], alertedOn:clip(i.alertedOn, 10),
      authority:['auto', 'ask', 'watch'].indexOf(i.authority) !== -1 ? i.authority : 'auto',
      comfort:+i.comfort >= 18 && +i.comfort <= 32 ? +i.comfort : 26,
      library:{}, places:{}, habits:{}, done:{}, log:[] };
    Object.keys(i.library || {}).slice(0, 200).forEach(function (k) { b.library[clip(k, 40)] = clip(i.library[k], 80); });
    ['places', 'habits', 'done'].forEach(function (k) {
      Object.keys(i[k] || {}).slice(0, 300).forEach(function (n) { b[k][n] = JSON.parse(JSON.stringify(i[k][n])); });
    });
    (Array.isArray(i.log) ? i.log : []).slice(0, 200).forEach(function (x) {
      if (x && x.text) b.log.push({ text:clip(x.text, 200), at:+x.at || 0 });
    });
    if (i.leave && Array.isArray(i.leave.days))
      b.leave.days = i.leave.days.filter(function (d) { return d >= 0 && d <= 6; });
    (Array.isArray(i.facts) ? i.facts : []).slice(-100).forEach(function (f) {
      if (f && f.text) b.facts.push({ kind:clip(f.kind, 10), text:clip(f.text), at:+f.at || 0 });
    });
    Object.keys(i.things || {}).slice(0, 40).forEach(function (k) {
      var t = i.things[k];
      if (t && t.place) b.things[clip(k, 30)] = { place:clip(t.place, 50), at:+t.at || 0, by:clip(t.by, 10) };
    });
    (Array.isArray(i.todos) ? i.todos : []).slice(-60).forEach(function (t) {
      if (t && t.text) b.todos.push({ id:clip(t.id, 24), text:clip(t.text, 120), due:+t.due || 0, done:!!t.done, rung:!!t.rung });
    });
    ['words', 'langs'].forEach(function (k) {
      Object.keys(i[k] || {}).slice(0, 200).forEach(function (w) { if (+i[k][w] > 0) b[k][w] = +i[k][w]; });
    });
    (Array.isArray(i.alerts) ? i.alerts : []).slice(0, 30).forEach(function (a) {
      if (a && a.text) b.alerts.push({ text:clip(a.text, 200), at:+a.at || 0, read:!!a.read });
    });
    return b;
  }

  function addFact(b, kind, text, now) {
    text = clip(text).replace(/[.!]+$/, '');
    b.facts = b.facts.filter(function (f) { return f.text.toLowerCase() !== text.toLowerCase(); });
    b.facts.push({ kind:kind, text:text, at:now });
    if (b.facts.length > 100) b.facts.shift();
  }

  function note(b, text, now) {
    b.log.unshift({ text:clip(text, 200), at:now || Date.now() });
    if (b.log.length > 200) b.log.length = 200;
  }
  function see(b, item, place, now, by) {
    var n = itemName(item);
    place = clip(place, 50).replace(/[.!]+$/, '');
    b.things[n] = { place:place, at:now || Date.now(), by:by || 'you' };
    if (/with (me|you)/i.test(place)) return;
    b.places[n] = b.places[n] || {};
    b.places[n][place] = (b.places[n][place] || 0) + 1;
    note(b, by === 'camera' ? 'Camera saw your ' + n + ' ' + place + '.' : 'You told me where your ' + n + ' can be found: ' + place + '.', now);
  }
  function usualPlace(b, n) { return top(b.places[n] || {}, 1)[0] || ''; }

  /* What Ụlọ knows things are. The person can teach it more: “a blue bag is my work bag”. */
  var KNOWLEDGE = {
    wallet:'holds your money and cards; you carry it out', keys:'open your doors; you carry them out',
    phone:'how Ụlọ reaches you; you carry it out', 'work bag':'goes with you to work', laptop:'your work computer',
    glasses:'help you see', 'id card':'proves who you are at work', cup:'for drinking; it stays at home',
    ac:'cools a room and uses the most power', fan:'moves air and uses little power', fridge:'keeps food cold; leave it on',
    pump:'fills the water tank', gate:'keeps the compound secure; Ụlọ never opens it on its own',
    nepa:'the public power supply', inverter:'battery power when NEPA goes; go easy on heavy loads'
  };
  function whatIs(b, raw) {
    var n = itemName(String(raw).replace(/^(a|an|the)\s+/i, ''));
    var meaning = b.library[n] || KNOWLEDGE[n];
    return meaning ? n + ': ' + meaning + (usualPlace(b, n) ? '. Usually ' + usualPlace(b, n) : '') + '.' : '';
  }
  function isLeaving(text) {
    return /^(bye|bye bye|goodbye|see you|i(?: am|'m| dey)? (?:going|go|comot|leaving)(?: out| to work| now| work)?|i dey go|i don comot)[.! ]*$/i.test(clip(text));
  }

  /* ---- habits: the same switch at the same hour on three different days ---- */
  var HABIT_OK = { light:1, bedlight:1, fan:1, tv:1, socket:1 };
  function dayKey(now) { var d = new Date(now); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function learnSwitch(b, id, on, now) {
    if (!b.learn || !HABIT_OK[id] || !on) return;
    var k = id + '@' + new Date(now).getHours(), days = b.habits[k] || [];
    if (days.indexOf(dayKey(now)) === -1) days.push(dayKey(now));
    b.habits[k] = days.slice(-7);
  }

  /* What Ụlọ should do right now. ctx: {now, temp, devices, power, away}. */
  function decide(b, ctx) {
    var out = [], today = dayKey(ctx.now), hour = new Date(ctx.now).getHours();
    function want(key, id, on, why) {
      if (b.done[key] !== today) out.push({ key:key, id:id, on:on, why:why });
    }
    if (!ctx.away) {
      if (ctx.temp >= b.comfort + 2) {
        if (ctx.power === 'inverter') { if (!ctx.devices.fan) want('cool-fan', 'fan', true, 'It is ' + ctx.temp + '°C and you are on inverter, so the fan will save your battery'); }
        else if (!ctx.devices.ac) want('cool-ac', 'ac', true, 'It is ' + ctx.temp + '°C, warmer than you like (' + b.comfort + '°C)');
      }
      Object.keys(HABIT_OK).forEach(function (id) {
        if (!ctx.devices[id] && (b.habits[id + '@' + hour] || []).length >= 3) want('habit-' + id, id, true, 'You usually switch this on around now');
      });
    }
    if (ctx.devices.ac && b.done['cool-ac'] === today && ctx.temp <= b.comfort - 1) want('warm-ac', 'ac', false, 'The room has cooled to ' + ctx.temp + '°C');
    return out;
  }
  /* The person switched off something Ụlọ had switched on: leave it alone today, and learn. */
  function overruled(b, id, now) {
    var today = dayKey(now);
    if (id === 'ac' && b.done['cool-ac'] === today) { b.comfort = Math.min(32, b.comfort + 1); note(b, 'You switched the AC off, so I now treat ' + b.comfort + '°C as comfortable.', now); }
    ['habit-' + id, id === 'ac' ? 'cool-ac' : 'cool-' + id].forEach(function (k) { b.done[k] = today; });
  }

  /* How the person talks: language mix and favourite words (counts only). */
  function observe(b, text, lang) {
    if (!b.learn) return;
    if (lang) b.langs[lang] = (b.langs[lang] || 0) + 1;
    String(text).toLowerCase().split(/[^\p{L}\p{M}']+/u).forEach(function (w) {
      if (w.length < 2 || STOP.indexOf(w) !== -1) return;
      if (w in b.words || Object.keys(b.words).length < 200) b.words[w] = (b.words[w] || 0) + 1;
    });
  }
  function top(map, n) {
    return Object.keys(map).sort(function (a, c) { return map[c] - map[a]; }).slice(0, n);
  }

  function parseDue(text, now) {
    var m = text.match(/\s+in\s+(\d+)\s*(minutes?|mins?|hours?|hrs?)\b/i);
    if (m) return { text:text.replace(m[0], ''), due:now + +m[1] * (/^h/i.test(m[2]) ? 3600000 : 60000) };
    var tomorrow = /\btomorrow\b/i.test(text);
    m = text.match(/\s+(?:at|by)\s+(\d{1,2})(?::(\d\d))?\s*(am|pm)?\b/i);
    var rest = text.replace(/\s*\btomorrow\b/i, '');
    if (!m) {
      if (!tomorrow) return { text:rest, due:0 };
      var t = new Date(now); t.setDate(t.getDate() + 1); t.setHours(8, 0, 0, 0);
      return { text:rest, due:+t };
    }
    var h = +m[1], min = +(m[2] || 0);
    if (h > 23 || min > 59) return { text:rest, due:0 };
    if (m[3]) h = (h % 12) + (/pm/i.test(m[3]) ? 12 : 0);
    var d = new Date(now); d.setHours(h, min, 0, 0);
    if (tomorrow) d.setDate(d.getDate() + 1); else if (+d <= now) d.setDate(d.getDate() + 1);
    return { text:rest.replace(m[0], ''), due:+d };
  }

  function addTodo(b, text, now) {
    var p = parseDue(clip(text, 120), now || Date.now());
    var todo = { id:'t' + (now || Date.now()).toString(36) + b.todos.length, text:clip(p.text, 120), due:p.due, done:false, rung:false };
    b.todos.push(todo);
    return todo;
  }

  function likes(b, kind) {
    return b.facts.filter(function (f) { return f.kind === kind; }).map(function (f) { return f.text; });
  }
  function summary(b) {
    var out = [], l = likes(b, 'like'), d = likes(b, 'dislike'), f = likes(b, 'food'), a = likes(b, 'about');
    if (l.length) out.push('You like ' + l.join(', ') + '.');
    if (d.length) out.push('You do not like ' + d.join(', ') + '.');
    if (f.length) out.push('Food: ' + f.join(', ') + '.');
    if (a.length) out.push(a.join('. ') + '.');
    if (b.leave.time) out.push('You usually leave at ' + b.leave.time + '.');
    return out.join(' ') || 'I am still getting to know you. Tell me what you like, what you eat and when you leave home.';
  }

  /* Understand a sentence meant for the brain. Returns a reply, or null if it is not for us. */
  function hear(b, raw, now) {
    now = now || Date.now();
    var s = clip(raw, 160).replace(/[?!.]+$/, ''), m;
    if ((m = s.match(/^where(?: is| are|'s)? (?:my|the) (.+?)(?: dey)?$/i)) || (m = s.match(/^(?:wey|where) my (.+?)(?: dey)?$/i))) {
      var n = itemName(m[1]), th = b.things[n];
      if (th) return 'Your ' + n + ' was last seen ' + th.place + '.';
      return 'I have not seen your ' + n + ' yet.' + (usualPlace(b, n) ? ' It is usually ' + usualPlace(b, n) + '.' : '');
    }
    if ((m = s.match(/^(?:what is|what's|wetin be) (?:a |an |the )?([\p{L}\p{M} ]{2,30})$/iu))) {
      var known = whatIs(b, m[1]); if (known) return known;
    }
    if (/^(what do (you|u) know about me|what do i (like|eat)|who am i)$/i.test(s)) return summary(b);
    if ((m = s.match(/^remind me (?:to |about )?(.+)$/i))) {
      var todo = addTodo(b, m[1], now);
      return 'Okay, I will remind you: ' + todo.text + (todo.due ? ' (' + new Date(todo.due).toLocaleString([], { weekday:'short', hour:'2-digit', minute:'2-digit' }) + ').' : '.');
    }
    if (!b.learn) return null;
    if ((m = s.match(/^(?:an? |the |this |that )?(.{2,40}?) (?:is|be) my (wallet|keys?|phone|work bag|bag|laptop|glasses|id card|cup)$/i)) && !/^(where|what)\b/i.test(s)) {
      var thing = itemName(m[2]); b.library[thing] = 'your ' + thing + ' is the ' + m[1].toLowerCase();
      note(b, 'Learned: your ' + thing + ' is the ' + m[1].toLowerCase() + '.', now);
      return 'Saved in my library: your ' + thing + ' is the ' + m[1].toLowerCase() + '.';
    }
    if ((m = s.match(/^i (?:usually |normally )?(?:leave|comot|go)(?: home| for work| go work| to work)* (?:by|at) (\d{1,2})(?::(\d\d))?\s*(am|pm)?$/i))) {
      var h = +m[1]; if (m[3]) h = (h % 12) + (/pm/i.test(m[3]) ? 12 : 0);
      if (h > 23 || +(m[2] || 0) > 59) return null;
      b.leave.time = String(h).padStart(2, '0') + ':' + (m[2] || '00');
      return 'Noted. On work days I will check your things at ' + b.leave.time + '.';
    }
    if ((m = s.match(/^(?:my|the) (.+?) (?:is|are|dey) ((?:on|in|inside|under|beside|near|for|at) .+)$/i)) ||
        (m = s.match(/^i (?:left|keep|kept|put|drop|dropped) (?:my|the) (.+?) ((?:on|in|inside|under|beside|near|for|at) .+)$/i))) {
      see(b, m[1], m[2], now, 'you');
      return 'Okay. Your ' + itemName(m[1]) + ' is ' + m[2] + '.';
    }
    if ((m = s.match(/^i (?:don't|dont|do not|no) (?:like|love|eat) (.+)$/i)) || (m = s.match(/^i hate (.+)$/i))) {
      addFact(b, 'dislike', m[1], now); return 'Got it, no ' + m[1] + ' for you.';
    }
    if ((m = s.match(/^my (?:favou?rite|best) (?:food|meal) (?:is|na) (.+)$/i)) || (m = s.match(/^i (?:eat|like to eat|love to eat) (.+)$/i))) {
      addFact(b, 'food', m[1], now); return 'I will remember that you enjoy ' + m[1] + '.';
    }
    if ((m = s.match(/^i (?:really )?(?:like|love|enjoy) (.+)$/i))) {
      addFact(b, 'like', m[1], now); return 'Nice. I will remember you like ' + m[1] + '.';
    }
    if ((m = s.match(/^remember (?:that )?(.+)$/i))) {
      addFact(b, 'about', m[1], now); return 'I will remember that.';
    }
    return null;
  }

  /* Things the person normally carries that are still somewhere at home. */
  function leftBehind(b) {
    return Object.keys(b.things).filter(function (k) {
      return CARRY[k] && !/with (me|you)/i.test(b.things[k].place);
    }).map(function (k) { return { item:k, place:b.things[k].place }; });
  }
  function forgetMessage(list, name) {
    return (name ? name + ', you' : 'You') + ' forgot your ' +
      list.map(function (x) { return x.item + ' (' + x.place + ')'; }).join(' and your ') + '.';
  }
  /* True once per day, from the leaving time until 30 minutes after it. */
  function timeToCheck(b, now) {
    if (!b.leave.time) return false;
    var d = new Date(now), p = b.leave.time.split(':');
    var mins = d.getHours() * 60 + d.getMinutes() - (+p[0] * 60 + +p[1]);
    var today = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    return b.leave.days.indexOf(d.getDay()) !== -1 && mins >= 0 && mins < 30 && b.alertedOn !== today.slice(0, 10);
  }
  function markChecked(b, now) {
    var d = new Date(now);
    b.alertedOn = (d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()).slice(0, 10);
  }

  /* Estimated use from typical wattages; a smart meter will replace this. */
  var WATTS = { light:10, bedlight:9, fan:60, tv:90, ac:1100, fridge:150, pump:750, socket:100, lock:2, door:0 };
  function energy(devicesOn, tariff) {
    var watts = Object.keys(devicesOn).reduce(function (sum, id) {
      return sum + (devicesOn[id] ? (WATTS[id] || 0) : 0);
    }, 0);
    var kwh = watts * 24 / 1000;
    return { watts:watts, kwhDay:Math.round(kwh * 10) / 10, costDay:Math.round(kwh * (+tariff || 0)) };
  }

  var api = { ITEMS:ITEMS, WATTS:WATTS, create:create, hear:hear, observe:observe, top:top, see:see, addTodo:addTodo,
    summary:summary, leftBehind:leftBehind, forgetMessage:forgetMessage, timeToCheck:timeToCheck,
    markChecked:markChecked, energy:energy, note:note, usualPlace:usualPlace, whatIs:whatIs, isLeaving:isLeaving,
    learnSwitch:learnSwitch, decide:decide, overruled:overruled, dayKey:dayKey, KNOWLEDGE:KNOWLEDGE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.UloBrain = api;
})(typeof window !== 'undefined' ? window : globalThis);

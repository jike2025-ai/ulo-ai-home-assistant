/* Ụlọ AI command parser — Igbo-first, Nigerian English & Pidgin aware.
   Rule-based seed parser. Later phases replace/augment this with a trained
   Igbo speech + intent model (see docs/IGBO_LANGUAGE.md). Works in browser
   and Node (for tests). */
(function (global) {
  'use strict';

  function normalize(text) {
    return String(text || '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // ọ->o, ụ->u, ị->i
      .replace(/[’']/g, '')
      .replace(/[^a-z0-9\s-]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  var DEVICES = [
    { id:'light',  words:['oku','light','lights','lamp','bulb','oku oku'] },
    { id:'fan',    words:['fan','faan'] },
    { id:'tv',     words:['tv','television','igbe onyonyo'] },
    { id:'ac',     words:['ac','aircon','air conditioner','oyi'] },
    { id:'door',   words:['uzo','door','gate','onu uzo'] },
    { id:'lock',   words:['lock','smart lock','mkpuchi'] },
    { id:'camera', words:['camera','cctv','kamera'] },
    { id:'generator', words:['generator','gen','ijeneta'] },
    { id:'inverter', words:['inverter','invaata'] },
    { id:'fridge', words:['fridge','refrigerator','igwe oyi'] },
    { id:'pump',   words:['pump','water pump','mmiri pump'] },
    { id:'socket', words:['socket','plug','outlet'] }
  ];

  var ROOMS = [
    { id:'parlour', words:['parlour','parlor','living room','ulo nnabata'] },
    { id:'bedroom', words:['bedroom','ime ulo','ulo ihi ura'] },
    { id:'kitchen', words:['kitchen','kichin','ulo nri'] },
    { id:'compound', words:['compound','outside','ezi','gate'] },
    { id:'bathroom', words:['bathroom','toilet','ulo mmiri'] }
  ];

  function find(list, text) {
    for (var i=0;i<list.length;i++)
      for (var j=0;j<list[i].words.length;j++)
        if ((' '+text+' ').indexOf(' '+list[i].words[j]+' ') !== -1) return list[i].id;
    return null;
  }
  function has(text, phrases) {
    return phrases.some(function(p){ return (' '+text+' ').indexOf(' '+p+' ')!==-1 || text.indexOf(p)!==-1; });
  }

  function parseCommand(raw) {
    var text = normalize(raw);
    var device = find(DEVICES, text);
    var room = find(ROOMS, text);
    var base = { raw: raw, normalized: text, device: device, room: room, language:'unknown' };
    function out(intent, lang, extra) {
      var r = Object.assign({}, base, { intent:intent, language:lang||'unknown' }, extra||{});
      r.confidence = intent==='unknown' ? 0.2 : 0.9;
      return r;
    }
    if (!text) return out('unknown');

    // Greetings / small talk
    if (has(text,['kedu ka i mere','kedu ka imere','kedu','nno','nnoo','daalu','imeela','ututu oma','ehihie oma','mgbede oma','ura oma']))
      return out(text.indexOf('ura oma')!==-1 ? 'scene' : 'greeting','igbo',
                 text.indexOf('ura oma')!==-1 ? {scene:'good-night'} : {});
    if (has(text,['how far','how body','wetin dey happen','good morning','good evening','hello','hi ulo']))
      return out('greeting', has(text,['how far','wetin']) ? 'pidgin':'english');

    // Scenes (Nigerian context first)
    if (has(text,['nepa don go','nepa agaa','light don go','phcn don go','inverter mode','changeover']))
      return out('scene','pidgin',{scene:'nepa-don-go'});
    if (has(text,['nepa don come','light don come','nepa abia','power don come']))
      return out('scene','pidgin',{scene:'nepa-don-come'});
    if (has(text,['movie night','film night','cinema mode'])) return out('scene','english',{scene:'movie-night'});
    if (has(text,['good night','sleep mode','i wan sleep'])) return out('scene','english',{scene:'good-night'});
    if (has(text,['welcome home','i don reach house','alotam','m lotala'])) return out('scene','pidgin',{scene:'welcome-home'});
    if (has(text,['gen mode','generator mode','start generator','gbanye generator','gbanye gen']))
      return out('scene','mixed',{scene:'generator'});

    // Energy / status questions
    if (has(text,['how much light','prepaid','meter balance','inverter battery','battery level','fuel level','how much fuel','kedu ka oku di']))
      return out('energy_status', has(text,['kedu'])?'igbo':'english');

    // Open / close / lock (Igbo: mepee = open, mechie = close)
    if (has(text,['mepee','open','unlock'])) return out('open', has(text,['mepee'])?'igbo':'english');
    if (has(text,['mechie','close','lock'])) return out('close', has(text,['mechie'])?'igbo':'english');

    // On / off — Igbo: gbanye = switch on, gbanyuo/gbanyụọ = switch off
    if (has(text,['gbanyuo','gbanyu','off am','switch off','turn off','put off','quench']))
      return out('turn_off', has(text,['gbanyu'])?'igbo':'pidgin');
    if (has(text,['gbanye','switch on','turn on','put on','on am','light am']))
      return out('turn_on', has(text,['gbanye'])?'igbo':'pidgin');

    if (device) return out('device_query','unknown');
    return out('unknown');
  }

  var api = { parseCommand: parseCommand, normalize: normalize };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.UloParser = api;
})(typeof window !== 'undefined' ? window : globalThis);

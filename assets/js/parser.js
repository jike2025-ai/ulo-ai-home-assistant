/* Ụlọ AI parser — Igbo, Yoruba, Hausa, Pidgin & Nigerian English (Phase 1.5).
   Diacritics optional. Household-taught phrases (opt-in, local) checked first.
   Seed rules now; trained ASR/intent models later (docs/LANGUAGES.md). */
(function (global) {
  'use strict';
  function normalize(text) {
    return String(text || '').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[’']/g, '').replace(/[^a-z0-9\s-]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  var DEVICES = [
    { id:'light', words:['oku','ina','imole','haske','wuta','fitila','light','lights','lamp','bulb'] },
    { id:'fan', words:['fan','faan','afe','fanka'] },
    { id:'tv', words:['tv','television','igbe onyonyo','talabijin','telifisan'] },
    { id:'ac', words:['ac','aircon','air conditioner','oyi','sanyaya'] },
    { id:'door', words:['uzo','ilekun','kofa','door','gate','onu uzo'] },
    { id:'lock', words:['lock','smart lock','mkpuchi','kulle'] },
    { id:'camera', words:['camera','cctv','kamera','kyamara'] },
    { id:'generator', words:['generator','gen','ijeneta','janareto'] },
    { id:'inverter', words:['inverter','invaata'] },
    { id:'fridge', words:['fridge','refrigerator','igwe oyi','firiji'] },
    { id:'pump', words:['pump','water pump','mmiri pump','famfo'] },
    { id:'socket', words:['socket','plug','outlet','soket'] }
  ];
  var ROOMS = [
    { id:'parlour', words:['parlour','parlor','living room','ulo nnabata','falo'] },
    { id:'bedroom', words:['bedroom','ime ulo','dakin kwana'] },
    { id:'kitchen', words:['kitchen','kichin','ulo nri','dakin girki','idana'] },
    { id:'compound', words:['compound','outside','ezi','haraba','agbala'] },
    { id:'bathroom', words:['bathroom','toilet','ulo mmiri','wanka'] }
  ];
  function find(list, text) {
    var p = ' ' + text + ' ';
    for (var i=0;i<list.length;i++) for (var j=0;j<list[i].words.length;j++)
      if (p.indexOf(' ' + list[i].words[j] + ' ') !== -1) return list[i].id;
    return null;
  }
  function has(text, phrases) {
    var p = ' ' + text + ' ';
    return phrases.some(function(x){ return p.indexOf(' ' + x + ' ') !== -1; });
  }
  /* opts: {learned:[{phrase,intent,device,scene,language}], preferredLanguage} */
  function parseCommand(raw, opts) {
    opts = opts || {};
    var text = normalize(raw), device = find(DEVICES, text), room = find(ROOMS, text);
    var base = { raw:raw, normalized:text, device:device, room:room, language:'unknown' };
    function out(intent, lang, extra) {
      var r = Object.assign({}, base, {intent:intent, language:lang||'unknown'}, extra||{});
      if (r.confidence === undefined) r.confidence = intent==='unknown' ? 0.2 : 0.9;
      return r;
    }
    if (!text) return out('unknown');
    var learned = opts.learned || [];
    for (var i=0;i<learned.length;i++) {
      var lp = normalize(learned[i].phrase);
      if (lp && (text===lp || (' '+text+' ').indexOf(' '+lp+' ')!==-1))
        return out(learned[i].intent, learned[i].language||opts.preferredLanguage||'learned',
          {device:learned[i].device||device, scene:learned[i].scene||null, learned:true, confidence:0.98});
    }
    if (has(text,['ura oma','o daaro','ka sun re','e ku oru','sai da safe','na kwanta','good night','sleep mode','i wan sleep']))
      return out('scene', has(text,['ura oma'])?'igbo':has(text,['o daaro','ka sun re','e ku oru'])?'yoruba':
        has(text,['sai da safe','na kwanta'])?'hausa':has(text,['i wan sleep'])?'pidgin':'english',{scene:'good-night'});
    if (has(text,['kedu ka i mere','kedu ka imere','kedu','nno','nnoo','daalu','imeela','ututu oma','ehihie oma','mgbede oma','ndewo']))
      return out('greeting','igbo');
    if (has(text,['bawo ni','bawo','e kaabo','kaabo','e ku ale','e ku aaro','e ku osan','e se','eseun','se dada ni']))
      return out('greeting','yoruba');
    if (has(text,['sannu','sannu da zuwa','barka da zuwa','barka da dare','barka da rana','barka da safiya','na gode','yaya kake','lafiya kalau']))
      return out('greeting','hausa');
    if (has(text,['how far','how body','wetin dey happen','wetin dey','abeg how you dey']))
      return out('greeting','pidgin');
    if (has(text,['good morning','good afternoon','good evening','hello','hi ulo','welcome']))
      return out('greeting','english');
    if (has(text,['nepa don go','light don go','phcn don go','oku agaa','ina ti lo','wuta ta tafi','inverter mode','changeover']))
      return out('scene', has(text,['oku agaa'])?'igbo':has(text,['ina ti lo'])?'yoruba':has(text,['wuta ta tafi'])?'hausa':'pidgin',{scene:'nepa-don-go'});
    if (has(text,['nepa don come','light don come','nepa abia','ina ti de','wuta ta dawo','power don come']))
      return out('scene', has(text,['nepa abia'])?'igbo':has(text,['ina ti de'])?'yoruba':has(text,['wuta ta dawo'])?'hausa':'pidgin',{scene:'nepa-don-come'});
    if (has(text,['movie night','film night','cinema mode'])) return out('scene','english',{scene:'movie-night'});
    if (has(text,['welcome home','i don reach house','alotam','m lotala','mo ti de ile','na dawo gida']))
      return out('scene', has(text,['alotam','m lotala'])?'igbo':has(text,['mo ti de ile'])?'yoruba':has(text,['na dawo gida'])?'hausa':'pidgin',{scene:'welcome-home'});
    if (has(text,['gen mode','generator mode','start generator','gbanye generator','gbanye gen','tan janareto','kunna janareto']))
      return out('scene','mixed',{scene:'generator'});
    // Security: arm/disarm alarm, camera check (auth is enforced by the app/bridge, never voice alone)
    if (has(text,['disarm alarm','disarm','off alarm','turn off alarm','gbanyuo alarm','pa alarm','kashe alarm','alarm off']))
      return out('disarm_alarm', has(text,['gbanyuo'])?'igbo':has(text,['pa alarm'])?'yoruba':has(text,['kashe'])?'hausa':'english',{device:'alarm'});
    if (has(text,['arm alarm','arm the alarm','on alarm','turn on alarm','gbanye alarm','tan alarm','kunna alarm','alarm on','secure the house','lock down']))
      return out('arm_alarm', has(text,['gbanye'])?'igbo':has(text,['tan alarm'])?'yoruba':has(text,['kunna'])?'hausa':'english',{device:'alarm'});
    if (has(text,['show camera','check camera','camera dey show','wetin camera see','who dey gate','who is at the gate','any intruder','intruder alert']))
      return out('camera_status', has(text,['wetin','dey'])?'pidgin':'english',{device:'camera'});
    if (has(text,['how much light','prepaid','meter balance','inverter battery','battery level','fuel level','how much fuel','kedu ka oku di','elo ni ina ku','nawa ne wuta','how much prepaid remain']))
      return out('energy_status', has(text,['kedu'])?'igbo':has(text,['elo'])?'yoruba':has(text,['nawa'])?'hausa':has(text,['remain'])?'pidgin':'english');
    // Open/close: Igbo mepee/mechie • Yoruba ṣí/tì ìlẹ̀kùn • Hausa bude/rufe kofa
    if (has(text,['mepee','si ilekun','bude kofa','bude','open','unlock','open am']))
      return out('open', has(text,['mepee'])?'igbo':has(text,['si ilekun'])?'yoruba':has(text,['bude'])?'hausa':has(text,['open am'])?'pidgin':'english');
    if (has(text,['mechie','ti ilekun','rufe kofa','rufe','close','lock','lock am','kulle kofa']))
      return out('close', has(text,['mechie'])?'igbo':has(text,['ti ilekun'])?'yoruba':has(text,['rufe','kulle'])?'hausa':has(text,['lock am'])?'pidgin':'english');
    // Off first. Igbo gbanyụọ • Yoruba pa ina • Hausa kashe • Pidgin off am
    if (has(text,['gbanyuo','gbanyu','pa ina','pa imole','pa fitila','kashe','off am','switch off','turn off','put off','quench','abeg off']))
      return out('turn_off', has(text,['gbanyu','gbanyuo'])?'igbo':has(text,['pa ina','pa imole','pa fitila'])?'yoruba':has(text,['kashe'])?'hausa':has(text,['switch off','turn off'])?'english':'pidgin');
    // On. Igbo gbanye • Yoruba tan ina • Hausa kunna • Pidgin put on
    if (has(text,['gbanye','tan ina','tan imole','tan fitila','kunna','switch on','turn on','put on','on am','light am','abeg on','make you on']))
      return out('turn_on', has(text,['gbanye'])?'igbo':has(text,['tan ina','tan imole','tan fitila'])?'yoruba':has(text,['kunna'])?'hausa':has(text,['switch on','turn on'])?'english':'pidgin');
    if (device) return out('device_query', opts.preferredLanguage||'unknown');
    return out('unknown', opts.preferredLanguage||'unknown');
  }
  var api = { parseCommand:parseCommand, normalize:normalize,
              LANGUAGES:['igbo','yoruba','hausa','pidgin','english'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.UloParser = api;
})(typeof window !== 'undefined' ? window : globalThis);

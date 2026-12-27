/* Ụlọ AI parser — Igbo, Yoruba, Hausa, Pidgin & Nigerian English.
   Auto-detects the language of EACH utterance and replies in that language,
   overriding the selected/default language for that reply only.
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
  /* Per-utterance language detection. The selected language is only a
     default/fallback: clear markers in what the person actually said win,
     every time, so switching language mid-conversation switches the reply.
     Ambiguous words shared across languages (light, fan, TV, gate) score
     nothing and fall back to the selected language. */
  var LANGUAGE_MARKERS = {
    igbo: [
      ['kedu ka i mere',5],['kedu ka imere',5],['ututu oma',5],['ehihie oma',5],
      ['mgbede oma',5],['ura oma',5],['gbanye oku',5],['gbanyuo oku',5],
      ['mepee uzo',5],['mechie uzo',5],['oku agaa',5],['nepa abia',5],
      ['kedu',4],['nnoo',4],['nno',4],['daalu',4],['imeela',4],['ndewo',4],
      ['biko',4],['gbanye',4],['gbanyuo',4],['gbanyu',4],['mepee',4],['mechie',4],
      ['alotam',4],['agaa',3],['abia',3],['oku',3],['uzo',3],['ulo nnabata',4],
      ['ime ulo',4],['ulo nri',4],['igbe onyonyo',4],['igwe oyi',3],['mmiri',2],
      ['choro',3],['mere',2],['oma',2]
    ],
    yoruba: [
      ['bawo ni',5],['e kaabo',5],['e ku ale',5],['e ku aaro',5],['e ku osan',5],
      ['e ku ile',5],['o daaro',5],['ka sun re',5],['tan imole',5],['pa imole',5],
      ['tan ina',5],['pa ina',5],['si ilekun',5],['ti ilekun',5],['ina ti lo',5],
      ['ina ti de',5],['mo ti de ile',5],['se dada ni',4],['bawo',4],['kaabo',4],
      ['eseun',4],['e se',4],['jowo',4],['ilekun',3],['imole',3],['ina',2],
      ['dada',2],['aaro',3],['osan',3],['ale',2],['falo',3],['idana',3]
    ],
    hausa: [
      ['sannu da zuwa',5],['barka da zuwa',5],['barka da dare',5],['barka da rana',5],
      ['barka da safiya',5],['sai da safe',5],['kunna haske',5],['kunna wuta',5],
      ['kashe haske',5],['bude kofa',5],['rufe kofa',5],['kulle kofa',5],
      ['wuta ta tafi',5],['wuta ta dawo',5],['na dawo gida',5],['yaya kake',5],
      ['lafiya kalau',5],['don allah',4],['sannu',4],['barka',4],['na gode',4],
      ['kunna',4],['kashe',4],['bude',4],['rufe',4],['kulle',4],['haske',3],
      ['wuta',3],['kofa',3],['gida',3],['dakin kwana',4],['dakin girki',4],
      ['fitila',3],['janareto',3],['talabijin',3],['kyamara',3]
    ],
    pidgin: [
      ['how far',5],['how body',5],['wetin dey happen',5],['wetin dey',5],
      ['nepa don go',5],['light don go',5],['nepa don come',5],['light don come',5],
      ['power don come',5],['i don reach house',5],['who dey gate',5],
      ['camera dey show',5],['wetin camera see',5],['how much prepaid remain',5],
      ['abeg',4],['wetin',4],['dey',3],['wahala',4],['sabi',4],['oya',3],
      ['no vex',4],['i wan sleep',5],['make you on',4],['put on',3],['off am',4],
      ['on am',4],['open am',4],['lock am',4],['light am',4],['don go',3],
      ['don come',3],['remain',2],['jare',3],['comot',3],['be dis',3],['na your',2]
    ],
    english: [
      ['good morning',5],['good afternoon',5],['good evening',5],['good night',5],
      ['turn on',4],['turn off',4],['switch on',4],['switch off',4],
      ['how are you',5],['thank you',4],['welcome home',4],['movie night',4],
      ['check camera',4],['arm alarm',4],['disarm alarm',4],['who is at the gate',5],
      ['hello',4],['please',3],['open the',3],['close the',3],['the',1],['is',1]
    ]
  };
  var LANGUAGE_ORDER = ['igbo','yoruba','hausa','pidgin','english'];
  function detectLanguage(raw, preferredLanguage) {
    var text = normalize(raw);
    var scores = { igbo:0, yoruba:0, hausa:0, pidgin:0, english:0 };
    LANGUAGE_ORDER.forEach(function (lang) {
      LANGUAGE_MARKERS[lang].forEach(function (marker) {
        if (has(text, [marker[0]])) scores[lang] += marker[1];
      });
    });
    var best = null, bestScore = 0;
    LANGUAGE_ORDER.forEach(function (lang) {
      if (scores[lang] > bestScore) { best = lang; bestScore = scores[lang]; }
    });
    // A tie that includes the selected language keeps the selection; a clear
    // winner always overrides it. No clear marker -> selected default.
    if (preferredLanguage && scores[preferredLanguage] === bestScore && bestScore > 0)
      best = preferredLanguage;
    if (!best || bestScore < 2) {
      return { language: preferredLanguage || 'unknown', detectedLanguage: null,
               languageSource: preferredLanguage ? 'preferred' : 'unknown',
               languageConfidence: 0, scores: scores };
    }
    var runnerUp = 0;
    LANGUAGE_ORDER.forEach(function (lang) {
      if (lang !== best && scores[lang] > runnerUp) runnerUp = scores[lang];
    });
    return { language: best, detectedLanguage: best, languageSource: 'detected',
             languageConfidence: Math.min(0.99, 0.55 + (bestScore - runnerUp) * 0.08 + bestScore * 0.02),
             scores: scores };
  }
  /* opts: {learned:[{phrase,intent,device,scene,language}], preferredLanguage} */
  function parseCommand(raw, opts) {
    opts = opts || {};
    var text = normalize(raw), device = find(DEVICES, text), room = find(ROOMS, text);
    if (device === 'light' && room === 'bedroom') device = 'bedlight';
    if (/\bunlock\b|\block\b/.test(text) && /\bdoor\b/.test(text)) device = 'lock';
    var detection = detectLanguage(raw, opts.preferredLanguage);
    var base = { raw:raw, normalized:text, device:device, room:room,
                 language:detection.language, detectedLanguage:detection.detectedLanguage,
                 preferredLanguage:opts.preferredLanguage || null,
                 languageSource:detection.languageSource,
                 languageConfidence:detection.languageConfidence,
                 languageScores:detection.scores };
    function out(intent, lang, extra) {
      // Detected language of this utterance overrides the selected default
      // and the intent rule's nominal language. Only a household-taught
      // phrase (extra.learned) keeps its taught language.
      var replyLanguage = (extra && extra.learned && lang) ? lang : detection.language;
      var r = Object.assign({}, base, {intent:intent, language:replyLanguage}, extra||{});
      if (extra && extra.learned) {
        r.detectedLanguage = replyLanguage; r.languageSource = 'learned';
        r.languageConfidence = 0.98;
      }
      if (r.confidence === undefined) r.confidence = intent==='unknown' ? 0.2 : 0.9;
      return r;
    }
    if (!text) return out('unknown');
    var learned = opts.learned || [];
    for (var i=0;i<learned.length;i++) {
      var lp = normalize(learned[i].phrase);
      if (lp && (text===lp || (' '+text+' ').indexOf(' '+lp+' ')!==-1))
        return out(learned[i].intent, learned[i].language||detection.language,
          {device:learned[i].device||device, scene:learned[i].scene||null, learned:true, confidence:0.98});
    }
    // "Don't open the gate" must never open it.
    if (/\b(dont|do not|never|make you no|abeg no|no)\s+(open|unlock|close|lock|turn|switch|put|on|off|arm|disarm)\b/.test(text))
      return out('negated', detection.language);
    if (/\b(turn|switch|put) on (the )?(generator|gen)\b/.test(text)) return out('scene','english',{scene:'generator'});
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
    // Smart TV + routines (simulated now; Bridge IR/CEC/network later)
    var tvApp = has(text,['netflix'])?'Netflix':has(text,['prime video','amazon prime','prime'])?'Prime Video':
      has(text,['youtube'])?'YouTube':has(text,['showmax'])?'Showmax':has(text,['dstv'])?'DStv':
      has(text,['gotv'])?'GOtv':has(text,['disney'])?'Disney+':has(text,['spotify'])?'Spotify':null;
    if (has(text,['volume up','increase volume','louder','raise volume','make tv loud']))
      return out('tv_command',detection.language,{device:'tv',tvCommand:'volume_up'});
    if (has(text,['volume down','decrease volume','lower volume','reduce volume','make tv low']))
      return out('tv_command',detection.language,{device:'tv',tvCommand:'volume_down'});
    if (has(text,['mute tv','mute the tv','mute'])) return out('tv_command',detection.language,{device:'tv',tvCommand:'mute'});
    if (has(text,['unmute tv','unmute'])) return out('tv_command',detection.language,{device:'tv',tvCommand:'unmute'});
    if (has(text,['channel up','next channel'])) return out('tv_command',detection.language,{device:'tv',tvCommand:'channel_up'});
    if (has(text,['channel down','previous channel','last channel'])) return out('tv_command',detection.language,{device:'tv',tvCommand:'channel_down'});
    var channelMatch=text.match(/channel (\d{1,3})/);
    if (channelMatch) return out('tv_command',detection.language,{device:'tv',tvCommand:'channel_set',channel:+channelMatch[1]});
    var inputMatch=text.match(/hdmi ?([1-4])/);
    if (inputMatch && has(text,['input','source','hdmi'])) return out('tv_command',detection.language,{device:'tv',tvCommand:'input',input:'HDMI '+inputMatch[1]});
    if (tvApp && has(text,['open','play','watch','launch','put','start','show'])) return out('tv_command',detection.language,{device:'tv',tvCommand:'open_app',app:tvApp});
    if (has(text,['pause tv','pause','pause am'])) return out('tv_command',detection.language,{device:'tv',tvCommand:'pause'});
    if (has(text,['resume','play tv','continue playing'])) return out('tv_command',detection.language,{device:'tv',tvCommand:'play'});
    if (has(text,['save favourite','save favorite','add to favourites','add to favorites'])) return out('tv_command',detection.language,{device:'tv',tvCommand:'favourite',app:tvApp});
    if (has(text,['open favourite','open favorite','my favourite','my favorite'])) return out('tv_command',detection.language,{device:'tv',tvCommand:'open_favourite'});
    if (has(text,['prayer time','study time','prayer mode','study mode'])) return out('routine',detection.language,{routineId:'prayer-study'});
    if (has(text,['morning briefing','morning routine'])) return out('routine',detection.language,{routineId:'morning-briefing'});
    if (has(text,['departure mode','school departure','work departure','i dey go out','i am leaving'])) return out('routine',detection.language,{routineId:'school-work-departure'});
    if (has(text,['security away','away mode'])) return out('routine',detection.language,{routineId:'security-away'});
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
    // Word order people really use: "off the light", "turn the fan on".
    if (device && !/\b(is|status|dey)\b/.test(text)) {
      var onOff = text.match(/^(?:abeg |please )?(on|off)\b/) || text.match(/\b(?:turn|switch|put)\b.*\b(on|off)\b/);
      if (onOff) return out(onOff[1] === 'on' ? 'turn_on' : 'turn_off', detection.language);
    }
    if (device) return out('device_query', detection.language);
    return out('unknown', detection.language);
  }
  var api = { parseCommand:parseCommand, detectLanguage:detectLanguage, normalize:normalize,
              LANGUAGES:['igbo','yoruba','hausa','pidgin','english'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.UloParser = api;
})(typeof window !== 'undefined' ? window : globalThis);

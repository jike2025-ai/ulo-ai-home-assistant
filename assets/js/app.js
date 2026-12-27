'use strict';
const $=s=>document.querySelector(s);
const store={
  get(k,d){try{const v=localStorage.getItem('ulo.'+k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem('ulo.'+k,JSON.stringify(v))}catch(e){}},
  del(k){try{localStorage.removeItem('ulo.'+k)}catch(e){}}
};
/* Per-person profile: each household member picks their own language.
   Learning is OPT-IN and local-first — nothing leaves this device. */
let profile=store.get('profile',{name:'',language:'igbo',learning:false});
let learned=store.get('learned',[]);
let activity=store.get('activity',[]);
let routineState=store.get('routines',{accepted:[],dismissed:[]});

const LANGS={
 igbo:{label:'Igbo',speech:'ig-NG',eyebrow:'Nnọọ n’ụlọ gị — welcome home',
  hero:'Speak Igbo.<br><span>Ụlọ gị ga-aghọta.</span>',
  greet:n=>`Nnọọ${n?', '+n:''}! Abụ m Ụlọ AI 🏠 Kedu ka ị mere? Try “gbanye ọkụ”.`,
  reply:'Nnọọ! Kedu ka ị mere? Ọ dị m mma. Gwa m ihe ị chọrọ — try “gbanye ọkụ”.',
  on:d=>`Ọ dị mma ✅ ${d} agbanyela.`,off:d=>`Emeela ✅ ${d} agbanyụọla.`,
  unknown:'Ndo, amaghị m nke ahụ 🙏 Try “gbanye ọkụ”, “mepee ụzọ”, or teach me below — na so I go learn.',
  placeholder:'Try: gbanye ọkụ • mepee ụzọ • kedu ka ị mere • ụra ọma',
  examples:['gbanye ọkụ','gbanyụọ fan','mepee ụzọ','kedu ka ị mere','ụra ọma','NEPA don go']},
 yoruba:{label:'Yorùbá',speech:'yo-NG',eyebrow:'Ẹ káàbọ̀ sí ilé yín — welcome home',
  hero:'Sọ Yorùbá.<br><span>Ilé yín yóò gbọ́.</span>',
  greet:n=>`Ẹ káàbọ̀${n?', '+n:''}! Èmi ni Ụlọ AI 🏠 Báwo ni? Try “tan ìmọ́lẹ̀”.`,
  reply:'Báwo ni! Mo wà dáadáa. Sọ fún mi ohun tí o fẹ́ — try “tan ìmọ́lẹ̀”.',
  on:d=>`Ó dára ✅ ${d} ti tàn.`,off:d=>`Ó dára ✅ ${d} ti pa.`,
  unknown:'Má bínú, mi ò tíì mọ̀ ẹ 🙏 Try “tan ìmọ́lẹ̀”, “ṣí ìlẹ̀kùn”, or teach me below.',
  placeholder:'Try: tan ìmọ́lẹ̀ • pa ìmọ́lẹ̀ • ṣí ìlẹ̀kùn • báwo ni • ẹ kú alẹ́',
  examples:['tan ìmọ́lẹ̀','pa ìmọ́lẹ̀','ṣí ìlẹ̀kùn','báwo ni','ẹ kú alẹ́','o dáàrọ̀']},
 hausa:{label:'Hausa',speech:'ha-NG',eyebrow:'Barka da zuwa gida — welcome home',
  hero:'Yi magana da Hausa.<br><span>Gidanka zai fahimta.</span>',
  greet:n=>`Sannu${n?', '+n:''}! Ni ce Ụlọ AI 🏠 Yaya kake? Try “kunna haske”.`,
  reply:'Sannu! Lafiya kalau. Faɗa min abin da kake so — try “kunna haske”.',
  on:d=>`Madalla ✅ An kunna ${d}.`,off:d=>`Madalla ✅ An kashe ${d}.`,
  unknown:'Yi haƙuri, ban sani ba tukuna 🙏 Try “kunna haske”, “bude kofa”, or teach me below.',
  placeholder:'Try: kunna haske • kashe fan • bude kofa • sannu • barka da dare',
  examples:['kunna haske','kashe fan','bude kofa','sannu','barka da dare','sai da safe']},
 pidgin:{label:'Pidgin',speech:'en-NG',eyebrow:'Welcome home — na your house be dis',
  hero:'Talk Pidgin.<br><span>Your house go understand.</span>',
  greet:n=>`How far${n?', '+n:''}! Na Ụlọ AI be dis 🏠 Wetin you wan control? Try “put on light”.`,
  reply:'How far! I dey fine. Tell me wetin you wan control — try “put on light”.',
  on:d=>`Correct ✅ ${d} don on.`,off:d=>`Correct ✅ ${d} don off.`,
  unknown:'No vex, I never sabi that one 🙏 Abeg try “put on light” or “open gate”, abi teach me for down.',
  placeholder:'Try: put on light • off am • open gate • how far • NEPA don go',
  examples:['put on light','off am','open gate','how far','NEPA don go','how much prepaid remain?']},
 english:{label:'English (Naija)',speech:'en-NG',eyebrow:'Welcome home',
  hero:'Speak your language.<br><span>Your home understands.</span>',
  greet:n=>`Welcome${n?', '+n:''}! I’m Ụlọ AI 🏠 Try “turn on the light”.`,
  reply:'Hello! I’m doing well. Tell me what to control — try “turn on the light”.',
  on:d=>`Done ✅ ${d} is on.`,off:d=>`Done ✅ ${d} is off.`,
  unknown:'Sorry, I don’t know that yet 🙏 Try “turn on the light”, “open the gate”, or teach me below.',
  placeholder:'Try: turn on the light • open the gate • good evening',
  examples:['turn on the light','turn off the fan','open the gate','good evening','good night','movie night']}
};
const L=(lang)=>LANGS[lang]||LANGS[profile.language]||LANGS.igbo;
/* Replies follow the language detected in each utterance, overriding the
   selected default for that reply only (see parser.js detectLanguage). */
const REPLY={
 igbo:{nepaGo:'Ọkụ agaa 😅 Echegbula — inverter arụọla ọrụ. Agbanyụọla m AC na TV ka batrị dịgide.',nepaCome:'NEPA abịa! ⚡ Ọkụ alọghachila, inverter na-achaji.',gen:f=>'Ụdị generator ⛽ Ibu ndị dị mkpa naanị. Mmanụ bụ '+f+'%.',movie:'Ihe nkiri abalị 🎬 Nwee obi ụtọ!',energy:(a,b,c,d)=>`Prepaid ₦${a} • Inverter ${b}% • Mmanụ generator ${c}% • Isi iyi: ${d}.`,tried:n=>'Iwu ị nwara na ngwaọrụ a: '+n+' (a na-agụ ya naanị ebe a, anaghị eziga ya ebe ọ bụla)',mic:'🎤 Voice adịghị na browser a. Dee iwu gị.',noHear:'🎤 Anụghị m nke ọma. Nwaa ọzọ, ma ọ bụ dee ya.'},
 yoruba:{nepaGo:'Iná ti lọ 😅 Má ṣe àníyàn — inverter ti bẹ̀rẹ̀. Mo ti pa AC àti TV kí bátírì lè pẹ́.',nepaCome:'Iná ti dé! ⚡ A ti padà sí iná ìjọba, inverter ń gba agbára.',gen:f=>'Ìpò generator ⛽ Àwọn ẹrù pàtàkì nìkan. Epo jẹ́ '+f+'%.',movie:'Àkókò fíìmù 🎬 Gbádùn!',energy:(a,b,c,d)=>`Prepaid ₦${a} • Inverter ${b}% • Epo generator ${c}% • Orísun: ${d}.`,tried:n=>'Àwọn àṣẹ tí o ti dán wò lórí ẹ̀rọ yìí: '+n+' (níbí nìkan ni a ń kà á, a kì í rán an sí ibikíbi)',mic:'🎤 Ohùn kò sí nínú browser yìí. Kọ àṣẹ rẹ sílẹ̀.',noHear:'🎤 Mi ò gbọ́ dáadáa. Gbìyànjú mọ́, tàbí kọ ọ́ sílẹ̀.'},
 hausa:{nepaGo:'Wuta ta tafi 😅 Kada ka damu — inverter ya fara aiki. Na kashe AC da TV domin batir ya daɗe.',nepaCome:'Wuta ta dawo! ⚡ Mun koma wutar NEPA, inverter yana caji.',gen:f=>'Yanayin janareto ⛽ Muhimman kaya kawai. Mai '+f+'% ne.',movie:'Lokacin fim 🎬 Ka ji daɗi!',energy:(a,b,c,d)=>`Prepaid ₦${a} • Inverter ${b}% • Man janareto ${c}% • Tushe: ${d}.`,tried:n=>'Umarni da ka gwada a wannan na’ura: '+n+' (ana ƙirgawa a nan kawai, ba a aika ko’ina)',mic:'🎤 Murya babu a wannan browser. Rubuta umarninka.',noHear:'🎤 Ban ji da kyau ba. Sake gwadawa, ko rubuta shi.'},
 pidgin:{nepaGo:'NEPA don go 😅 No wahala — inverter mode on. I don off AC and TV make battery last.',nepaCome:'NEPA don come! ⚡ Back to mains, inverter dey charge.',gen:f=>'Generator mode ⛽ Essential loads only. Fuel na '+f+'%.',movie:'Movie night don set 🎬 Enjoy yourself o!',energy:(a,b,c,d)=>`Prepaid na ₦${a} • Inverter na ${b}% • Generator fuel na ${c}% • Na ${d} dey supply light now.`,tried:n=>'Commands wey you don try for this phone: '+n+' (na only for here we count am, e no dey go anywhere)',mic:'🎤 Voice no dey work for this browser. Abeg type wetin you wan make I do.',noHear:'🎤 I no hear you well. Abeg try again, abi type am.'},
 english:{nepaGo:'NEPA is out 😅 No worries — inverter mode on. I switched off the AC and TV so the battery lasts.',nepaCome:'NEPA is back! ⚡ Back to mains, inverter is charging.',gen:f=>'Generator mode ⛽ Essential loads only. Fuel is '+f+'%.',movie:'Movie night 🎬 Enjoy!',energy:(a,b,c,d)=>`Prepaid ₦${a} • Inverter ${b}% • Generator fuel ${c}% • Source: ${d}.`,tried:n=>'Commands you have tried on this device: '+n+' (counted only here, never sent anywhere)',mic:'🎤 Voice input is not available in this browser. Type your command.',noHear:'🎤 I did not hear that clearly. Try again, or type it.'}};
const R=(lang)=>REPLY[lang]||REPLY[profile.language]||REPLY.english;

const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state={power:'nepa',inverter:86,prepaid:1240,fuel:62,
 devices:[
  {id:'light',icon:'💡',name:'Parlour light',local:'Ọkụ / Ìmọ́lẹ̀ / Haske',room:'Parlour',proto:'Wi-Fi / Tuya',on:true},
  {id:'fan',icon:'🌀',name:'Ceiling fan',local:'Fan / Afẹ́fẹ́ / Fanka',room:'Parlour',proto:'RF 433MHz clone',on:true},
  {id:'tv',icon:'📺',name:'TV',local:'Igbe onyonyo / Tẹlifíṣàn / Talabijin',room:'Parlour',proto:'IR clone',on:false},
  {id:'ac',icon:'❄️',name:'AC',local:'Igwe oyi / Ẹ̀rọ ìtútù / Sanyaya',room:'Bedroom',proto:'IR clone',on:false},
  {id:'door',icon:'🚪',name:'Gate / door',local:'Ụzọ / Ìlẹ̀kùn / Kofa',room:'Compound',proto:'RF + smart lock',on:false},
  {id:'camera',icon:'📷',name:'CCTV camera',local:'Kamera nche / Kámẹ́rà / Kyamara',room:'Compound',proto:'Wi-Fi / ONVIF',on:true},
  {id:'fridge',icon:'🧊',name:'Fridge',local:'Igwe oyi nri / Fírìjì / Firiji',room:'Kitchen',proto:'Smart plug',on:true},
  {id:'pump',icon:'💧',name:'Water pump',local:'Pump mmiri / Famfo',room:'Compound',proto:'Zigbee relay',on:false},
  {id:'socket',icon:'🔌',name:'Smart socket',local:'Soket',room:'Bedroom',proto:'Matter / Thread',on:true},
 ]};
const scenes=[
 ['welcome-home','🏡','Welcome home','Nnọọ / Ẹ káàbọ̀ / Barka da zuwa'],
 ['nepa-don-go','🔦','NEPA don go','Inverter mode: shed AC/TV, keep light/fridge'],
 ['nepa-don-come','⚡','NEPA don come','Back to mains, charge inverter'],
 ['movie-night','🎬','Movie night','TV on, lights dim (simulated)'],
 ['good-night','🌙','Good night','Ụra ọma / O dáàrọ̀ / Sai da safe'],
 ['generator','⛽','Generator mode','Essential loads only, fuel watch']];
const integrations=['Amazon Alexa','Google Home','Apple Home','Tuya / Smart Life','Sonoff / eWeLink','Broadlink','Home Assistant','MQTT','Zigbee2MQTT','Matter / Thread','IFTTT','Telegram / WhatsApp alerts'];
const protocols=['RF 315/433MHz','Infrared (IR)','Zigbee 3.0','Matter','Thread','Wi-Fi','Bluetooth LE','Z-Wave (roadmap)','LoRa sensors (roadmap)'];

function saveProfile(){store.set('profile',profile)}
function record(type,detail,lang){
  const entry={t:new Date().toISOString(),hour:new Date().getHours(),type,detail,language:lang||profile.language,who:profile.name||'household'};
  if(profile.learning){activity=[entry,...activity].slice(0,300);store.set('activity',activity);}
  renderLog();checkRoutines();
}
function say(text,me){const d=document.createElement('div');d.className='msg '+(me?'me':'ai');d.textContent=text;
 $('#chat').append(d);$('#chat').scrollTop=1e9;}
function renderLog(){
  const items=profile.learning?activity.slice(0,20):[];
  $('#log').innerHTML=items.length?items.map(a=>
   `<li>${new Date(a.t).toLocaleString()} — ${esc(a.who)} (${esc(a.language)}): ${esc(a.detail)}</li>`).join('')
   :'<li>Learning is off or nothing recorded yet. Turn learning on below to let Ụlọ remember your patterns — on this device only.</li>';
}
function renderDevices(){$('#deviceGrid').innerHTML=state.devices.map(d=>
 `<div class="device"><div class="icon">${d.icon}</div><strong>${d.name}</strong><small>${d.local} • ${d.room}<br>${d.proto}</small>
  <button class="switch ${d.on?'on':'off'}" data-device="${d.id}">${d.on?'● ON':'○ OFF'}</button></div>`).join('');
 document.querySelectorAll('[data-device]').forEach(b=>b.onclick=()=>{
   const d=state.devices.find(x=>x.id===b.dataset.device);d.on=!d.on;renderDevices();
   record(d.on?'turn_on':'turn_off',`${d.name} ${d.on?'ON':'OFF'} (tap, simulated)`);});}
function renderEnergy(){$('#energyPanel').innerHTML=`
 <p>Source: <strong>${{nepa:'⚡ NEPA / PHCN mains',inverter:'🔋 Inverter',generator:'⛽ Generator'}[state.power]}</strong></p>
 <p>Inverter battery ${state.inverter}%</p><div class="meter"><i style="width:${state.inverter}%"></i></div>
 <p>Prepaid meter balance: <strong>₦${state.prepaid.toLocaleString()}</strong> • Generator fuel: <strong>${state.fuel}%</strong></p>
 <p class="note">Naija-aware: when NEPA goes, Ụlọ sheds heavy loads (AC, pump) to protect your inverter.</p>`;
 $('#powerPill').textContent=`${{nepa:'⚡ NEPA dey',inverter:'🔋 Inverter mode',generator:'⛽ Generator dey run'}[state.power]} • Inverter ${state.inverter}%`;}
function setPower(p,lang){state.power=p;const r=R(lang);
 if(p==='inverter'){state.devices.forEach(d=>{if(['ac','tv','pump'].includes(d.id))d.on=false});
   say(r.nepaGo)}
 if(p==='nepa')say(r.nepaCome);
 if(p==='generator')say(r.gen(state.fuel));
 renderDevices();renderEnergy();record('scene','Power source: '+p)}
function applyScene(id,lang){const s=scenes.find(x=>x[0]===id);if(!s)return;
 if(id==='nepa-don-go')return setPower('inverter',lang);
 if(id==='nepa-don-come')return setPower('nepa',lang);
 if(id==='generator')return setPower('generator',lang);
 const on={'welcome-home':['light','fan','camera'],'movie-night':['tv','fan'],'good-night':['camera','fridge']}[id]||[];
 state.devices.forEach(d=>d.on=on.includes(d.id));
 say(id==='good-night'?{igbo:'Ụra ọma 🌙',yoruba:'O dáàrọ̀ 🌙',hausa:'Sai da safe 🌙',pidgin:'Good night o 🌙 Sleep well, gate don lock, CCTV dey watch.',english:'Good night 🌙 Gate locked, CCTV is watching.'}[lang||profile.language]
   :id==='welcome-home'?L(lang).greet(profile.name):R(lang).movie);
 renderDevices();record('scene','Scene: '+s[2])}
function handle(raw){say(raw,true);
 const p=window.UloParser.parseCommand(raw,{learned,preferredLanguage:profile.language});
 // Detected language wins for this reply; profile.language (saved default)
 // is NOT changed, so the next utterance is detected afresh.
 const lang=LANGS[p.language]?p.language:profile.language;
 try{const n=(+localStorage.getItem('ulo-try-count')||0)+1;localStorage.setItem('ulo-try-count',n);const tc=document.querySelector('#tryCount');if(tc)tc.textContent=R(lang).tried(n);}catch(e){}
 record(p.intent,`"${raw}" → ${p.intent}${p.device?' / '+p.device:''}${p.scene?' / '+p.scene:''} (${p.language}${p.learned?', taught phrase':''})`,lang);
 if(p.intent==='greeting')return say(L(lang).reply);
 if(p.intent==='scene')return applyScene(p.scene,lang);
 if(p.intent==='energy_status')return say(R(lang).energy(state.prepaid.toLocaleString(),state.inverter,state.fuel,state.power.toUpperCase()));
 if(['turn_on','turn_off','open','close'].includes(p.intent)){
   const d=state.devices.find(x=>x.id===p.device)||(['open','close'].includes(p.intent)&&!p.device?state.devices.find(x=>x.id==='door'):null);
   if(!d)return say(L(lang).unknown);
   if(p.intent==='open'&&d.id==='door'&&!window.confirm('Open the gate? (simulated)'))return;
   d.on=(p.intent==='turn_on'||p.intent==='open');renderDevices();
   return say(d.on?L(lang).on(d.name):L(lang).off(d.name));}
 say(L(lang).unknown);}

/* --- Routine learner: simple, transparent, dismissible --- */
function checkRoutines(){
  const box=$('#routineBox');if(!profile.learning){box.innerHTML='';return;}
  const counts={};
  activity.forEach(a=>{if(['turn_on','turn_off','scene'].includes(a.type)){
    const key=a.hour+'|'+a.detail.replace(/ \(tap.*$/,'').replace(/^".*?→ /,'');
    counts[key]=(counts[key]||0)+1;}});
  const found=Object.entries(counts).find(([k,c])=>c>=2&&
    !routineState.dismissed.includes(k)&&!routineState.accepted.includes(k));
  if(!found){box.innerHTML=routineState.accepted.length?
    '<p class="note">✅ Your accepted routines: '+routineState.accepted.map(k=>k.split('|')[1]+' around '+k.split('|')[0]+':00').join('; ')+'</p>':'';return;}
  const [key,count]=found,[hour,what]=key.split('|');
  box.innerHTML=`<div class="routine"><strong>🧠 Ụlọ noticed a pattern</strong>
    <p>You usually do “${what}” around ${hour}:00 (${count} times). Make it a routine?</p>
    <button id="routineYes">Yes, create routine</button> <button id="routineNo">No, dismiss</button></div>`;
  $('#routineYes').onclick=()=>{routineState.accepted.push(key);store.set('routines',routineState);
    say('Routine saved ✅ I go remind/prepare “'+what+'” around '+hour+':00. You fit delete am anytime.');checkRoutines();};
  $('#routineNo').onclick=()=>{routineState.dismissed.push(key);store.set('routines',routineState);checkRoutines();};
}

/* --- Language / profile / learning UI --- */
function applyLanguage(){
  document.documentElement.lang={igbo:'ig',yoruba:'yo',hausa:'ha',pidgin:'pcm',english:'en'}[profile.language];
  $('#eyebrow').textContent=L().eyebrow;$('#heroTitle').innerHTML=L().hero;
  $('#cmdInput').placeholder=L().placeholder;
  $('#exampleChips').innerHTML=L().examples.map(e=>`<button>${e}</button>`).join('');
  document.querySelectorAll('#exampleChips button').forEach(b=>b.onclick=()=>handle(b.textContent));
  document.querySelectorAll('[data-lang]').forEach(b=>b.classList.toggle('active',b.dataset.lang===profile.language));
  $('#profileName').value=profile.name||'';$('#learningToggle').checked=!!profile.learning;
  renderLearned();renderLog();checkRoutines();
}
function renderLearned(){
  $('#learnedList').innerHTML=learned.length?learned.map((x,i)=>
   `<li>“${esc(x.phrase)}” → ${x.intent}${x.device?' / '+x.device:''}${x.scene?' / '+x.scene:''} (${x.language})
     <button data-forget="${i}">Forget</button></li>`).join('')
   :'<li>No taught phrases yet. Teach Ụlọ how your house talks below.</li>';
  document.querySelectorAll('[data-forget]').forEach(b=>b.onclick=()=>{
    learned.splice(+b.dataset.forget,1);store.set('learned',learned);renderLearned();});
}
document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{
  profile.language=b.dataset.lang;saveProfile();applyLanguage();say(L().greet(profile.name));});
$('#profileName').onchange=e=>{profile.name=e.target.value.trim();saveProfile();};
$('#learningToggle').onchange=e=>{profile.learning=e.target.checked;saveProfile();applyLanguage();
  say(profile.learning?'Learning ON 🧠 I go remember your phrases and patterns — for this device only. You fit off am or clear everything anytime.'
    :'Learning OFF. I no go store new activity. Wetin don already save still dey until you clear am.');};
$('#clearDataBtn').onclick=()=>{learned=[];activity=[];routineState={accepted:[],dismissed:[]};
  ['learned','activity','routines'].forEach(k=>store.del(k));applyLanguage();
  say('All learned phrases, activity and routines don clear 🧹 Fresh start.');};
$('#teachForm').onsubmit=e=>{e.preventDefault();
  const phrase=$('#teachPhrase').value.trim();if(!phrase)return;
  const [intent,target]=$('#teachAction').value.split(':');
  const entry={phrase,intent,language:profile.language,
    device:['turn_on','turn_off','open','close'].includes(intent)?target:null,
    scene:intent==='scene'?target:null,taughtBy:profile.name||'household',at:new Date().toISOString()};
  learned=[entry,...learned.filter(x=>x.phrase.toLowerCase()!==phrase.toLowerCase())];
  store.set('learned',learned);$('#teachPhrase').value='';renderLearned();
  say(`Daalụ / Ẹ ṣé / Na gode / Thank you 🙏 I don learn: “${phrase}” → ${intent}${target?' / '+target:''}. Try am now.`);};

$('#sceneGrid').innerHTML=scenes.map(s=>`<div class="scene"><strong>${s[1]} ${s[2]}</strong><small>${s[3]}</small><button data-scene="${s[0]}">Run scene</button></div>`).join('');
document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>applyScene(b.dataset.scene));
document.querySelectorAll('[data-power]').forEach(b=>b.onclick=()=>setPower(b.dataset.power));
$('#protocolGrid').innerHTML=protocols.map(p=>`<span>${p}</span>`).join('');
$('#integrationGrid').innerHTML=integrations.map(i=>`<div class="integration"><strong>${i}</strong><small>Adapter planned — see docs/INTEGRATIONS.md</small><button disabled>Not connected (prototype)</button></div>`).join('');
$('#cmdForm').onsubmit=e=>{e.preventDefault();const v=$('#cmdInput').value.trim();if(v)handle(v);$('#cmdInput').value=''};
$('#learnBtn').onclick=()=>{$('#learnStatus').textContent='Listening… press a button on your RF/IR remote (simulated).';
 setTimeout(()=>{$('#learnStatus').textContent='✅ Signal captured (simulated): RF 433MHz, code saved as “Fan remote — speed”. In hardware phase this is stored on the bridge.';
 record('clone','Cloned remote signal (simulated)')},1400)};
$('#micBtn').onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR)return say(R().mic);
 const r=new SR();r.lang=L().speech;$('#orb').classList.add('listening');
 r.onresult=e=>handle(e.results[0][0].transcript);
 r.onend=()=>$('#orb').classList.remove('listening');
 r.onerror=()=>{$('#orb').classList.remove('listening');say(R().noHear)};
 r.start();};
renderDevices();renderEnergy();applyLanguage();
say(L().greet(profile.name));

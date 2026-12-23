'use strict';
const $=s=>document.querySelector(s);
const state={power:'nepa',inverter:86,prepaid:1240,fuel:62,
 devices:[
  {id:'light',icon:'💡',name:'Parlour light',igbo:'Ọkụ parlour',room:'Parlour',proto:'Wi-Fi / Tuya',on:true},
  {id:'fan',icon:'🌀',name:'Ceiling fan',igbo:'Fan',room:'Parlour',proto:'RF 433MHz clone',on:true},
  {id:'tv',icon:'📺',name:'TV',igbo:'Igbe onyonyo',room:'Parlour',proto:'IR clone',on:false},
  {id:'ac',icon:'❄️',name:'AC',igbo:'Igwe oyi',room:'Bedroom',proto:'IR clone',on:false},
  {id:'door',icon:'🚪',name:'Gate / door',igbo:'Ụzọ',room:'Compound',proto:'RF + smart lock',on:false},
  {id:'camera',icon:'📷',name:'CCTV camera',igbo:'Kamera nche',room:'Compound',proto:'Wi-Fi / ONVIF',on:true},
  {id:'fridge',icon:'🧊',name:'Fridge',igbo:'Igwe oyi nri',room:'Kitchen',proto:'Smart plug',on:true},
  {id:'pump',icon:'💧',name:'Water pump',igbo:'Pump mmiri',room:'Compound',proto:'Zigbee relay',on:false},
  {id:'socket',icon:'🔌',name:'Smart socket',igbo:'Soket',room:'Bedroom',proto:'Matter / Thread',on:true},
 ]};
const scenes=[
 ['welcome-home','🏡','Welcome home','Nnọọ! Gate light + parlour light + fan'],
 ['nepa-don-go','🔦','NEPA don go','Inverter mode: shed AC/TV, keep light/fridge'],
 ['nepa-don-come','⚡','NEPA don come','Back to mains, charge inverter'],
 ['movie-night','🎬','Movie night','TV on, lights dim (simulated)'],
 ['good-night','🌙','Ụra ọma / Good night','Lights off, gate locked, CCTV on'],
 ['generator','⛽','Generator mode','Essential loads only, fuel watch']];
const integrations=['Amazon Alexa','Google Home','Apple Home','Tuya / Smart Life','Sonoff / eWeLink','Broadlink','Home Assistant','MQTT','Zigbee2MQTT','Matter / Thread','IFTTT','Telegram / WhatsApp alerts'];
const protocols=['RF 315/433MHz','Infrared (IR)','Zigbee 3.0','Matter','Thread','Wi-Fi','Bluetooth LE','Z-Wave (roadmap)','LoRa sensors (roadmap)'];
const examples=['gbanye ọkụ','gbanyụọ fan','mepee ụzọ','kedu ka ị mere','NEPA don go','how far, put on TV','ụra ọma','how much prepaid remain?'];

function log(t){const li=document.createElement('li');li.textContent=new Date().toLocaleTimeString()+' — '+t;$('#log').prepend(li)}
function say(text,me){const d=document.createElement('div');d.className='msg '+(me?'me':'ai');d.textContent=text;$('#chat').append(d);$('#chat').scrollTop=1e9;
 if(!me&&'speechSynthesis'in window){/* voice reply off by default to avoid surprise audio */}}
function renderDevices(){$('#deviceGrid').innerHTML=state.devices.map(d=>
 `<div class="device"><div class="icon">${d.icon}</div><strong>${d.name}</strong><small>${d.igbo} • ${d.room}<br>${d.proto}</small>
  <button class="switch ${d.on?'on':'off'}" data-device="${d.id}">${d.on?'● ON — gbanyụọ':'○ OFF — gbanye'}</button></div>`).join('');
 document.querySelectorAll('[data-device]').forEach(b=>b.onclick=()=>{const d=state.devices.find(x=>x.id===b.dataset.device);d.on=!d.on;renderDevices();log(`${d.name} ${d.on?'ON':'OFF'} (simulated)`)});}
function renderEnergy(){$('#energyPanel').innerHTML=`
 <p>Source: <strong>${{nepa:'⚡ NEPA / PHCN mains',inverter:'🔋 Inverter',generator:'⛽ Generator'}[state.power]}</strong></p>
 <p>Inverter battery ${state.inverter}%</p><div class="meter"><i style="width:${state.inverter}%"></i></div>
 <p>Prepaid meter balance: <strong>₦${state.prepaid.toLocaleString()}</strong> • Generator fuel: <strong>${state.fuel}%</strong></p>
 <p class="note">Naija-aware: when NEPA goes, Ụlọ sheds heavy loads (AC, pump) to protect your inverter.</p>`;
 $('#powerPill').textContent=`${{nepa:'⚡ NEPA dey',inverter:'🔋 Inverter mode',generator:'⛽ Generator dey run'}[state.power]} • Inverter ${state.inverter}%`;}
function setPower(p){state.power=p;
 if(p==='inverter'){state.devices.forEach(d=>{if(['ac','tv','pump'].includes(d.id))d.on=false});say('NEPA don go 😅 No wahala — inverter mode on. I don off AC and TV make battery last.')}
 if(p==='nepa')say('NEPA don come! ⚡ Back to mains, inverter dey charge.');
 if(p==='generator')say('Generator mode ⛽ Essential loads only. Fuel na '+state.fuel+'%.');
 renderDevices();renderEnergy();log('Power source: '+p)}
function applyScene(id){const s=scenes.find(x=>x[0]===id);if(!s)return;
 if(id==='nepa-don-go')return setPower('inverter');
 if(id==='nepa-don-come')return setPower('nepa');
 if(id==='generator')return setPower('generator');
 const on={ 'welcome-home':['light','fan','camera'], 'movie-night':['tv','fan'], 'good-night':['camera','fridge'] }[id]||[];
 state.devices.forEach(d=>d.on=on.includes(d.id));
 say(id==='good-night'?'Ụra ọma 🌙 Gate locked, CCTV dey watch.':id==='welcome-home'?'Nnọọ! Welcome home 🏡':'Movie night 🎬 Enjoy!');
 renderDevices();log('Scene: '+s[2])}
function handle(raw){say(raw,true);const p=window.UloParser.parseCommand(raw);log(`"${raw}" → ${p.intent}${p.device?' / '+p.device:''} (${p.language})`);
 if(p.intent==='greeting')return say('Nnọọ! Kedu ka ị mere? I dey fine. Tell me wetin you wan control — try “gbanye ọkụ”.');
 if(p.intent==='scene')return applyScene(p.scene);
 if(p.intent==='energy_status')return say(`Prepaid balance na ₦${state.prepaid.toLocaleString()}, inverter battery ${state.inverter}%, generator fuel ${state.fuel}%. Source now: ${state.power.toUpperCase()}.`);
 if(['turn_on','turn_off','open','close'].includes(p.intent)){
   const d=state.devices.find(x=>x.id===p.device)||state.devices[0];
   d.on=(p.intent==='turn_on'||p.intent==='open');renderDevices();
   return say(d.on?`Ọ dị mma ✅ ${d.name} don on.`:`Emeela ✅ ${d.name} don off.`);}
 say('Ndo, I never sabi that one yet 🙏 Try: “gbanye ọkụ”, “gbanyụọ fan”, “mepee ụzọ”, or “NEPA don go”. Na so I go learn small-small.');}

$('#exampleChips').innerHTML=examples.map(e=>`<button>${e}</button>`).join('');
document.querySelectorAll('#exampleChips button').forEach(b=>b.onclick=()=>handle(b.textContent));
$('#sceneGrid').innerHTML=scenes.map(s=>`<div class="scene"><strong>${s[1]} ${s[2]}</strong><small>${s[3]}</small><button data-scene="${s[0]}">Run scene</button></div>`).join('');
document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>applyScene(b.dataset.scene));
document.querySelectorAll('[data-power]').forEach(b=>b.onclick=()=>setPower(b.dataset.power));
$('#protocolGrid').innerHTML=protocols.map(p=>`<span>${p}</span>`).join('');
$('#integrationGrid').innerHTML=integrations.map(i=>`<div class="integration"><strong>${i}</strong><small>Adapter planned — see docs/INTEGRATIONS.md</small><button disabled>Not connected (prototype)</button></div>`).join('');
$('#cmdForm').onsubmit=e=>{e.preventDefault();const v=$('#cmdInput').value.trim();if(v)handle(v);$('#cmdInput').value=''};
$('#learnBtn').onclick=()=>{$('#learnStatus').textContent='Listening… press a button on your RF/IR remote (simulated).';
 setTimeout(()=>{$('#learnStatus').textContent='✅ Signal captured (simulated): RF 433MHz, code saved as “Fan remote — speed”. In hardware phase this is stored on the bridge.';log('Cloned remote signal (simulated)')},1400)};
$('#micBtn').onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR)return say('Voice input no dey this browser. Type your command — Igbo or Pidgin, I go understand.');
 const r=new SR();r.lang='en-NG';$('#orb').classList.add('listening');
 r.onresult=e=>handle(e.results[0][0].transcript);
 r.onend=()=>$('#orb').classList.remove('listening');
 r.onerror=()=>{$('#orb').classList.remove('listening');say('I no hear well. Try again, or type am.')};
 r.start();};
renderDevices();renderEnergy();
say('Nnọọ, Judah! Abụ m Ụlọ AI 🏠 Kedu ka ị mere? Try “gbanye ọkụ” or tap NEPA don go.');

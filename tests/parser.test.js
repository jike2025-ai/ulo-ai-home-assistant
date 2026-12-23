const assert=require('assert');const {parseCommand}=require('../assets/js/parser.js');
// [query, intent, device, language]
const cases=[
 // Igbo
 ['gbanye ọkụ','turn_on','light','igbo'],['gbanyụọ fan','turn_off','fan','igbo'],
 ['mepee ụzọ','open','door','igbo'],['mechie ụzọ','close','door','igbo'],
 ['kedu ka ị mere','greeting',null,'igbo'],['ụra ọma','scene',null,'igbo'],
 // Yoruba (with and without diacritics)
 ['tan ìmọ́lẹ̀','turn_on','light','yoruba'],['tan ina','turn_on','light','yoruba'],
 ['pa ìmọ́lẹ̀','turn_off','light','yoruba'],['ṣí ìlẹ̀kùn','open','door','yoruba'],
 ['si ilekun','open','door','yoruba'],['ti ilekun','close','door','yoruba'],
 ['báwo ni','greeting',null,'yoruba'],['ẹ kú alẹ́','greeting',null,'yoruba'],
 ['o dáàrọ̀','scene',null,'yoruba'],
 // Hausa
 ['kunna haske','turn_on','light','hausa'],['kunna wuta','turn_on','light','hausa'],
 ['kashe fan','turn_off','fan','hausa'],['bude kofa','open','door','hausa'],
 ['rufe kofa','close','door','hausa'],['sannu','greeting',null,'hausa'],
 ['barka da dare','greeting',null,'hausa'],['sai da safe','scene',null,'hausa'],
 // Pidgin + Nigerian English
 ['NEPA don go','scene',null,'pidgin'],['how far','greeting',null,'pidgin'],
 ['put on TV','turn_on','tv','pidgin'],['abeg off light','turn_off','light','pidgin'],
 ['how much prepaid remain?','energy_status',null,'pidgin'],
 ['turn on the light','turn_on','light','english'],['good evening','greeting',null,'english'],
 ['good night','scene',null,'english'],
 // Security / camera
 ['arm alarm','arm_alarm','alarm','english'],['gbanye alarm','arm_alarm','alarm','igbo'],
 ['disarm alarm','disarm_alarm','alarm','english'],['kashe alarm','disarm_alarm','alarm','hausa'],
 ['who dey gate','camera_status','camera','pidgin'],['check camera','camera_status','camera','english'],
];
for(const [q,i,d,lang] of cases){const p=parseCommand(q);
  assert.strictEqual(p.intent,i,q+' intent got '+p.intent);
  if(d)assert.strictEqual(p.device,d,q+' device got '+p.device);
  if(lang)assert.strictEqual(p.language,lang,q+' lang got '+p.language);
  console.log('ok',q,'->',p.intent,p.device||'',p.language);}
// Learned / taught phrases win over built-ins
const learned=[{phrase:'oya na',intent:'scene',scene:'movie-night',language:'pidgin'},
               {phrase:'mama don sleep',intent:'scene',scene:'good-night',language:'pidgin'}];
let p=parseCommand('oya na',{learned});assert.strictEqual(p.scene,'movie-night');assert.strictEqual(p.learned,true);
p=parseCommand('abeg mama don sleep o',{learned});assert.strictEqual(p.scene,'good-night');
console.log('ok learned phrases');
console.log('All parser tests passed ('+(cases.length+2)+' cases, 5 languages)');

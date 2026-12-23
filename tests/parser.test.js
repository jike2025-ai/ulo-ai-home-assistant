const assert=require('assert');const {parseCommand}=require('../assets/js/parser.js');
const cases=[['gbanye ọkụ','turn_on','light'],['gbanyụọ fan','turn_off','fan'],['mepee ụzọ','open','door'],
['kedu ka ị mere','greeting',null],['NEPA don go','scene',null],['how far','greeting',null],
['put on TV','turn_on','tv'],['ụra ọma','scene',null],['how much prepaid remain?','energy_status',null]];
for(const [q,i,d] of cases){const p=parseCommand(q);assert.strictEqual(p.intent,i,q);if(d)assert.strictEqual(p.device,d,q);console.log('ok',q,'->',p.intent,p.device||'');}
console.log('All parser tests passed');

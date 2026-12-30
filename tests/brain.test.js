const assert = require('assert');
const B = require('../assets/js/brain.js');
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const now = new Date(2026, 11, 30, 7, 0).getTime(); // a Wednesday
const b = B.create();

ok(/like jollof/.test(B.hear(b, 'I like jollof rice', now)), 'learns a like');
B.hear(b, "I don't like okra", now);
B.hear(b, 'my favourite food is egusi soup', now);
const s = B.hear(b, 'what do you know about me?', now);
ok(/jollof/.test(s) && /okra/.test(s) && /egusi/.test(s), 'recalls likes, dislikes, food');

ok(/not seen/.test(B.hear(b, 'where is my wallet', now)), 'honest when unseen');
B.hear(b, 'my wallet is on the parlour table', now);
B.hear(b, 'i left my keys in the kitchen', now);
ok(/parlour table/.test(B.hear(b, 'where my wallet dey?', now)), 'Pidgin question finds it');
B.see(b, 'cup', 'on the kitchen table', now, 'camera');
const left = B.leftBehind(b);
ok(left.length === 2 && left.every(x => x.item !== 'cup'), 'only carried things count as forgotten');
ok(/forgot your wallet \(on the parlour table\) and your keys/.test(B.forgetMessage(left, 'Judah')), 'message');

ok(/07:30/.test(B.hear(b, 'I leave for work at 7:30', now)), 'learns leaving time');
ok(!B.timeToCheck(b, now), 'not before');
const at = new Date(2026, 11, 30, 7, 35).getTime();
ok(B.timeToCheck(b, at), 'at leaving time');
B.markChecked(b, at);
ok(!B.timeToCheck(b, at), 'once a day');
ok(!B.timeToCheck(b, new Date(2027, 0, 2, 7, 35).getTime()), 'not on Saturday');

B.hear(b, 'remind me to pay light bill at 5pm', now);
ok(b.todos[0].text === 'pay light bill' && new Date(b.todos[0].due).getHours() === 17, 'timed reminder');
B.hear(b, 'remind me to call Mum in 10 minutes', now);
ok(b.todos[1].due === now + 600000, 'relative reminder');

ok(B.hear(b, 'put on the light', now) === null, 'leaves device commands alone');
const off = B.create({ learn:false });
ok(B.hear(off, 'i like music', now) === null && !off.facts.length, 'learning off records nothing');
B.observe(off, 'how far my guy', 'pidgin');
ok(!Object.keys(off.words).length, 'no word counts when off');
B.observe(b, 'how far my guy, how far', 'pidgin');
ok(B.top(b.words, 1)[0] === 'how' || B.top(b.words, 1)[0] === 'far', 'favourite words');
ok(JSON.stringify(B.create(JSON.parse(JSON.stringify(b)))) === JSON.stringify(b), 'survives save and load');

const e = B.energy({ light:true, fan:true, ac:false }, 200);
ok(e.watts === 70 && e.kwhDay === 1.7 && e.costDay === 336, 'energy estimate');
// watches, learns and acts
const c = B.create();
const hot = { now, temp:31, devices:{}, power:'nepa', away:false };
let acts = B.decide(c, hot);
ok(acts.length === 1 && acts[0].id === 'ac' && acts[0].on, 'cools a hot room on its own');
ok(B.decide(c, Object.assign({}, hot, { power:'inverter' }))[0].id === 'fan', 'spares the inverter');
ok(!B.decide(c, Object.assign({}, hot, { away:true })).length, 'nothing when nobody is home');
c.done['cool-ac'] = B.dayKey(now);
ok(B.decide(c, { now, temp:24, devices:{ ac:true }, power:'nepa', away:false })[0].on === false, 'stops once cool');
B.overruled(c, 'ac', now);
ok(c.comfort === 27 && !B.decide(c, hot).length, 'learns from being overruled');
[1, 2, 3].forEach(d => B.learnSwitch(c, 'light', true, new Date(2026, 11, d, 19, 0).getTime()));
acts = B.decide(c, { now:new Date(2026, 11, 30, 19, 5).getTime(), temp:26, devices:{}, power:'nepa', away:false });
ok(acts.length === 1 && acts[0].id === 'light', 'picks up a habit');
[1, 2, 3].forEach(d => B.learnSwitch(c, 'pump', true, new Date(2026, 11, d, 19, 0).getTime()));
ok(!c.habits['pump@19'], 'never automates the pump');
ok(/wallet/.test(B.whatIs(c, 'a wallet')), 'built-in library');
ok(/blue pouch/.test(B.hear(c, 'the blue pouch is my wallet', now)) && /blue pouch/.test(B.hear(c, 'what is wallet', now)), 'taught library');
B.see(c, 'keys', 'in the kitchen', now, 'camera');
delete c.things.keys;
ok(/usually in the kitchen/.test(B.hear(c, 'where are my keys', now)), 'knows the usual place');
ok(B.isLeaving('I dey go out') && B.isLeaving('bye') && !B.isLeaving('I like going out'), 'hears a goodbye');
ok(c.log.length > 0 && B.create(JSON.parse(JSON.stringify(c))).comfort === 27, 'records are kept');
console.log('brain.test.js:', n, 'checks passed');

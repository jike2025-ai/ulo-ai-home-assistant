/* Routines + smart-TV tests. Run: node tests/routines.test.js */
'use strict';
const assert = require('assert');
const R = require('../assets/js/routines.js');
const P = require('../assets/js/parser.js');
let n = 0;
function ok(cond, msg) { assert.ok(cond, msg); n++; }

// Nigerian default routines exist
const ids = R.DEFAULT_ROUTINES.map(r => r.id);
['nepa-returns','nepa-goes-inverter','generator-mode','welcome-home','good-night','movie-night',
 'morning-briefing','prayer-study','school-work-departure','water-pump-reminder','security-away',
 'sunset-lights','gate-motion-light','clap-welcome'].forEach(id => ok(ids.includes(id), 'default routine ' + id));

// Trigger matching: power, time+day, voice, clap, manual, disabled
ok(R.matchingRoutines(R.DEFAULT_ROUTINES, {type:'power_nepa_return'}, {power:'nepa'}).some(p=>p.routineId==='nepa-returns'), 'NEPA return fires');
ok(R.matchingRoutines(R.DEFAULT_ROUTINES, {type:'power_nepa_out'}, {}).some(p=>p.routineId==='nepa-goes-inverter'), 'NEPA out fires');
ok(R.matchingRoutines(R.DEFAULT_ROUTINES, {type:'time',time:'06:30',day:1}, {}).some(p=>p.routineId==='morning-briefing'), 'time routine fires');
ok(!R.matchingRoutines(R.DEFAULT_ROUTINES, {type:'time',time:'06:31',day:1}, {}).length, 'wrong time no fire');
ok(R.matchingRoutines(R.DEFAULT_ROUTINES, {type:'clap',event:'double_clap'}, {}).some(p=>p.routineId==='clap-welcome'), 'double clap routine');
ok(R.matchingRoutines(R.DEFAULT_ROUTINES, {type:'manual',routineId:'prayer-study'}, {})[0].steps.length >= 3, 'manual prayer/study');
const disabled = R.createRoutine({name:'Off', enabled:false, trigger:{type:'manual'}, actions:[{type:'announce',text:'x'}]});
ok(!R.planExecution(disabled, {type:'manual',routineId:'off'}, {}).run, 'disabled routine does not run');

// Conditions + builder sanitisation + duplicate
const cond = R.createRoutine({name:'Night only', trigger:{type:'manual'}, conditions:{after:'19:00'},
  actions:[{type:'device',device:'light',on:true}]});
ok(!R.planExecution(cond,{type:'manual',routineId:'night-only'},{time:'10:00'}).run,'condition blocks');
ok(R.planExecution(cond,{type:'manual',routineId:'night-only'},{time:'20:00'}).run,'condition passes');
ok(R.duplicateRoutine(cond,['night-only','night-only-copy']).id==='night-only-copy-2','duplicate unique id');

// Safety: routines can never unlock/disarm
const evil = R.createRoutine({name:'Evil', trigger:{type:'manual'}, actions:[
  {type:'tv',command:'unlock_gate'},{type:'arm',mode:'disarmed'},{type:'announce',text:'hi'}]});
const plan = R.planExecution(evil,{type:'manual',routineId:'evil'},{});
ok(plan.steps.every(a=>a.command!=='unlock_gate' && a.mode!=='disarmed'),'unsafe actions blocked');
ok(plan.steps.filter(a=>a.blocked).length===2,'blocked steps labelled');

// TV profiles + commands
['ir','cec','android','samsung','lg','matter','generic'].forEach(p=>ok(R.TV_PROFILES[p],'profile '+p));
let tv = R.createTvState('android');
let r = R.applyTvCommand(tv,{command:'open_app',app:'Netflix'}); tv=r.state;
ok(r.ok && tv.power && tv.app==='Netflix' && tv.playing,'open Netflix wakes TV');
r = R.applyTvCommand(tv,{command:'volume_up'}); tv=r.state; ok(tv.volume===25,'volume up');
r = R.applyTvCommand(tv,{command:'volume_down'}); tv=r.state; ok(tv.volume===20,'volume down');
r = R.applyTvCommand(tv,{command:'mute'}); tv=r.state; ok(tv.muted,'mute');
r = R.applyTvCommand(tv,{command:'channel_set',channel:5}); tv=r.state; ok(tv.channel===5,'channel set');
r = R.applyTvCommand(tv,{command:'input',input:'HDMI 2'}); tv=r.state; ok(tv.input==='HDMI 2','HDMI input');
r = R.applyTvCommand(tv,{command:'pause'}); tv=r.state; ok(!tv.playing,'pause');
r = R.applyTvCommand(tv,{command:'favourite',app:'Prime Video'}); tv=r.state;
ok(tv.favourites.includes('Prime Video'),'save favourite');
r = R.applyTvCommand(tv,{command:'open_app',app:'Prime Video'}); ok(r.state.app==='Prime Video','open Prime');
const ir = R.applyTvCommand(R.createTvState('ir'),{command:'open_app',app:'Netflix'});
ok(!ir.ok,'IR profile honestly cannot launch apps');
ok(R.applyTvCommand(R.createTvState('samsung'),{command:'open_app',app:'YouTube'}).ok,'Samsung apps');
ok(R.applyTvCommand(R.createTvState('lg'),{command:'open_app',app:'Showmax'}).ok,'LG apps');

// Parser voice commands
function parse(t){ return P.parseCommand(t,{preferredLanguage:'english'}); }
ok(parse('open Netflix').tvCommand==='open_app' && parse('open Netflix').app==='Netflix','voice Netflix');
ok(parse('open Prime Video').app==='Prime Video','voice Prime');
ok(parse('volume up').tvCommand==='volume_up','voice volume up');
ok(parse('abeg volume down').tvCommand==='volume_down','pidgin volume down');
ok(parse('channel 5').channel===5,'voice channel');
ok(parse('switch input to HDMI 2').input==='HDMI 2','voice HDMI');
ok(parse('pause tv').tvCommand==='pause','voice pause');
ok(parse('prayer time').routineId==='prayer-study','voice prayer routine');
ok(parse('morning briefing').routineId==='morning-briefing','voice morning routine');
ok(parse('security away').routineId==='security-away','voice security away');

console.log('routines.test.js: ' + n + ' checks passed');

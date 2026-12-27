/* Ụlọ AI gestures/sound/tap/wake tests — node tests/gestures.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const G = require('../assets/js/gestures.js');
let n = 0;
function ok(cond, msg) { assert.ok(cond, msg); n++; }

/* hand pose: synthetic 21 landmarks, wrist at origin-ish */
function hand(extended) {
  const lm = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.9 })); // wrist 0
  // thumb chain 1-4, fingers: index 5-8, middle 9-12, ring 13-16, pinky 17-20
  const bases = { index: 5, middle: 9, ring: 13, pinky: 17 };
  for (const [name, base] of Object.entries(bases)) {
    const x = 0.35 + base * 0.02;
    lm[base] = { x, y: 0.65 }; lm[base + 1] = { x, y: 0.55 };
    lm[base + 2] = { x, y: extended.includes(name) ? 0.42 : 0.58 };
    lm[base + 3] = { x, y: extended.includes(name) ? 0.30 : 0.66 };
  }
  lm[1] = { x: 0.4, y: 0.8 }; lm[2] = { x: 0.36, y: 0.72 };
  lm[3] = { x: 0.33, y: 0.66 }; lm[4] = { x: 0.31, y: 0.68 }; // thumb folded
  if (extended.includes('thumb')) { lm[3] = { x: 0.34, y: 0.62 }; lm[4] = { x: 0.34, y: 0.45 }; }
  return lm;
}
ok(G.classifyHandGesture(hand(['index','middle','ring','pinky'])) === 'open_palm', 'open palm');
ok(G.classifyHandGesture(hand([])) === 'fist', 'fist');
ok(G.classifyHandGesture(hand(['thumb'])) === 'thumbs_up', 'thumbs up');
ok(G.classifyHandGesture(hand(['index','middle'])) === 'peace', 'peace');
ok(G.classifyHandGesture(hand(['index'])) === 'point', 'point');
ok(G.classifyHandGesture(null) === null && G.classifyHandGesture([]) === null, 'bad landmarks');

/* motion gestures */
ok(G.classifyMotionGesture([{x:.2,y:.5},{x:.45,y:.5},{x:.75,y:.5}]) === 'swipe_right', 'swipe right');
ok(G.classifyMotionGesture([{x:.8,y:.5},{x:.5,y:.5},{x:.2,y:.5}]) === 'swipe_left', 'swipe left');
ok(G.classifyMotionGesture([{x:.5,y:.8},{x:.5,y:.5},{x:.5,y:.2}]) === 'swipe_up', 'swipe up');
ok(G.classifyMotionGesture([{x:.5,y:.2},{x:.5,y:.5},{x:.5,y:.8}]) === 'swipe_down', 'swipe down');
ok(G.classifyMotionGesture([{x:.3,y:.4},{x:.65,y:.4},{x:.3,y:.4},{x:.65,y:.4},{x:.3,y:.4}]) === 'wave', 'wave');
ok(G.classifyMotionGesture([{x:.5,y:.5},{x:.52,y:.5},{x:.5,y:.51}]) === null, 'still = no gesture');

/* sound: frames every 20ms */
function frames(bursts) {
  const out = [];
  for (let t = 0; t <= 2000; t += 20) {
    let level = 0.05, centroid = 800;
    for (const b of bursts) if (t >= b.t && t < b.t + b.dur) { level = 0.9; centroid = b.centroid || 1800; }
    out.push({ t, level, centroid });
  }
  return out;
}
ok(G.detectSoundEvents(frames([{ t: 200, dur: 160 }]))[0].event === 'clap', 'single clap');
ok(G.detectSoundEvents(frames([{ t: 200, dur: 160 }, { t: 600, dur: 160 }]))[0].event === 'double_clap', 'double clap');
ok(G.detectSoundEvents(frames([{ t: 200, dur: 60, centroid: 5200 }]))[0].event === 'snap', 'snap');
ok(G.detectSoundEvents(frames([{ t: 200, dur: 60, centroid: 5200 }, { t: 500, dur: 60, centroid: 5200 }]))[0].event === 'double_snap', 'double snap');
ok(G.detectSoundEvents(frames([])).length === 0, 'silence = nothing');
ok(G.detectSoundEvents(frames([{ t: 200, dur: 900 }])).length === 0, 'long noise is not a clap');

/* wake keyword */
ok(G.detectWakeWord('Ụlọ, gbanye ọkụ').woke === true, 'wake Ụlọ');
ok(G.detectWakeWord('hey Ulo turn on the light').command === 'turn on the light', 'wake + command');
ok(G.detectWakeWord('oya Ụlọ AI put on light').command === 'put on light', 'oya Ụlọ AI');
ok(G.detectWakeWord('turn on the light').woke === false, 'no wake word');
ok(G.detectWakeWord('ulo').command === '', 'wake alone, no command');

/* tap patterns with fake timers */
function fakeRecognizer(got) {
  let pending = null;
  const r = new G.TapPatternRecognizer({
    onPattern: p => got.push(p),
    setTimeout: fn => { pending = fn; return 1; },
    clearTimeout: () => { pending = null; }
  });
  return { r, flush: () => { if (pending) { const f = pending; pending = null; f(); } } };
}
let got = [], f = fakeRecognizer(got);
f.r.tap(0); f.flush(); ok(got[0] === 'single_tap', 'single tap');
got = []; f = fakeRecognizer(got);
f.r.tap(0); f.r.tap(200); f.flush(); ok(got[0] === 'double_tap', 'double tap');
got = []; f = fakeRecognizer(got);
f.r.tap(0); f.r.tap(150); f.r.tap(300); ok(got[0] === 'triple_tap', 'triple tap resolves immediately');
got = []; f = fakeRecognizer(got);
ok(f.r.press(700) === true && got[0] === 'long_press', 'long press');
ok(f.r.press(200) === false, 'short press is not long');

/* safety: no gesture/sound/tap opens gate, unlocks or disarms */
for (const [event, a] of Object.entries(G.ACTIONS)) {
  ok(a.device !== 'door' && a.device !== 'lock', event + ' must not touch gate/lock');
  ok(a.type !== 'disarm' && a.type !== 'open', event + ' must not disarm/open');
}

/* wiring + privacy static checks */
const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'assets/js/simple-app.js'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
ok(app.includes('gestures.js') && app.includes('tapPad') && app.includes('gestureCamBtn'), 'app loads gestures UI');
ok(js.includes('UloGestures') && js.includes('getUserMedia') && js.includes('detectWakeWord'), 'simple-app wires gestures');
ok(!/getUserMedia\([^)]*\)\s*;?\s*\/\/\s*auto/i.test(js), 'no auto camera');
ok(sw.includes('gestures.js'), 'service worker caches gestures.js');
ok(fs.existsSync(path.join(root, 'docs/GESTURES_AND_SOUND.md')), 'gestures doc exists');

console.log('gestures.test.js: ' + n + ' checks passed');

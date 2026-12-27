/* Ụlọ AI gestures, sound keywords & taps (Phase 2.0+).
   Pure logic first (testable in Node), browser adapters second.
   Privacy: camera/mic start ONLY on an explicit user tap (opt-in),
   frames/audio are analysed locally in memory, nothing is recorded,
   stored or uploaded. See docs/GESTURES_AND_SOUND.md.
   Safety: gestures/sounds/taps NEVER open the gate, unlock a door or
   disarm the alarm — those always need explicit app confirmation. */
(function (global) {
  'use strict';

  /* ---------- action map (shared by every input type) ---------- */
  var ACTIONS = {
    open_palm:  { type:'toggle', device:'light', label:'🖐️ Open palm → parlour light' },
    fist:       { type:'scene',  scene:'good-night', label:'✊ Fist → good night' },
    thumbs_up:  { type:'scene',  scene:'welcome-home', label:'👍 Thumbs up → welcome home' },
    peace:      { type:'scene',  scene:'movie-night', label:'✌️ Peace → movie night' },
    point:      { type:'camera', label:'☝️ Point → camera' },
    wave:       { type:'greeting', label:'👋 Wave → greeting' },
    swipe_left: { type:'toggle', device:'fan', label:'⬅️ Swipe left → fan' },
    swipe_right:{ type:'toggle', device:'tv', label:'➡️ Swipe right → TV' },
    swipe_up:   { type:'toggle', device:'ac', label:'⬆️ Swipe up → AC' },
    swipe_down: { type:'scene',  scene:'good-night', label:'⬇️ Swipe down → good night' },
    clap:       { type:'toggle', device:'light', label:'👏 Clap → parlour light' },
    double_clap:{ type:'scene',  scene:'welcome-home', label:'👏👏 Double clap → welcome home' },
    snap:       { type:'toggle', device:'fan', label:'🫰 Snap → fan' },
    double_snap:{ type:'scene',  scene:'movie-night', label:'🫰🫰 Double snap → movie night' },
    single_tap: { type:'toggle', device:'light', label:'👆 Tap → parlour light' },
    double_tap: { type:'toggle', device:'fan', label:'👆👆 Double tap → fan' },
    triple_tap: { type:'scene',  scene:'movie-night', label:'👆👆👆 Triple tap → movie night' },
    long_press: { type:'scene',  scene:'good-night', label:'⏱️ Long press → good night' }
  };
  function actionFor(event) { return ACTIONS[event] || null; }

  /* ---------- hand pose from 21 landmarks (MediaPipe-style order) ----------
     Works with any on-device hand tracker that returns 21 {x,y} points
     (bridge camera model later); the browser demo also offers simulated
     pose buttons, and real motion gestures below need no model. */
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function fingerExtended(lm, tip, pip) {
    // extended when the tip is clearly farther from the wrist than its joint
    return dist(lm[tip], lm[0]) > dist(lm[pip], lm[0]) * 1.12;
  }
  function classifyHandGesture(lm) {
    if (!lm || lm.length < 21) return null;
    var index = fingerExtended(lm, 8, 6), middle = fingerExtended(lm, 12, 10),
        ring = fingerExtended(lm, 16, 14), pinky = fingerExtended(lm, 20, 18);
    var thumbUp = lm[4].y < lm[3].y - 0.03 && !index && !middle && !ring && !pinky;
    var up = [index, middle, ring, pinky].filter(Boolean).length;
    if (thumbUp) return 'thumbs_up';
    if (up === 4) return 'open_palm';
    if (up === 0) return 'fist';
    if (index && middle && !ring && !pinky) return 'peace';
    if (index && !middle && !ring && !pinky) return 'point';
    return null;
  }
  /* Motion gesture from a sequence of movement centroids [{x,y,t}] in
     normalised 0..1 frame coordinates (real browser camera differencing). */
  function classifyMotionGesture(points) {
    if (!points || points.length < 3) return null;
    var a = points[0], b = points[points.length - 1];
    var dx = b.x - a.x, dy = b.y - a.y;
    var reversals = 0, lastSign = 0;
    for (var i = 1; i < points.length; i++) {
      var s = Math.sign(points[i].x - points[i - 1].x);
      if (s && lastSign && s !== lastSign && Math.abs(points[i].x - points[i - 1].x) > 0.03) reversals++;
      if (s) lastSign = s;
    }
    if (reversals >= 2) return 'wave';
    if (Math.abs(dx) < 0.18 && Math.abs(dy) < 0.18) return null;
    if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'swipe_right' : 'swipe_left';
    return dy > 0 ? 'swipe_down' : 'swipe_up';
  }

  /* ---------- sound: clap / snap transients ----------
     Input frames: {t (ms), level 0..1 RMS, centroid Hz (optional)}.
     A clap is a loud, short, broadband burst; a snap is shorter and
     higher-pitched. Two bursts within 700ms = double. */
  function detectSoundEvents(frames, opts) {
    opts = opts || {};
    var threshold = opts.threshold || 0.55, refractory = opts.refractoryMs || 180;
    var bursts = [], i, f, start = null, peak = 0, centroidSum = 0, n = 0;
    for (i = 0; i < frames.length; i++) {
      f = frames[i];
      if (f.level >= threshold) {
        if (start === null) { start = f.t; peak = f.level; centroidSum = 0; n = 0; }
        peak = Math.max(peak, f.level);
        if (f.centroid) { centroidSum += f.centroid; n++; }
      } else if (start !== null) {
        bursts.push({ t: start, durationMs: f.t - start, peak: peak,
                      centroid: n ? centroidSum / n : 0 });
        start = null;
      }
    }
    if (start !== null && frames.length) {
      bursts.push({ t: start, durationMs: frames[frames.length - 1].t - start,
                    peak: peak, centroid: n ? centroidSum / n : 0 });
    }
    bursts = bursts.filter(function (b, idx) {
      return b.durationMs <= 350 && (idx === 0 || b.t - bursts[idx - 1].t > refractory);
    });
    var events = [];
    for (i = 0; i < bursts.length; i++) {
      var kind = (bursts[i].durationMs <= 90 && bursts[i].centroid >= 3500) ? 'snap' : 'clap';
      if (i + 1 < bursts.length && bursts[i + 1].t - bursts[i].t <= 700) {
        var kind2 = (bursts[i + 1].durationMs <= 90 && bursts[i + 1].centroid >= 3500) ? 'snap' : 'clap';
        if (kind2 === kind) { events.push({ event: 'double_' + kind, t: bursts[i].t }); i++; continue; }
      }
      events.push({ event: kind, t: bursts[i].t });
    }
    return events;
  }

  /* ---------- wake keyword ----------
     "Ụlọ", "hey Ụlọ", "oya Ụlọ", "Ụlọ AI …" then the command. Diacritic-
     and case-insensitive. Returns {woke, command} — command may be ''. */
  function fold(s) {
    return String(s || '').toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/ụ/g, 'u').replace(/ọ/g, 'o')
      .replace(/[^\w\s']/g, ' ').replace(/\s+/g, ' ').trim();
  }
  var WAKE = /^(hey |oya |ok |okay )?(ulo)( ai)?\b\s*/;
  function detectWakeWord(transcript) {
    var folded = fold(transcript);
    var m = folded.match(WAKE);
    if (!m) return { woke: false, command: '' };
    return { woke: true, command: folded.slice(m[0].length).trim() };
  }

  /* ---------- tap patterns ----------
     Feed tap timestamps; after `windowMs` of quiet the pattern resolves.
     Long press (>=550ms) resolves immediately via press(durationMs). */
  function TapPatternRecognizer(opts) {
    opts = opts || {};
    this.windowMs = opts.windowMs || 450;
    this.onPattern = opts.onPattern || function () {};
    this.taps = []; this.timer = null;
    this._setTimeout = opts.setTimeout || (typeof setTimeout !== 'undefined' ? setTimeout : null);
    this._clearTimeout = opts.clearTimeout || (typeof clearTimeout !== 'undefined' ? clearTimeout : null);
  }
  TapPatternRecognizer.prototype.tap = function (now) {
    now = now === undefined ? Date.now() : now;
    if (this.taps.length && now - this.taps[this.taps.length - 1] > this.windowMs) this.taps = [];
    this.taps.push(now);
    if (this.taps.length >= 3) { this._resolve(); return; }
    var self = this;
    if (this.timer && this._clearTimeout) this._clearTimeout(this.timer);
    if (this._setTimeout) this.timer = this._setTimeout(function () { self._resolve(); }, this.windowMs);
  };
  TapPatternRecognizer.prototype.press = function (durationMs) {
    if (durationMs >= 550) { this.taps = []; this.onPattern('long_press'); return true; }
    return false;
  };
  TapPatternRecognizer.prototype._resolve = function () {
    var n = this.taps.length; this.taps = [];
    if (this.timer && this._clearTimeout) this._clearTimeout(this.timer);
    this.timer = null;
    if (n === 1) this.onPattern('single_tap');
    else if (n === 2) this.onPattern('double_tap');
    else if (n >= 3) this.onPattern('triple_tap');
  };

  var api = { ACTIONS: ACTIONS, actionFor: actionFor,
    classifyHandGesture: classifyHandGesture,
    classifyMotionGesture: classifyMotionGesture,
    detectSoundEvents: detectSoundEvents,
    detectWakeWord: detectWakeWord, fold: fold,
    TapPatternRecognizer: TapPatternRecognizer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.UloGestures = api;
})(typeof window !== 'undefined' ? window : globalThis);

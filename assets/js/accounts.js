/* Ụlọ AI accounts, profile, settings & self-learning profile.
   Pure logic first (testable in Node), browser storage adapter second.

   SIMULATED / LOCAL-FIRST: this prototype has no account server yet, so
   accounts live only in this browser's localStorage. Passwords are NEVER
   stored in plaintext: each account keeps a random salt + PBKDF2-SHA-256
   hash. That protects the password at rest on this device, but it is not
   a substitute for the real backend (Phase 2.3: server accounts, email
   verification, password reset, encrypted sync). Do not reuse an
   important password here. See docs/ACCOUNTS_AND_PROFILE.md.

   Roles:
   - guest:  no time limit, limited features: basic home control,
             scenes, TV, gestures and Ask Ụlọ. No phone pairing, no
             routine creation, no camera/alarm changes, no learning,
             nothing personal is kept when the session ends.
   - member: registered account with full access, a persistent profile,
             settings, and opt-in self-learning tied to that profile. */
(function (global) {
  'use strict';

  var GUEST_TTL_MS = null; // guests are feature-limited, never time-limited
  var MEMBER_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  var DEFAULT_ITERATIONS = 210000;
  var LANGUAGES = ['igbo', 'yoruba', 'hausa', 'pidgin', 'english'];

  var CAPABILITIES = {
    guest: ['home_control', 'scenes', 'tv', 'gestures', 'ask', 'routines_run', 'camera_view'],
    member: ['home_control', 'scenes', 'tv', 'gestures', 'ask', 'routines_run', 'camera_view',
      'routines_create', 'camera_control', 'alarm_control', 'phone_pairing',
      'personal_assistant', 'reservations', 'profile', 'settings', 'learning']
  };
  var CAPABILITY_LABELS = {
    home_control: 'Control devices', scenes: 'Run scenes', tv: 'Smart TV',
    gestures: 'Gestures, sound & taps', ask: 'Ask Ụlọ',
    routines_run: 'Run routines', routines_create: 'Create routines',
    camera_view: 'View camera', camera_control: 'Camera controls',
    alarm_control: 'Arm / disarm alarm', phone_pairing: 'Pair phone',
    personal_assistant: 'Personal assistant', reservations: 'Reservations',
    profile: 'User profile', settings: 'Settings', learning: 'Self-learning'
  };

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function clean(s, n) { return String(s || '').trim().slice(0, n || 120); }
  function nowMs(opts) { return opts && opts.now ? opts.now : Date.now(); }

  function normalizeEmail(email) { return clean(email, 160).toLowerCase(); }
  function validEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));
  }
  function passwordProblem(password) {
    var p = String(password || '');
    if (p.length < 8) return 'Password must be at least 8 characters.';
    if (!/[a-zA-Z]/.test(p) || !/[0-9]/.test(p)) {
      return 'Password must contain at least one letter and one number.';
    }
    return null;
  }

  /* ---------- password hashing: salted PBKDF2-SHA-256, never plaintext ---------- */
  function randomHex(bytes) {
    var arr = new Uint8Array(bytes);
    var c = global.crypto;
    if (c && c.getRandomValues) c.getRandomValues(arr);
    else if (typeof require !== 'undefined') {
      var buf = require('crypto').randomBytes(bytes);
      for (var i = 0; i < bytes; i++) arr[i] = buf[i];
    } else {
      for (var j = 0; j < bytes; j++) arr[j] = Math.floor(Math.random() * 256);
    }
    return Array.prototype.map.call(arr, function (b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }
  function hexToBytes(hex) {
    var out = new Uint8Array(hex.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
  }
  function bytesToHex(bytes) {
    return Array.prototype.map.call(bytes, function (b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }
  function hashPassword(password, saltHex, iterations) {
    iterations = iterations || DEFAULT_ITERATIONS;
    var subtle = global.crypto && global.crypto.subtle;
    if (subtle && subtle.importKey && typeof TextEncoder !== 'undefined') {
      return subtle.importKey('raw', new TextEncoder().encode(String(password)),
        'PBKDF2', false, ['deriveBits']).then(function (key) {
        return subtle.deriveBits({ name: 'PBKDF2', salt: hexToBytes(saltHex),
          iterations: iterations, hash: 'SHA-256' }, key, 256);
      }).then(function (bits) { return bytesToHex(new Uint8Array(bits)); });
    }
    if (typeof require !== 'undefined') {
      return Promise.resolve(require('crypto')
        .pbkdf2Sync(String(password), Buffer.from(saltHex, 'hex'), iterations, 32, 'sha256')
        .toString('hex'));
    }
    // Opened from the home server over plain http, where browsers switch off crypto.subtle.
    if (typeof TextEncoder !== 'undefined') return Promise.resolve(bytesToHex(pbkdf2(new TextEncoder().encode(String(password)), hexToBytes(saltHex), iterations)));
    return Promise.reject(new Error('Secure password hashing is not available in this browser.'));
  }
  /* PBKDF2-HMAC-SHA-256 in plain JavaScript, same result as the browser's own. */
  var K = [], H0 = [];
  (function () {
    for (var n = 2; K.length < 64; n++) {
      for (var d = 2; d * d <= n; d++) if (n % d === 0) break;
      if (d * d <= n) continue;
      if (H0.length < 8) H0.push((Math.pow(n, 1 / 2) % 1 * 4294967296) >>> 0);
      K.push((Math.pow(n, 1 / 3) % 1 * 4294967296) >>> 0);
    }
  })();
  function compress(h, w) {
    var i, x, y;
    for (i = 16; i < 64; i++) {
      x = w[i - 15]; y = w[i - 2];
      w[i] = (w[i - 16] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ (x >>> 3)) + w[i - 7] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ (y >>> 10))) | 0;
    }
    var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], j = h[7];
    for (i = 0; i < 64; i++) {
      x = (j + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      y = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      j = g; g = f; f = e; e = (d + x) | 0; d = c; c = b; b = a; a = (x + y) | 0;
    }
    return [(h[0] + a) | 0, (h[1] + b) | 0, (h[2] + c) | 0, (h[3] + d) | 0, (h[4] + e) | 0, (h[5] + f) | 0, (h[6] + g) | 0, (h[7] + j) | 0];
  }
  /* Hash bytes, continuing from a state that has already taken "before" bytes. */
  function sha256(bytes, start, before) {
    var len = bytes.length, total = (len + 72) >> 6 << 6, buf = new Uint8Array(total), view = new DataView(buf.buffer), h = start || H0;
    buf.set(bytes); buf[len] = 128;
    view.setUint32(total - 4, ((before || 0) + len) * 8);
    for (var o = 0; o < total; o += 64) {
      var w = new Array(64);
      for (var i = 0; i < 16; i++) w[i] = view.getInt32(o + i * 4);
      h = compress(h, w);
    }
    return h;
  }
  function wordBytes(h) {
    var out = new Uint8Array(32), view = new DataView(out.buffer);
    for (var i = 0; i < 8; i++) view.setInt32(i * 4, h[i]);
    return out;
  }
  function pbkdf2(password, salt, iterations) {
    if (password.length > 64) password = wordBytes(sha256(password));
    var ipad = new Uint8Array(64), opad = new Uint8Array(64), i;
    for (i = 0; i < 64; i++) { ipad[i] = (password[i] || 0) ^ 0x36; opad[i] = (password[i] || 0) ^ 0x5c; }
    var w1 = new Array(64), w2 = new Array(64), view;
    view = new DataView(ipad.buffer); for (i = 0; i < 16; i++) w1[i] = view.getInt32(i * 4);
    view = new DataView(opad.buffer); for (i = 0; i < 16; i++) w2[i] = view.getInt32(i * 4);
    var inner = compress(H0, w1), outer = compress(H0, w2);
    var first = new Uint8Array(salt.length + 4); first.set(salt); first[salt.length + 3] = 1;
    var u = sha256(wordBytes(sha256(first, inner, 64)), outer, 64), t = u.slice();
    // Every later round hashes exactly 32 bytes, so the padding is fixed.
    var block = new Array(64);
    function round(state, words) {
      for (var k = 0; k < 8; k++) block[k] = words[k];
      block[8] = 0x80000000 | 0; for (k = 9; k < 15; k++) block[k] = 0; block[15] = 768;
      return compress(state, block);
    }
    for (var n = 1; n < iterations; n++) {
      u = round(outer, round(inner, u));
      for (i = 0; i < 8; i++) t[i] ^= u[i];
    }
    return wordBytes(t);
  }
  function safeEqual(a, b) {
    a = String(a || ''); b = String(b || '');
    if (a.length !== b.length) return false;
    var diff = 0;
    for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }

  /* ---------- profile, settings, learning defaults ---------- */
  function initials(name) {
    return clean(name, 60).split(/\s+/).filter(Boolean).slice(0, 2)
      .map(function (w) { return w[0].toUpperCase(); }).join('') || 'Ụ';
  }
  function defaultProfile(input) {
    input = input || {};
    var name = clean(input.name || input.displayName, 60);
    return {
      displayName: name,
      preferredName: clean(input.preferredName, 40) || name.split(/\s+/)[0] || '',
      language: LANGUAGES.indexOf(input.language) !== -1 ? input.language : 'english',
      homeName: clean(input.homeName, 60) || 'My Home',
      city: clean(input.city, 60),
      householdRole: clean(input.householdRole, 40) || 'Owner',
      avatarColor: clean(input.avatarColor, 20) || '#00d8ff',
      avatarInitials: initials(name)
    };
  }
  function defaultSettings(input) {
    input = input || {};
    return {
      language: LANGUAGES.indexOf(input.language) !== -1 ? input.language : 'english',
      voiceReplies: input.voiceReplies !== false,
      wakeWord: !!input.wakeWord,
      notifications: input.notifications !== false,
      quietHours: clean(input.quietHours, 20) || '22:00–06:00',
      temperatureUnit: input.temperatureUnit === 'F' ? 'F' : 'C',
      learningEnabled: !!input.learningEnabled,
      routineSuggestions: input.routineSuggestions !== false,
      personalization: input.personalization !== false
    };
  }
  function emptyLearning() {
    return { interactions: 0, languageCounts: {}, deviceCounts: {},
      sceneCounts: {}, hourCounts: {}, taughtPhrases: [], lastActiveAt: null };
  }
  function normalizeLearning(input) {
    var l = emptyLearning();
    if (!input) return l;
    l.interactions = +input.interactions || 0;
    ['languageCounts', 'deviceCounts', 'sceneCounts', 'hourCounts'].forEach(function (k) {
      if (input[k] && typeof input[k] === 'object') l[k] = clone(input[k]);
    });
    if (Array.isArray(input.taughtPhrases)) {
      l.taughtPhrases = input.taughtPhrases.slice(0, 50).map(function (p) {
        return { phrase: clean(p.phrase, 80), action: clean(p.action, 80),
          language: LANGUAGES.indexOf(p.language) !== -1 ? p.language : 'english' };
      }).filter(function (p) { return p.phrase && p.action; });
    }
    l.lastActiveAt = input.lastActiveAt || null;
    return l;
  }

  /* ---------- store & session ---------- */
  function createStore(input) {
    input = input || {};
    var store = { users: [], session: null };
    if (Array.isArray(input.users)) {
      store.users = input.users.filter(function (u) {
        return u && validEmail(u.email) && u.salt && u.passwordHash;
      }).map(function (u) {
        return { id: clean(u.id, 40), email: normalizeEmail(u.email),
          role: 'member', salt: clean(u.salt, 64),
          passwordHash: clean(u.passwordHash, 128),
          iterations: +u.iterations || DEFAULT_ITERATIONS,
          createdAt: u.createdAt || null, lastLoginAt: u.lastLoginAt || null,
          profile: defaultProfile(Object.assign({}, u.profile, {
            name: (u.profile && u.profile.displayName) || u.name })),
          settings: defaultSettings(u.settings),
          learning: normalizeLearning(u.learning) };
      });
    }
    if (input.session && (input.session.role === 'guest' || input.session.role === 'member')) {
      store.session = { role: input.session.role,
        userId: input.session.userId || null,
        startedAt: input.session.startedAt || null,
        expiresAt: input.session.role === 'guest' ? null : (input.session.expiresAt || null) };
    }
    return store;
  }
  function findUser(store, email) {
    var e = normalizeEmail(email);
    return store.users.filter(function (u) { return u.email === e; })[0] || null;
  }
  function sessionUser(store) {
    if (!store.session || store.session.role !== 'member') return null;
    return store.users.filter(function (u) { return u.id === store.session.userId; })[0] || null;
  }
  function sessionStatus(store, opts) {
    var now = nowMs(opts);
    if (!store.session) return { signedIn: false, role: null, expired: false };
    if (store.session.expiresAt && now >= store.session.expiresAt) {
      return { signedIn: false, role: store.session.role, expired: true,
        message: store.session.role === 'guest'
          ? 'Guest session ended. Sign in or start a new guest session.'
          : 'Session expired. Please sign in again.' };
    }
    var user = sessionUser(store);
    if (store.session.role === 'member' && !user) {
      return { signedIn: false, role: 'member', expired: true,
        message: 'Session expired. Please sign in again.' };
    }
    return { signedIn: true, role: store.session.role, expired: false,
      user: user ? publicUser(user) : null,
      expiresAt: store.session.expiresAt,
      msLeft: store.session.expiresAt ? store.session.expiresAt - now : null };
  }
  function publicUser(user) {
    if (!user) return null;
    return { id: user.id, email: user.email, role: 'member',
      createdAt: user.createdAt, lastLoginAt: user.lastLoginAt,
      profile: clone(user.profile), settings: clone(user.settings),
      learning: clone(user.learning) };
  }
  function can(store, capability, opts) {
    var st = sessionStatus(store, opts);
    if (!st.signedIn) return false;
    return CAPABILITIES[st.role].indexOf(capability) !== -1;
  }
  function gateMessage(capability) {
    return '' + (CAPABILITY_LABELS[capability] || capability) +
      ' is for registered Ụlọ members. Guest access is limited to basic features — ' +
      'create a free account in Profile to unlock full access.';
  }

  /* ---------- auth actions (async: hashing) ---------- */
  function register(store, input, opts) {
    opts = opts || {};
    var s = createStore(clone(store));
    var name = clean(input && input.name, 60);
    var email = normalizeEmail(input && input.email);
    if (name.length < 2) return Promise.resolve({ ok: false, store: s, message: 'Please enter your full name.' });
    if (!validEmail(email)) return Promise.resolve({ ok: false, store: s, message: 'Please enter a valid email address.' });
    var problem = passwordProblem(input && input.password);
    if (problem) return Promise.resolve({ ok: false, store: s, message: problem });
    if (findUser(s, email)) {
      return Promise.resolve({ ok: false, store: s,
        message: 'An account with this email already exists on this device. Sign in instead.' });
    }
    var salt = randomHex(16);
    var iterations = opts.iterations || DEFAULT_ITERATIONS;
    return hashPassword(input.password, salt, iterations).then(function (hash) {
      var now = nowMs(opts);
      var user = { id: 'user-' + randomHex(6), email: email, role: 'member',
        salt: salt, passwordHash: hash, iterations: iterations,
        createdAt: now, lastLoginAt: now,
        profile: defaultProfile({ name: name, language: input.language,
          homeName: input.homeName, city: input.city }),
        settings: defaultSettings({ language: input.language,
          learningEnabled: !!input.learningEnabled }),
        learning: emptyLearning() };
      s.users.push(user);
      s.session = { role: 'member', userId: user.id, startedAt: now,
        expiresAt: now + MEMBER_TTL_MS };
      return { ok: true, store: s, user: publicUser(user),
        message: 'Welcome to Ụlọ AI, ' + user.profile.preferredName +
          '! Your member account is ready (saved on this device for now).' };
    });
  }
  function login(store, input, opts) {
    opts = opts || {};
    var s = createStore(clone(store));
    var user = findUser(s, input && input.email);
    if (!user) {
      return Promise.resolve({ ok: false, store: s,
        message: 'No account with that email on this device. Create an account or continue as guest.' });
    }
    return hashPassword(input && input.password, user.salt, user.iterations)
      .then(function (hash) {
        if (!safeEqual(hash, user.passwordHash)) {
          return { ok: false, store: s, message: 'Incorrect email or password. Please try again.' };
        }
        var now = nowMs(opts);
        user.lastLoginAt = now;
        s.session = { role: 'member', userId: user.id, startedAt: now,
          expiresAt: now + MEMBER_TTL_MS };
        return { ok: true, store: s, user: publicUser(user),
          message: 'Welcome back, ' + user.profile.preferredName + '!' };
      });
  }
  function startGuest(store, opts) {
    var s = createStore(clone(store));
    var now = nowMs(opts);
    s.session = { role: 'guest', userId: null, startedAt: now,
      expiresAt: null };
    return { ok: true, store: s,
      message: 'Guest mode: limited features, no time limit. ' +
        'Create an account for full access, profile, settings and self-learning.' };
  }
  function logout(store) {
    var s = createStore(clone(store));
    var wasGuest = s.session && s.session.role === 'guest';
    s.session = null;
    return { ok: true, store: s,
      message: wasGuest ? 'Guest session ended. Nothing personal was kept.'
        : 'Signed out. Your profile and learning stay saved on this device.' };
  }
  function changePassword(store, input, opts) {
    opts = opts || {};
    var s = createStore(clone(store));
    var user = sessionUser(s);
    if (!user || !can(s, 'profile', opts)) {
      return Promise.resolve({ ok: false, store: s, message: gateMessage('profile') });
    }
    var problem = passwordProblem(input && input.newPassword);
    if (problem) return Promise.resolve({ ok: false, store: s, message: problem });
    return hashPassword(input && input.currentPassword, user.salt, user.iterations)
      .then(function (hash) {
        if (!safeEqual(hash, user.passwordHash)) {
          return { ok: false, store: s, message: 'Current password is incorrect.' };
        }
        var salt = randomHex(16);
        var iterations = opts.iterations || DEFAULT_ITERATIONS;
        return hashPassword(input.newPassword, salt, iterations).then(function (newHash) {
          user.salt = salt; user.passwordHash = newHash; user.iterations = iterations;
          return { ok: true, store: s, message: '🔐 Password updated.' };
        });
      });
  }
  function deleteAccount(store, input, opts) {
    var s = createStore(clone(store));
    var user = sessionUser(s);
    if (!user || !can(s, 'profile', opts)) {
      return Promise.resolve({ ok: false, store: s, message: gateMessage('profile') });
    }
    return hashPassword(input && input.password, user.salt, user.iterations)
      .then(function (hash) {
        if (!safeEqual(hash, user.passwordHash)) {
          return { ok: false, store: s, message: 'Password incorrect — account not deleted.' };
        }
        s.users = s.users.filter(function (u) { return u.id !== user.id; });
        s.session = null;
        return { ok: true, store: s,
          message: 'Account, profile and learning deleted from this device.' };
      });
  }

  /* ---------- profile & settings ---------- */
  function updateProfile(store, patch, opts) {
    var s = createStore(clone(store));
    var user = sessionUser(s);
    if (!user || !can(s, 'profile', opts)) return { ok: false, store: s, message: gateMessage('profile') };
    patch = patch || {};
    var merged = Object.assign({}, user.profile, patch);
    if (patch.displayName !== undefined && clean(patch.displayName, 60).length < 2) {
      return { ok: false, store: s, message: 'Display name is too short.' };
    }
    user.profile = defaultProfile(Object.assign({}, merged, { name: merged.displayName }));
    if (patch.language && LANGUAGES.indexOf(patch.language) !== -1) {
      user.settings.language = patch.language;
    }
    return { ok: true, store: s, user: publicUser(user), message: '✅ Profile saved.' };
  }
  function updateSettings(store, patch, opts) {
    var s = createStore(clone(store));
    var user = sessionUser(s);
    if (!user || !can(s, 'settings', opts)) return { ok: false, store: s, message: gateMessage('settings') };
    user.settings = defaultSettings(Object.assign({}, user.settings, patch || {}));
    if (patch && patch.language && LANGUAGES.indexOf(patch.language) !== -1) {
      user.profile.language = patch.language;
    }
    return { ok: true, store: s, user: publicUser(user), message: '✅ Settings saved.' };
  }

  /* ---------- self-learning, tied to the member profile ----------
     Opt-in only (settings.learningEnabled). Guests never learn. Learning
     records counts, not raw transcripts: languages used, devices/scenes
     touched, hours active, and phrases the member explicitly teaches. */
  function topKey(counts) {
    var best = null, bestN = 0;
    Object.keys(counts || {}).forEach(function (k) {
      if (counts[k] > bestN) { best = k; bestN = counts[k]; }
    });
    return best ? { key: best, count: bestN } : null;
  }
  function learningInsights(user) {
    if (!user) return null;
    var l = user.learning;
    var lang = topKey(l.languageCounts);
    var device = topKey(l.deviceCounts);
    var scene = topKey(l.sceneCounts);
    var hour = topKey(l.hourCounts);
    var suggestions = [];
    if (lang && lang.count >= 3 && lang.key !== user.profile.language) {
      suggestions.push('You mostly talk to Ụlọ in ' + lang.key +
        ' — make it your default language?');
    }
    if (device && device.count >= 3) {
      suggestions.push('You use ' + device.key + ' often — keep it in Favourites?');
    }
    if (scene && scene.count >= 2 && hour) {
      suggestions.push('You run “' + scene.key + '” around ' + hour.key +
        ':00 — turn it into a routine?');
    }
    return { interactions: l.interactions, topLanguage: lang,
      topDevice: device, topScene: scene, busiestHour: hour,
      taughtPhrases: l.taughtPhrases.length, suggestions: suggestions };
  }
  function recordInteraction(store, event, opts) {
    var s = createStore(clone(store));
    var user = sessionUser(s);
    if (!user || !can(s, 'learning', opts) || !user.settings.learningEnabled) {
      return { ok: false, store: s, learned: false,
        message: 'Learning is off or guest mode — nothing recorded.' };
    }
    event = event || {};
    var l = user.learning;
    l.interactions += 1;
    l.lastActiveAt = nowMs(opts);
    if (LANGUAGES.indexOf(event.language) !== -1) {
      l.languageCounts[event.language] = (l.languageCounts[event.language] || 0) + 1;
    }
    if (event.device) {
      var d = clean(event.device, 40);
      l.deviceCounts[d] = (l.deviceCounts[d] || 0) + 1;
    }
    if (event.scene) {
      var sc = clean(event.scene, 40);
      l.sceneCounts[sc] = (l.sceneCounts[sc] || 0) + 1;
    }
    var hour = event.hour !== undefined ? +event.hour : new Date(nowMs(opts)).getHours();
    if (hour >= 0 && hour <= 23) {
      l.hourCounts[String(hour)] = (l.hourCounts[String(hour)] || 0) + 1;
    }
    return { ok: true, store: s, learned: true, user: publicUser(user),
      insights: learningInsights(user) };
  }
  function teachPhrase(store, input, opts) {
    var s = createStore(clone(store));
    var user = sessionUser(s);
    if (!user || !can(s, 'learning', opts)) return { ok: false, store: s, message: gateMessage('learning') };
    var phrase = clean(input && input.phrase, 80);
    var action = clean(input && input.action, 80);
    if (!phrase || !action) {
      return { ok: false, store: s, message: 'Teach Ụlọ a phrase and what it should do.' };
    }
    user.learning.taughtPhrases = user.learning.taughtPhrases
      .filter(function (p) { return p.phrase.toLowerCase() !== phrase.toLowerCase(); });
    user.learning.taughtPhrases.unshift({ phrase: phrase, action: action,
      language: LANGUAGES.indexOf(input.language) !== -1 ? input.language : user.profile.language });
    user.learning.taughtPhrases = user.learning.taughtPhrases.slice(0, 50);
    return { ok: true, store: s, user: publicUser(user),
      message: '🧠 Learned: when you say “' + phrase + '”, Ụlọ will ' + action + '.' };
  }
  function forgetLearning(store, opts) {
    var s = createStore(clone(store));
    var user = sessionUser(s);
    if (!user || !can(s, 'learning', opts)) return { ok: false, store: s, message: gateMessage('learning') };
    user.learning = emptyLearning();
    return { ok: true, store: s, user: publicUser(user),
      message: '🧹 Everything Ụlọ learned about you on this device has been forgotten.' };
  }
  function personalGreeting(store, baseGreeting, opts) {
    var st = sessionStatus(store, opts);
    if (!st.signedIn) return baseGreeting;
    if (st.role === 'guest') return baseGreeting + ', Guest';
    var name = st.user.profile.preferredName;
    return name ? baseGreeting + ', ' + name : baseGreeting;
  }

  var api = {
    GUEST_TTL_MS: GUEST_TTL_MS, MEMBER_TTL_MS: MEMBER_TTL_MS,
    DEFAULT_ITERATIONS: DEFAULT_ITERATIONS, LANGUAGES: LANGUAGES,
    CAPABILITIES: CAPABILITIES, CAPABILITY_LABELS: CAPABILITY_LABELS,
    normalizeEmail: normalizeEmail, validEmail: validEmail,
    passwordProblem: passwordProblem, hashPassword: hashPassword,
    createStore: createStore, findUser: findUser, publicUser: publicUser,
    sessionStatus: sessionStatus, can: can, gateMessage: gateMessage,
    register: register, login: login, startGuest: startGuest, logout: logout,
    changePassword: changePassword, deleteAccount: deleteAccount,
    updateProfile: updateProfile, updateSettings: updateSettings,
    recordInteraction: recordInteraction, teachPhrase: teachPhrase,
    forgetLearning: forgetLearning, learningInsights: learningInsights,
    personalGreeting: personalGreeting, initials: initials
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.UloAccounts = api;
})(typeof window !== 'undefined' ? window : globalThis);

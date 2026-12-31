/* Accounts/profile/settings/learning tests.
   Run: node tests/accounts.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const A = require('../assets/js/accounts.js');
let n = 0;
function ok(cond, msg) { assert.ok(cond, msg); n++; }
function read(rel) { return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8'); }
const FAST = { iterations: 1000 };
const NOW = 1767000000000;

(async function main() {
  // Validation.
  ok(A.validEmail('Judah@Example.com'), 'email valid + normalized');
  ok(!A.validEmail('not-an-email'), 'email invalid rejected');
  ok(A.passwordProblem('short1'), 'short password rejected');
  ok(A.passwordProblem('onlyletters'), 'password needs a number');
  ok(!A.passwordProblem('ulo-home-2026'), 'good password accepted');

  // Register: salted PBKDF2 hash, never plaintext.
  let r = await A.register(A.createStore({}),
    { name: 'Judah Ike', email: 'Judah@Example.com', password: 'ulo-home-2026',
      language: 'pidgin', city: 'Awka', learningEnabled: true },
    Object.assign({ now: NOW }, FAST));
  ok(r.ok, 'register succeeds');
  let store = r.store;
  const stored = store.users[0];
  ok(stored.email === 'judah@example.com', 'email normalized');
  ok(stored.salt.length === 32 && stored.passwordHash.length === 64, 'salt + PBKDF2 hash stored');
  ok(!JSON.stringify(store).includes('ulo-home-2026'), 'plaintext password never stored');
  ok(!('passwordHash' in r.user) && !('salt' in r.user), 'public user hides hash/salt');
  ok(r.user.profile.avatarInitials === 'JI', 'avatar initials from name');
  ok(r.user.profile.language === 'pidgin' && r.user.settings.learningEnabled, 'profile/settings seeded');
  ok(A.sessionStatus(store, { now: NOW }).role === 'member', 'member session after register');
  ok(A.CAPABILITIES.member.every(c => A.can(store, c, { now: NOW })), 'member has full access');

  // Duplicate + weak registrations fail without corrupting the store.
  r = await A.register(store, { name: 'Copy Cat', email: 'judah@example.com', password: 'ulo-home-2026' }, FAST);
  ok(!r.ok && r.store.users.length === 1, 'duplicate email rejected');
  r = await A.register(store, { name: 'Weak Pass', email: 'weak@example.com', password: 'abc' }, FAST);
  ok(!r.ok && r.store.users.length === 1, 'weak password rejected');

  // Logout / login round-trip, wrong password rejected.
  store = A.logout(store).store;
  ok(!A.sessionStatus(store, { now: NOW }).signedIn, 'logout clears session');
  ok(!A.can(store, 'home_control', { now: NOW }), 'signed out can do nothing gated');
  r = await A.login(store, { email: 'judah@example.com', password: 'wrong-pass-1' }, { now: NOW });
  ok(!r.ok && !A.sessionStatus(r.store, { now: NOW }).signedIn, 'wrong password rejected');
  r = await A.login(store, { email: 'nobody@example.com', password: 'ulo-home-2026' }, { now: NOW });
  ok(!r.ok, 'unknown email rejected');
  r = await A.login(store, { email: 'JUDAH@example.com', password: 'ulo-home-2026' }, { now: NOW });
  ok(r.ok, 'login succeeds case-insensitively');
  store = r.store;

  // Profile + settings updates persist and sync language both ways.
  r = A.updateProfile(store, { preferredName: 'Judah', homeName: 'Ụlọ Judah',
    city: 'Awka, Anambra', language: 'igbo' }, { now: NOW });
  ok(r.ok && r.user.profile.homeName === 'Ụlọ Judah', 'profile update');
  ok(r.user.settings.language === 'igbo', 'profile language syncs to settings');
  store = r.store;
  r = A.updateSettings(store, { wakeWord: true, temperatureUnit: 'F', language: 'pidgin' }, { now: NOW });
  ok(r.ok && r.user.settings.wakeWord && r.user.profile.language === 'pidgin', 'settings update + sync');
  store = r.store;
  ok(A.personalGreeting(store, 'Welcome home', { now: NOW }) === 'Welcome home, Judah',
    'personal greeting uses preferred name');

  // Self-learning: opt-in member learns counts + taught phrases + insights.
  for (let i = 0; i < 3; i++) {
    r = A.recordInteraction(store, { language: 'igbo', device: 'fan', scene: 'good-night', hour: 22 }, { now: NOW });
    store = r.store;
  }
  ok(r.learned && r.user.learning.interactions === 3, 'interactions recorded when learning on');
  const insights = A.learningInsights(A.sessionStatus(store, { now: NOW }).user);
  ok(insights.topLanguage.key === 'igbo' && insights.topDevice.key === 'fan', 'learning insights derived');
  ok(insights.suggestions.length >= 2, 'routine/language suggestions generated');
  r = A.teachPhrase(store, { phrase: 'emechie ụlọ', action: 'lock up and arm Home', language: 'igbo' }, { now: NOW });
  ok(r.ok && r.user.learning.taughtPhrases[0].phrase === 'emechie ụlọ', 'taught phrase saved to profile');
  store = r.store;
  // Learning off = nothing recorded.
  store = A.updateSettings(store, { learningEnabled: false }, { now: NOW }).store;
  r = A.recordInteraction(store, { language: 'igbo', device: 'fan' }, { now: NOW });
  ok(!r.learned && r.store.users[0].learning.interactions === 3, 'learning off records nothing');
  store = A.updateSettings(r.store, { learningEnabled: true }, { now: NOW }).store;
  r = A.forgetLearning(store, { now: NOW });
  ok(r.ok && r.user.learning.interactions === 0 && !r.user.learning.taughtPhrases.length,
    'forget everything wipes learning');
  store = r.store;

  // Change password requires current password; old password stops working.
  r = await A.changePassword(store, { currentPassword: 'nope-nope-1', newPassword: 'new-home-2027' },
    Object.assign({ now: NOW }, FAST));
  ok(!r.ok, 'change password rejects wrong current');
  r = await A.changePassword(store, { currentPassword: 'ulo-home-2026', newPassword: 'new-home-2027' },
    Object.assign({ now: NOW }, FAST));
  ok(r.ok, 'change password succeeds');
  store = A.logout(r.store).store;
  ok(!(await A.login(store, { email: 'judah@example.com', password: 'ulo-home-2026' }, { now: NOW })).ok,
    'old password no longer works');
  store = (await A.login(store, { email: 'judah@example.com', password: 'new-home-2027' }, { now: NOW })).store;

  // Guest: limited features, NO time limit, never learns, no profile/settings.
  let g = A.startGuest(A.createStore({ users: store.users }), { now: NOW });
  ok(g.ok && A.sessionStatus(g.store, { now: NOW }).role === 'guest', 'guest session starts');
  ok(A.can(g.store, 'home_control', { now: NOW }) && A.can(g.store, 'ask', { now: NOW }),
    'guest gets basic home access');
  ['phone_pairing', 'personal_assistant', 'routines_create', 'alarm_control',
   'profile', 'settings', 'learning', 'reservations'].forEach(c => {
    ok(!A.can(g.store, c, { now: NOW }), 'guest blocked from ' + c);
  });
  ok(/registered Ụlọ members/.test(A.gateMessage('phone_pairing')), 'gate message explains member unlock');
  ok(!A.updateProfile(g.store, { displayName: 'Guest X' }, { now: NOW }).ok, 'guest has no profile');
  ok(!A.recordInteraction(g.store, { language: 'igbo' }, { now: NOW }).learned, 'guest never learns');
  ok(A.GUEST_TTL_MS === null && g.store.session.expiresAt === null, 'guest has no expiry');
  const muchLater = NOW + 365 * 24 * 60 * 60 * 1000;
  ok(A.sessionStatus(g.store, { now: muchLater }).signedIn, 'guest still signed in a year later (no time limit)');
  const legacy = A.createStore({ users: [], session: { role: 'guest', startedAt: NOW, expiresAt: NOW + 1000 } });
  ok(legacy.session.expiresAt === null && A.sessionStatus(legacy, { now: muchLater }).signedIn,
    'legacy 2-hour guest sessions migrate to no expiry');
  ok(A.personalGreeting(g.store, 'Welcome home', { now: NOW }) === 'Welcome home, Guest',
    'guest greeting');

  // Member session expiry + delete account.
  ok(A.sessionStatus(store, { now: NOW + A.MEMBER_TTL_MS + 1 }).expired, 'member session expires');
  r = await A.deleteAccount(store, { password: 'wrong-pass-1' }, { now: NOW });
  ok(!r.ok && r.store.users.length === 1, 'delete requires password');
  r = await A.deleteAccount(store, { password: 'new-home-2027' }, { now: NOW });
  ok(r.ok && !r.store.users.length && !r.store.session, 'delete account wipes user + session');

  // Corrupt/legacy storage is sanitized, hash-less users dropped.
  const dirty = A.createStore({ users: [{ email: 'bad' }, null, { email: 'a@b.co' }],
    session: { role: 'admin' } });
  ok(!dirty.users.length && !dirty.session, 'invalid stored users/session dropped');

  // Static wiring: app has Profile view, auth forms, gates, no plaintext note.
  const html = read('app.html'), app = read('assets/js/simple-app.js'),
    css = read('assets/css/app.css'), sw = read('sw.js'),
    docs = read('docs/ACCOUNTS_AND_PROFILE.md'), readme = read('README.md');
  ok(html.includes('id="view-profile"') && html.includes('data-view="profile"'), 'Profile view + nav');
  ok(html.includes('id="signupForm"') && html.includes('id="loginForm"') &&
     html.includes('id="guestBtn"'), 'signup/login/guest UI');
  ok(html.includes('type="password"') && html.includes('autocomplete="new-password"'),
    'password fields use proper autocomplete');
  ok(html.includes('assets/js/accounts.js'), 'accounts engine loaded');
  // Welcome-first professional entry: intro, then register/login/guest.
  ok(html.includes('id="onboarding"') && html.includes('Your home.') &&
     html.includes('Speaks your language') && html.includes('Built for NEPA reality'),
    'welcome introduction is the first screen');
  ok(html.includes('id="obSignupForm"') && html.includes('id="obLoginForm"') &&
     html.includes('id="obGuestBtn"') && html.includes('data-ob-tab="guest"'),
    'onboarding register/sign-in/guest');
  ok(html.includes('no time limit') && !/2 hours/.test(html), 'guest copy: no time limit, no 2-hour cap');
  ok(html.indexOf('id="onboarding"') < html.indexOf('id="appShell"'), 'welcome comes before the app shell');
  ok(app.includes('showOnboarding') && app.includes('auth-locked') && app.includes('enterApp'),
    'signed-out launches are gated to onboarding');
  ok(!/min left/.test(app) && !/GUEST_TTL_MS \+/.test(app), 'no guest countdown anywhere');
  ok(css.includes('.onboarding') && css.includes('.welcome-panel') && css.includes('.auth-shell'),
    'premium onboarding styling');
  ok(['login', 'signup', 'guest'].every(function (p) { return html.includes('data-ob-go="' + p + '"'); }) &&
     html.includes('id="obBack"'), 'phones: welcome page opens a page per form, with a way back');
  ok(css.includes('.sec-icon svg,.nav-icon svg{'), 'menu and security icons are styled');
  ok(app.includes('UloAccounts') && app.includes('ulo-accounts-v1'), 'app persists accounts locally');
  ok(app.includes("requireMember('phone_pairing')") &&
     app.includes("requireMember('routines_create')") &&
     app.includes("requireMember('alarm_control')"), 'member gates wired');
  ok(app.includes('recordLearning'), 'commands feed self-learning');
  ok(css.includes('.auth-card') && css.includes('.profile-head') &&
     css.includes('repeat(5,1fr)'), 'professional account styling + 5-tab nav');
  ok(sw.includes('accounts.js') && /ulo-ai-app-v18-local-hub/.test(sw), 'service worker caches accounts, v10');
  ok(/PBKDF2/.test(docs) && /never.*plaintext/i.test(docs) && /guest/i.test(docs),
    'docs explain hashing + guest limits');
  ok(/accounts/i.test(readme), 'README mentions accounts');

  console.log('accounts tests passed:', n);
})().catch(e => { console.error(e); process.exit(1); });

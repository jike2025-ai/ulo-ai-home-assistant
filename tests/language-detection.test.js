/* Auto language detection: the language of EACH utterance overrides the
   selected/default language for that reply, in both directions, without
   changing the saved default. Ambiguous utterances fall back to it. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { parseCommand, detectLanguage } = require('../assets/js/parser.js');

// [selectedDefault, utterance, expectedReplyLanguage]
const overrides = [
  // Selected Pidgin, speaks English -> English reply (and back again)
  ['pidgin', 'turn on the light', 'english'],
  ['pidgin', 'good evening', 'english'],
  ['english', 'abeg off light', 'pidgin'],
  ['english', 'how far', 'pidgin'],
  // Selected Igbo, speaks English / Pidgin / Yoruba / Hausa
  ['igbo', 'please turn off the fan', 'english'],
  ['igbo', 'NEPA don go', 'pidgin'],
  ['igbo', 'tan ìmọ́lẹ̀', 'yoruba'],
  ['igbo', 'kunna haske', 'hausa'],
  // Selected Yoruba, speaks Igbo / Hausa / English
  ['yoruba', 'gbanye ọkụ', 'igbo'],
  ['yoruba', 'sannu, bude kofa', 'hausa'],
  ['yoruba', 'check camera', 'english'],
  // Selected Hausa, speaks Yoruba / Igbo / Pidgin
  ['hausa', 'báwo ni', 'yoruba'],
  ['hausa', 'kedu ka ị mere', 'igbo'],
  ['hausa', 'who dey gate', 'pidgin'],
  // Selected English, speaks each Nigerian language
  ['english', 'mepee ụzọ', 'igbo'],
  ['english', 'ṣí ìlẹ̀kùn', 'yoruba'],
  ['english', 'barka da dare', 'hausa'],
  // No diacritics still detects
  ['english', 'gbanyuo oku', 'igbo'],
  ['pidgin', 'si ilekun', 'yoruba'],
  ['yoruba', 'kashe fan', 'hausa'],
];
for (const [preferred, q, expected] of overrides) {
  const p = parseCommand(q, { preferredLanguage: preferred });
  assert.strictEqual(p.language, expected,
    `selected=${preferred} "${q}" -> ${p.language}, expected ${expected}`);
  assert.strictEqual(p.detectedLanguage, expected, q + ' detectedLanguage');
  assert.strictEqual(p.languageSource, 'detected', q + ' source');
  assert.strictEqual(p.preferredLanguage, preferred, q + ' default untouched');
  console.log('ok', `selected=${preferred}`, JSON.stringify(q), '-> reply', p.language);
}

// Switching mid-conversation switches back and forth, utterance by utterance.
const sequence = [
  ['how far', 'pidgin'], ['good evening', 'english'], ['kedu', 'igbo'],
  ['báwo ni', 'yoruba'], ['sannu', 'hausa'], ['abeg off light', 'pidgin'],
];
for (const [q, expected] of sequence) {
  const p = parseCommand(q, { preferredLanguage: 'igbo' });
  assert.strictEqual(p.language, expected, `sequence "${q}" -> ${p.language}`);
}
console.log('ok mid-conversation switching');

// Ambiguous / shared words fall back to the selected default.
for (const preferred of ['igbo', 'yoruba', 'hausa', 'pidgin', 'english']) {
  for (const q of ['light', 'fan', 'open gate', 'tv']) {
    const p = parseCommand(q, { preferredLanguage: preferred });
    assert.strictEqual(p.language, preferred, `ambiguous "${q}" selected=${preferred}`);
    assert.strictEqual(p.languageSource, 'preferred', q + ' fallback source');
  }
}
console.log('ok ambiguous fallback to selected default');

// Household-taught phrases keep their taught language.
const learned = [{ phrase: 'oya na', intent: 'scene', scene: 'movie-night', language: 'pidgin' }];
let p = parseCommand('oya na', { learned, preferredLanguage: 'english' });
assert.strictEqual(p.language, 'pidgin');
assert.strictEqual(p.languageSource, 'learned');
console.log('ok taught phrase language');

// detectLanguage is exported for the bridge/app layers.
assert.strictEqual(detectLanguage('gbanye ọkụ', 'english').language, 'igbo');
assert.strictEqual(detectLanguage('turn on the light', 'pidgin').language, 'english');

// Both surfaces reply from the detected language, not the selected default,
// and neither rewrites the saved default on detection.
const root = path.join(__dirname, '..');
const simple = fs.readFileSync(path.join(root, 'assets/js/simple-app.js'), 'utf8');
const demo = fs.readFileSync(path.join(root, 'assets/js/app.js'), 'utf8');
assert(simple.includes('LANGS[p.language]'), 'simple-app uses detected language');
assert(simple.includes('sceneReply(p.scene, lang)'), 'simple-app scene reply detected');
assert(!/state\.lang\s*=\s*p\.language/.test(simple), 'simple-app default not rewritten');
assert(demo.includes('LANGS[p.language]'), 'demo uses detected language');
assert(demo.includes('applyScene(p.scene,lang)'), 'demo scene reply detected');
assert(!/profile\.language\s*=\s*p\.language/.test(demo), 'demo default not rewritten');
// Localized reply packs exist for all five languages on both surfaces.
for (const lang of ['igbo', 'yoruba', 'hausa', 'pidgin', 'english']) {
  assert(simple.includes(lang + ': { scene:'), 'simple-app reply pack ' + lang);
  assert(demo.includes(lang + ':{nepaGo:'), 'demo reply pack ' + lang);
}

console.log('All language-detection tests passed (' + overrides.length + ' override cases)');

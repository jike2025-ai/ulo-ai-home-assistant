/* Pidgin consistency: when Pidgin is selected, replies stay Pidgin all
   through — no drift into formal English (Philip Nuhu, LinkedIn, Dec 2026). */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const simple = fs.readFileSync(path.join(root, 'assets/js/simple-app.js'), 'utf8');
const demo = fs.readFileSync(path.join(root, 'assets/js/app.js'), 'utf8');

// 1. Pidgin language blocks must not contain formal-English reply strings.
function pidginBlock(src, marker) {
  const i = src.indexOf(marker);
  assert(i !== -1, 'pidgin block found: ' + marker);
  return src.slice(i, src.indexOf('english', i));
}
const forbidden = ['Sorry, I', 'Done ✅', 'Welcome home\'', 'Your house. Your language.',
  'Favourites', 'I did not understand', 'switched off', 'Please ', 'Thank you'];
for (const [name, block] of [['simple-app', pidginBlock(simple, 'pidgin:')],
                             ['demo', pidginBlock(demo, 'pidgin:{')]]) {
  for (const f of forbidden)
    assert(!block.includes(f), `${name} pidgin block drifts: "${f}"`);
  // Pidgin markers must be present through the block, not just the greeting.
  for (const m of ['dey', 'don', 'wetin', 'abeg'])
    assert(block.toLowerCase().includes(m), `${name} pidgin block missing marker ${m}`);
}

// 2. Every user-facing reply path in simple-app has a Pidgin variant via t()
//    or an explicit pidgin branch — no bare formal-English say() strings.
const sayStrings = [...simple.matchAll(/say\('([^']+)'\)/g)].map(m => m[1]);
const bare = sayStrings.filter(s => !/dey|don|wetin|abeg|wahala|kamera/i.test(s));
assert.deepStrictEqual(bare, [], 'bare non-Pidgin say() strings: ' + bare.join(' | '));

// 3. Feedback is voluntary + local-only counter present in both surfaces.
for (const f of ['app.html', 'index.html']) {
  const html = fs.readFileSync(path.join(root, f), 'utf8');
  assert(html.includes('template=feedback.yml'), f + ' feedback link');
  assert(html.includes('template=language-phrase.yml'), f + ' phrase link');
  assert(/No tracking/i.test(html), f + ' no-tracking note');
}
assert(simple.includes("ulo-try-count") && demo.includes("ulo-try-count"), 'local try counter');
assert(!/google-analytics|gtag|plausible|mixpanel|hotjar/i.test(simple + demo), 'no invasive analytics');

console.log('All Pidgin consistency tests passed');

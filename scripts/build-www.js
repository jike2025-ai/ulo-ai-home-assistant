// Copies only the app (not docs or tests) into www/ for the phone build.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
for (const item of ['assets', 'manifest.webmanifest', 'sw.js']) {
  fs.cpSync(path.join(root, item), path.join(out, item), { recursive: true });
}
fs.copyFileSync(path.join(root, 'app.html'), path.join(out, 'index.html'));
fs.copyFileSync(path.join(root, 'app.html'), path.join(out, 'app.html'));
console.log('www/ ready');

// Adds camera and microphone permissions for gestures and clap detection.
const fs = require('fs');
const file = 'android/app/src/main/AndroidManifest.xml';
let xml = fs.readFileSync(file, 'utf8');
const wanted = ['CAMERA', 'RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS']
  .filter((p) => !xml.includes('android.permission.' + p))
  .map((p) => `    <uses-permission android:name="android.permission.${p}" />\n`).join('');
fs.writeFileSync(file, xml.replace('</manifest>', wanted + '</manifest>'));

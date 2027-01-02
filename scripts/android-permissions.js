// Adds camera and microphone permissions for gestures and clap detection.
const fs = require('fs');
const file = 'android/app/src/main/AndroidManifest.xml';
let xml = fs.readFileSync(file, 'utf8');
const wanted = ['CAMERA', 'RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS']
  .filter((p) => !xml.includes('android.permission.' + p))
  .map((p) => `    <uses-permission android:name="android.permission.${p}" />\n`).join('');
xml = xml.replace('</manifest>', wanted + '</manifest>');
// The home server and devices speak plain http inside the house.
if (!xml.includes('usesCleartextTraffic')) xml = xml.replace('<application', '<application\n        android:usesCleartextTraffic="true"');
fs.writeFileSync(file, xml);
// Android 17 (API 37) blocks the home network unless the app asks at run time.
// Targeting 36 keeps that access; raise it once the app requests the permission.
const vars = 'android/variables.gradle';
const gradle = fs.readFileSync(vars, 'utf8').replace(/targetSdkVersion = \d+/, 'targetSdkVersion = 36');
if (!gradle.includes('targetSdkVersion = 36')) throw new Error('targetSdkVersion not set');
fs.writeFileSync(vars, gradle);

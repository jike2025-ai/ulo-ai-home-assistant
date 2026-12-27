# Routines & Smart TV

Ụlọ AI adopts the useful Alexa / Echo Dot / Echo Show routine model —
triggers, conditions and multi-step actions — rebuilt for Nigerian homes.
Browser/demo execution is **simulated**; real control arrives with the
Ụlọ Bridge. We do not claim otherwise.

## Routine triggers
Manual tap · voice phrase · time + days · sunrise/sunset · device state ·
motion/door · arrival/departure · NEPA return/out · generator · gesture ·
clap/snap · tap patterns · camera person · temperature/humidity (Bridge).

## Routine actions
Devices · scenes · TV · announcements · reminders · timers · alarm clock ·
music/radio · camera watch · arm Home/Away · notifications · delays ·
power mode (NEPA/inverter/generator). Routines can be created in the app,
test-run, enabled/disabled, duplicated (engine) and viewed in history;
they persist locally on the device. Learning/suggestions stay opt-in and
local (see LEARNING_AND_PRIVACY.md).

## Nigerian default routines
NEPA Don Come · NEPA Don Go inverter saver (AC/pump off) · Generator Mode
(fuel reminder) · Welcome Home · Good Night · Movie Night · Morning
Briefing 06:30 · Prayer/Study Time (TV mute + timer) · School/Work
Departure · Water Pump Reminder · Security Away · Sunset Lights ·
Gate Motion Light · Double-Clap Welcome.

## Safety
Routines, gestures, sounds, taps and TV commands can **never** unlock a
gate/door or disarm the alarm. Those always need explicit authenticated
app confirmation. Unsafe routine actions are blocked in the engine and
covered by tests.

## Smart TV control
Commands: power, volume up/down/set, mute, channel up/down/set, input
(HDMI 1–4), navigation/back/home/menu, play/pause, open apps (Netflix,
Prime Video, YouTube, Showmax, DStv, GOtv, Apple TV, Disney+, Spotify),
save/open favourites, picture/sound modes where supported.
Voice: “open Netflix”, “volume up”, “channel 5”, “HDMI 2”, “pause TV”.

### How the Bridge will connect (honest capability by profile)
| Profile | Transport | Apps? |
|---|---|---|
| Any TV with remote | IR learn/blast | No direct launch — navigation only |
| HDMI-CEC | Bridge HDMI-CEC | Limited |
| Android TV / Google TV | Network control | Yes |
| Samsung (Tizen) | Network API | Yes |
| LG (webOS) | Network API + pointer | Yes |
| Matter TV/streamer | Matter | Where supported |
| Generic smart TV | Network (limited) | No |

Unsupported TVs are never presented as fully controllable; a streaming
stick (Android TV) is the upgrade path for app launching.

## Tests
`node tests/routines.test.js` — triggers, conditions, safety blocking,
TV profiles/commands and parser voice commands.

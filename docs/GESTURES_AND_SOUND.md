# Gestures, sound keywords & taps — control Ụlọ without talking

Judah's ask: built-in hand gestures, sound gestures/keywords and taps,
integrated into Ụlọ AI. Implemented in `assets/js/gestures.js` (pure logic,
Node-tested) and wired into the simple app's **Ask Ụlọ** view.

## What works now (browser demo / PWA)

| Input | How | Action |
|---|---|---|
| 🖐️ Open palm | simulated pose button; pose classifier ready for a hand tracker | parlour light |
| ✊ Fist | simulated / classifier | good-night scene |
| 👍 Thumbs up | simulated / classifier | welcome-home scene |
| ✌️ Peace | simulated / classifier | movie-night scene |
| ☝️ Point | simulated / classifier | open Camera view |
| 👋 Wave, ⬅️➡️⬆️⬇️ swipes | **real camera motion** (opt-in) or simulated | greeting / fan / TV / AC / good night |
| 👏 Clap, 👏👏 double clap | **real mic** (opt-in) or simulated | light / welcome home |
| 🫰 Snap, double snap | real mic (opt-in) or simulated | fan / movie night |
| 👆 Tap, double, triple, long-press | tap pad in the app | light / fan / movie / good night |
| 🎙️ “Ụlọ …” / “hey Ụlọ …” / “oya Ụlọ …” | wake keyword (opt-in listening) then command | any voice command, any of the 5 languages |

## How each piece works

- **Hand pose** — `classifyHandGesture()` reads 21 hand landmarks
  (MediaPipe-style order) and recognises open palm, fist, thumbs-up, peace
  and point from finger extension. The browser demo has no bundled hand
  model (no third-party CDN, works offline), so poses are simulated with
  buttons there; the same classifier plugs into the Bridge camera's
  on-device hand tracker in Phase 2.2.
- **Camera motion gestures (real)** — with explicit opt-in, the front
  camera feed is frame-differenced locally at low resolution; the movement
  centroid's path is classified as wave / swipe left/right/up/down. No
  video is recorded, stored or uploaded; stopping releases the camera.
- **Sound gestures (real)** — with explicit opt-in, the mic level and
  spectral centroid are sampled locally; short loud bursts are classified
  as clap (broadband) or snap (shorter, higher-pitched), two within 700 ms
  as double. Raw audio is never recorded or sent anywhere.
- **Wake keyword** — opt-in speech recognition listens for “Ụlọ” (also
  “hey/oya/ok Ụlọ”, “Ụlọ AI”, diacritic-insensitive); the rest of the
  sentence runs as a normal command, with per-utterance language
  auto-detection as before. Wake alone answers “I dey hear you” style
  prompt in the selected language.
- **Taps** — tap pad recognises single/double/triple tap (450 ms window)
  and long-press (≥550 ms). Same recogniser will serve a Bridge touch
  panel / wall switch later.

## Privacy & safety rules (non-negotiable)

- Camera and mic are **off by default**; each starts only from its own
  clearly-labelled button tap, shows a live status, and stops from the
  same button. Browser permission prompts still apply.
- Analysis is **local and in-memory only**: no recording, no storage, no
  upload, no analytics. This matches `docs/LEARNING_AND_PRIVACY.md`.
- **Gestures, sounds and taps can never open the gate, unlock a door or
  disarm the alarm.** Those always need explicit app confirmation — a
  clap from the TV or a child waving must not open your house. Enforced in
  the action map and asserted in `tests/gestures.test.js`.
- False positives are expected in a noisy house, so actions are limited to
  lights/fan/TV/AC/scenes and every action is announced in chat where it
  can be undone by voice or tap.

## Roadmap

- Phase 2.2 Bridge: on-device hand-pose model on the gate/room camera,
  trained clap/snap/wake-word models for Nigerian homes, per-person
  gesture profiles, teach-your-own gesture/sound like taught phrases.
- Store app: native tap/haptic patterns, background wake word with OS
  permission, accessibility switch control.

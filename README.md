<p align="center">
  <img src="assets/ulo-ai-logo.svg" alt="Ụlọ AI logo — © Cybertechx Engineering Enterprises / Judah Ike. All rights reserved." width="300">
</p>

<h1 align="center">Ụlọ AI 🏠🇳🇬</h1>

<p align="center"><em>Deep navy · cyan → violet · warm amber voice-wave · African geometric texture — see <a href="docs/BRAND.md">Brand Guide</a></em></p>

![Status](https://img.shields.io/badge/status-Phase%201.5%20prototype-orange)
![Languages](https://img.shields.io/badge/languages-Igbo%20%C2%B7%20Yoruba%20%C2%B7%20Hausa%20%C2%B7%20Pidgin-green)
![Collaborators](https://img.shields.io/badge/collaborators-welcome-blue)
![License](https://img.shields.io/badge/license-Proprietary%20%C2%A9%20Cybertechx-lightgrey)

**AI home assistant + smart-home bond bridge for Nigerian homes — in Igbo,
Yoruba, Hausa, Pidgin and Nigerian English.**
*Ụlọ* means house/home in Igbo. Working name — may change before launch.

> Status: **Phase 1.5 prototype (small-small) — public, collaborators welcome.** The web app runs, every
> household member picks their own language, and Ụlọ can be taught phrases
> and (opt-in) learn routines. Devices are **simulated** unless you link them
> through the home server (Shelly and Tasmota so far, not yet tried on real
> hardware). We do not claim otherwise.

## Why
Alexa and Google Home don't understand Igbo, Yoruba, Hausa or Pidgin, and
don't know NEPA, inverter changeover, generator fuel or prepaid meter.
Ụlọ AI does — in the language and mannerisms of a Nigerian home, learning
each person (with permission) the way a good house help learns the house.

## Install it on a phone
- **Any phone, today:** open the app link below. On Android tap **Install**; on iPhone tap **Share → Add to Home Screen**. It opens offline.
- **Android APK:** GitHub → **Actions** → *Test and build Android app* → latest run → download `ulo-ai-android-apk`. This is a debug build for testing, not a Play Store release. Voice input and wake word do not work inside the APK yet.
- **Selling Ụlọ Plus:** set the price and checkout link in `assets/js/config.js`. Nothing is charged until you do.

## Control real devices without the internet
Run the Ụlọ home server on a computer or Raspberry Pi in the house
(`node server/home-server.js`), then pair the app under **Settings → Home
server**. It switches Shelly and Tasmota devices over your own Wi-Fi. Setup,
supported devices and limits: [Home server](docs/LOCAL_SERVER.md).

## Try it

**📱 Simple app (installable PWA): https://jike2025-ai.github.io/ulo-ai-home-assistant/app.html**

Home · Rooms · Camera · Ask Ụlọ · Profile — big tiles, language selector on top,
welcome-first register/sign-in, feature-limited guest mode (no time limit), user profile, settings and
opt-in self-learning tied to your account (local-first simulation; see
[Accounts & Profile](docs/ACCOUNTS_AND_PROFILE.md)),
simulated gate camera with arm/disarm and intruder alert. Add it to your
home screen; Play Store / App Store builds come later via Capacitor
(see [Architecture V2](docs/ARCHITECTURE_V2.md)).

**▶ Full demo page: https://jike2025-ai.github.io/ulo-ai-home-assistant/**

Pick Igbo, Yorùbá, Hausa, Pidgin or English and try the commands below. Devices in the demo are simulated; real control comes with the Ụlọ Bridge hardware.
```bash
cd ulo-ai-home-assistant
python3 -m http.server 8000   # then open http://localhost:8000
node tests/parser.test.js     # parser tests, 5 languages
node tests/language-detection.test.js  # per-utterance auto-detection
node tests/gestures.test.js   # gestures, clap/snap, taps, wake word
node tests/routines.test.js   # routines + smart-TV control
node tests/personal-assistant.test.js  # phone pairing, calls, home monitoring
node tests/accounts.test.js   # signup/login/guest, profile, settings, learning
```
Try: `gbanye ọkụ` • `tan ìmọ́lẹ̀` • `kunna haske` • `put on light` •
`mepee ụzọ` • `ṣí ìlẹ̀kùn` • `bude kofa` • `NEPA don go` • `ụra ọma` •
`o dáàrọ̀` • `sai da safe`

## What's inside
- **5 languages, auto-detected per utterance**: Igbo / Yorùbá / Hausa /
  Pidgin / English — speak any of them and Ụlọ replies in that same
  language, overriding your selected default for that reply (switch
  language mid-conversation and the reply switches too). Selector sets
  the UI/default only; localized greetings/replies/examples,
  speech-language hints (ig-NG / yo-NG / ha-NG / en-NG), diacritics
  optional, code-switching OK
- **Gestures, sound & taps**: hand poses (open palm/fist/thumbs-up/peace/
  point), real opt-in camera wave/swipe gestures, clap/snap + double
  clap/snap via opt-in mic, tap/double/triple/long-press pad, and the
  “Ụlọ …” wake keyword — all local-only, nothing recorded, and never
  able to open the gate or disarm the alarm (docs/GESTURES_AND_SOUND.md)
- **Routines (Alexa-style, Nigerian-first)**: time/voice/NEPA/generator/
  arrival/departure/motion/gesture/clap triggers → multi-step actions
  (devices, scenes, TV, announcements, reminders, timers, music/radio,
  camera, arm, notifications). Defaults: NEPA Don Come/Go inverter saver,
  Generator, Welcome Home, Good Night, Movie Night, Morning Briefing,
  Prayer/Study, School/Work Departure, Water Pump, Security Away —
  create/test-run in the app, history kept locally
  (docs/ROUTINES_AND_TV.md)
- **Smart TV control**: power, volume, mute, channel, HDMI input,
  navigation, play/pause, Netflix/Prime Video/YouTube/Showmax/DStv,
  favourites, picture/sound — simulated now; real via Bridge IR
  learn/blast, HDMI-CEC, Android/Google TV, Samsung, LG and Matter
  where supported (capability honestly labelled per TV type)
- **Personal assistant (phone pairing)**: pair your phone by
  Bluetooth/Wi-Fi/app (simulated) and allow only what you choose —
  contacts, calendar, tasks, incoming calls, message replies,
  reservations, home monitoring (all opt-in, off by default, cleared on
  unpair). “Nkechi is calling you — pick the call, reply that you are
  busy, or call back in 10 minutes?” Calendar + tasks briefing,
  reservation requests (only “booked” after provider confirmation), and
  whole-home alerts: cooking temperature/unattended stove, shower left
  running, smoke, leak, fridge, water tank — Ụlọ asks before switching
  anything off (docs/PERSONAL_ASSISTANT.md)
- **Teach Ụlọ**: your phrase → action/device/scene; taught phrases win
- **Opt-in learning**: activity log + routine suggestions ("you usually fan
  on around 22:00"), local-only storage, forget/clear controls — no covert
  recording (docs/LEARNING_AND_PRIVACY.md)
- Simulated rooms/devices, Naija scenes (NEPA don go/come, generator,
  movie night, good night in every language, welcome home)
- Home server (`server/`): real local control of linked devices, no cloud
- Energy panel: NEPA / inverter battery / generator fuel / prepaid balance,
  load-shedding in inverter mode
- Bond-bridge panel: RF 315/433MHz, IR, Zigbee, Matter/Thread, Wi-Fi, BLE
  + simulated learn/clone-remote flow
- Integrations architecture: Alexa, Google Home, Apple Home, Tuya/Smart Life,
  Sonoff/eWeLink, Broadlink, Home Assistant, MQTT (docs/INTEGRATIONS.md)

## Architecture
```mermaid
flowchart LR
  U[Household: Igbo/Yoruba/Hausa/Pidgin/English] --> APP[Ụlọ App<br/>web → mobile]
  APP --> NLU[NLU: intents + taught phrases<br/>seed rules → trained models]
  NLU --> CORE[Ụlọ Core<br/>scenes, energy, routines, safety]
  CORE --> LEARN[Local learning<br/>opt-in, on-device]
  CORE --> BRIDGE[Ụlọ Bond Bridge<br/>Raspberry Pi + ESP32 nodes]
  BRIDGE --> RF[RF 433 + IR clone]
  BRIDGE --> ZB[Zigbee / Matter / Thread]
  BRIDGE --> WIFI[Wi-Fi / BLE devices]
  CORE --> CLOUD[Adapters: Alexa, Google,<br/>Tuya, eWeLink, HA, MQTT]
  CORE --> ENERGY[NEPA / inverter /<br/>generator / prepaid]
```

## Roadmap to MVP
**Full plan: [docs/MVP_ROADMAP.md](docs/MVP_ROADMAP.md)** — every phase,
who does what, cost buckets, and the exact “done when” criteria.

Ụlọ AI will be a **real downloadable phone app (Google Play + Apple App
Store)**, not only a web interface; the web demo/PWA is our testing
ground. Open source is a possible later decision after MVP — for now the
project is proprietary © Cybertechx (public for collaborators).

1. **Phase 1 ✅:** web prototype, simulated home
2. **Phase 1.5 ✅:** Igbo/Yoruba/Hausa/Pidgin/English per person,
   teach-a-phrase, opt-in learning, brand protected
3. **Phase 2.0 ✅:** simple app UI (Home/Rooms/Camera/Ask Ụlọ),
   simulated camera + alarm, Architecture V2
4. **Phase 2.1 ⏭️ next:** Ụlọ Bridge hardware v1 (Pi + ESP32, RF/IR
   learn/clone, MQTT) — real fan/TV/AC control; shopping list in
   docs/HARDWARE_BRIDGE.md
5. **Phase 2.2:** Zigbee real devices, RTSP/ONVIF camera link,
   person/intruder snapshot alerts, NEPA/inverter awareness
6. **Phase 2.3:** Capacitor Play/App Store beta, accounts, secure
   remote access, Awka pilot homes
7. **Phase 3.0 🎯 MVP launch:** Bridge + store app + 5-language core
   commands + camera alerts, pilot-proven — see the MVP checklist in
   docs/MVP_ROADMAP.md

## 🤝 Collaborate with us
This repo is public and **collaborators are welcome** — especially native
Igbo, Yoruba, Hausa and Pidgin speakers, plus embedded/IoT and app
developers. Start with [CONTRIBUTING.md](CONTRIBUTING.md) (fork → branch →
PR; language phrases need native-speaker review) and our
[Code of Conduct](CODE_OF_CONDUCT.md). Use the issue templates for
language phrases, bugs and ideas. Trusted regular contributors may be
invited as collaborators by the owner via **Settings → Collaborators**.

> **Licence note:** Ụlọ AI is currently **proprietary © Cybertechx
> Engineering Enterprises** (see [LICENSE](LICENSE)) — public for
> collaboration on this project, not yet open source. Contributors: please
> read the licence section in CONTRIBUTING.md before submitting. If the
> owner chooses an open-source licence later, it will be announced here.

## Docs
- [Personal assistant](docs/PERSONAL_ASSISTANT.md) • [Routines & smart TV](docs/ROUTINES_AND_TV.md) • [Gestures, sound & taps](docs/GESTURES_AND_SOUND.md) • [Languages](docs/LANGUAGES.md) • [Learning & privacy](docs/LEARNING_AND_PRIVACY.md)
- [Architecture V2 — app, bridge hub, cameras & alarm](docs/ARCHITECTURE_V2.md) • [Architecture](docs/ARCHITECTURE.md) • [Integrations](docs/INTEGRATIONS.md)
- [MVP Roadmap — phases to a real Play/App Store product](docs/MVP_ROADMAP.md)
- [Hardware bridge + shopping list](docs/HARDWARE_BRIDGE.md)
- [Brand guide](docs/BRAND.md) • [Trademark & brand ownership](TRADEMARK.md)

<p align="center">
  <img src="assets/ulo-ai-launch-poster.svg" alt="Ụlọ AI launch poster — © Cybertechx Engineering Enterprises / Judah Ike. All rights reserved." width="560">
</p>

> **Brand ownership:** The Ụlọ AI name, logo and brand assets are
> **© 2026 Cybertechx Engineering Enterprises / Judah Ike — all rights
> reserved.** Nobody may use, copy or redistribute the logo/brand except
> the owner (or with the owner's prior written permission). See
> [TRADEMARK.md](TRADEMARK.md) and [docs/BRAND.md](docs/BRAND.md).
> Trademark registration has not yet been filed — do not use ®.

© 2026 Cybertechx Engineering Enterprises / Judah Ike. All rights reserved.

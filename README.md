# Ụlọ AI 🏠🇳🇬

**AI home assistant + smart-home bond bridge for Nigerian homes — in Igbo,
Yoruba, Hausa, Pidgin and Nigerian English.**
*Ụlọ* means house/home in Igbo. Working name — may change before launch.

> Status: **Phase 1.5 prototype (small-small).** The web app runs, every
> household member picks their own language, and Ụlọ can be taught phrases
> and (opt-in) learn routines. Devices are **simulated**; real control
> arrives with the Ụlọ Bridge hardware. We do not claim otherwise.

## Why
Alexa and Google Home don't understand Igbo, Yoruba, Hausa or Pidgin, and
don't know NEPA, inverter changeover, generator fuel or prepaid meter.
Ụlọ AI does — in the language and mannerisms of a Nigerian home, learning
each person (with permission) the way a good house help learns the house.

## Try it
```bash
cd ulo-ai-home-assistant
python3 -m http.server 8000   # then open http://localhost:8000
node tests/parser.test.js     # 33 parser tests, 5 languages
```
Try: `gbanye ọkụ` • `tan ìmọ́lẹ̀` • `kunna haske` • `put on light` •
`mepee ụzọ` • `ṣí ìlẹ̀kùn` • `bude kofa` • `NEPA don go` • `ụra ọma` •
`o dáàrọ̀` • `sai da safe`

## What's inside
- **5 languages, per person**: Igbo / Yorùbá / Hausa / Pidgin / English
  selector, localized greetings/replies/examples, speech-language hints
  (ig-NG / yo-NG / ha-NG / en-NG), diacritics optional, code-switching OK
- **Teach Ụlọ**: your phrase → action/device/scene; taught phrases win
- **Opt-in learning**: activity log + routine suggestions ("you usually fan
  on around 22:00"), local-only storage, forget/clear controls — no covert
  recording (docs/LEARNING_AND_PRIVACY.md)
- Simulated rooms/devices, Naija scenes (NEPA don go/come, generator,
  movie night, good night in every language, welcome home)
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

## Roadmap
1. **Phase 1–1.5 (this repo):** web prototype, 5-language parser, teach &
   opt-in routine learning, simulated home
2. **Phase 2:** Ụlọ Bridge hardware v1 — exact shopping list in
   docs/HARDWARE_BRIDGE.md (Pi + ESP32 + RF/IR + Zigbee coordinator)
3. **Phase 3:** mobile app (Android first), accounts, multi-home, alerts
4. **Phase 4:** consented speech data per language, fine-tuned ASR/TTS,
   culture/mannerism packs (docs/LANGUAGES.md)
5. **Phase 5:** Alexa Skill + Google Home action, Matter bridge path,
   public launch / app stores — only when Judah says so

## Docs
- [Languages](docs/LANGUAGES.md) • [Learning & privacy](docs/LEARNING_AND_PRIVACY.md)
- [Architecture](docs/ARCHITECTURE.md) • [Integrations](docs/INTEGRATIONS.md)
- [Hardware bridge + shopping list](docs/HARDWARE_BRIDGE.md)

© 2026 Cybertechx Engineering Enterprises. All rights reserved.

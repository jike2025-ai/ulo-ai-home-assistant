# Ụlọ AI 🏠🇳🇬

**Igbo-first AI home assistant + smart-home bond bridge, built for Nigerian homes.**
*Ụlọ* means house/home in Igbo. Working name — may change before launch.

> Status: **Phase 1 prototype (small-small).** The web app runs and understands
> Igbo / Nigerian English / Pidgin commands, but devices are **simulated**.
> Real control arrives with the Ụlọ Bridge hardware. We do not claim otherwise.

## Why
Alexa and Google Home don't understand Igbo, don't know NEPA, inverter
changeover, generator fuel, prepaid meter or "light don go". Ụlọ AI does —
in the language and rhythm of a Nigerian home. Yoruba and Hausa follow.

## Try it
```bash
cd ulo-ai-home-assistant
python3 -m http.server 8000   # then open http://localhost:8000
node tests/parser.test.js     # parser tests
```
Try: `gbanye ọkụ` • `gbanyụọ fan` • `mepee ụzọ` • `kedu ka ị mere` •
`NEPA don go` • `how far, put on TV` • `ụra ọma`

## What's inside
- Voice (Web Speech API, en-NG where available) + text command parser
  (`assets/js/parser.js`, tested) — Igbo, Pidgin, Nigerian English
- Simulated rooms/devices, Naija scenes (NEPA don go/come, generator,
  movie night, ụra ọma, welcome home)
- Energy panel: NEPA / inverter battery / generator fuel / prepaid balance,
  with load-shedding logic in inverter mode
- Bond-bridge panel: RF 315/433MHz, IR, Zigbee, Matter/Thread, Wi-Fi, BLE
  + simulated learn/clone-remote flow
- Integrations architecture: Alexa, Google Home, Apple Home, Tuya/Smart Life,
  Sonoff/eWeLink, Broadlink, Home Assistant, MQTT (see docs/INTEGRATIONS.md)

## Architecture
```mermaid
flowchart LR
  U[User: Igbo / Pidgin / English voice+text] --> APP[Ụlọ App<br/>web → mobile]
  APP --> NLU[NLU: intents<br/>seed rules → trained model]
  NLU --> CORE[Ụlọ Core<br/>scenes, energy logic, safety]
  CORE --> BRIDGE[Ụlọ Bond Bridge<br/>ESP32 / Raspberry Pi]
  BRIDGE --> RF[RF 433 + IR clone]
  BRIDGE --> ZB[Zigbee / Matter / Thread]
  BRIDGE --> WIFI[Wi-Fi / BLE devices]
  CORE --> CLOUD[Adapters: Alexa, Google,<br/>Tuya, eWeLink, HA, MQTT]
  CORE --> ENERGY[NEPA / inverter /<br/>generator / prepaid]
```

## Roadmap
1. **Phase 1 (this repo):** web prototype, Igbo/Pidgin parser, simulated home
2. **Phase 2:** Ụlọ Bridge hardware v1 — ESP32/Raspberry Pi, RF433 + IR
   blaster/receiver, Zigbee coordinator, local MQTT (docs/HARDWARE_BRIDGE.md)
3. **Phase 3:** mobile app (Android first), accounts, multi-home, alerts
4. **Phase 4:** Igbo speech data collection **with consent**, fine-tuned
   ASR/TTS, then Yoruba + Hausa (docs/IGBO_LANGUAGE.md)
5. **Phase 5:** Alexa Skill + Google Home action, Matter bridge certification
   path, public launch / app stores

## Docs
- [Architecture](docs/ARCHITECTURE.md) • [Igbo language](docs/IGBO_LANGUAGE.md)
- [Integrations](docs/INTEGRATIONS.md) • [Hardware bridge](docs/HARDWARE_BRIDGE.md)

© 2026 Cybertechx Engineering Enterprises. All rights reserved.

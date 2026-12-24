# Ụlọ AI — Roadmap to MVP

> **Decision (23 Dec 2026, Judah):** Ụlọ AI will be a **real phone app**
> people download from the **Google Play Store and Apple App Store** — not
> only a web interface. The web demo/PWA we have today is our workshop and
> testing ground; the product people install is the phone app, talking to
> the **Ụlọ Bridge** hardware inside their home.
>
> **Open source:** not now. The project stays **proprietary © Cybertechx
> Engineering Enterprises / Judah Ike** while we build the MVP (public repo
> for collaborators, brand/logo protected — see [TRADEMARK.md](../TRADEMARK.md)).
> After MVP, Judah may choose to open-source parts of it so others can
> integrate Ụlọ into their own work. That is a later, deliberate decision —
> see “After MVP” at the end.

---

## 1. What “MVP” means for Ụlọ AI — precisely

MVP = **Minimum Viable Product**: the smallest complete version a real
Nigerian household can install, use every day, and honestly pay for or
recommend. Not a demo, not simulation. Ụlọ AI reaches MVP when **all** of
these are true in real pilot homes:

1. **Bridge controls real devices.** An Ụlọ Bridge in the home controls
   real **RF (433MHz) and IR** devices it has learned/cloned (fan, TV, AC,
   gate/socket remotes) **and** real **Zigbee** devices (at minimum: smart
   plug/relay, door sensor, motion sensor, bulb or switch).
2. **Phone app controls home and away.** The installed app (Play/App Store
   beta build) controls the home on home Wi-Fi **and** securely from
   outside, with accounts and per-person roles.
3. **Voice/text in 5 languages for core commands.** Igbo, Yoruba, Hausa,
   Pidgin and Nigerian English each cover the core command set (lights,
   fan, TV/AC, scenes, alarm arm/disarm, camera status, energy status),
   per-person language choice, teach-a-phrase, diacritics optional.
4. **Camera link + intruder alert.** The Bridge links to at least one real
   camera/NVR type via **RTSP/ONVIF**, detects person/intruder events
   (camera AI or local detection), and sends the owner a **push alert with
   snapshot**, with arm/disarm (Home/Away) and optional siren/light response.
5. **NEPA/inverter aware.** The system knows NEPA vs inverter vs generator
   state (sensed, not guessed), survives changeover on backup power,
   load-sheds non-essential devices in inverter mode, and never does
   unsafe generator actions.
6. **Installable store beta.** The app is packaged with **Capacitor** and
   distributed as a **Google Play (and, when ready, Apple TestFlight/App
   Store) beta** that pilot users install like any normal app — no browser
   link required.
7. **Pilot-proven.** At least a small number of real pilot homes in/around
   **Awka** (starting with Judah’s own home) run it daily for an agreed
   trial period, with known bugs logged and no safety incidents.

If any one of 1–7 is missing, we are not at MVP yet — we say so honestly.

**Not required for MVP** (later): Alexa/Google Home exposure, Matter
certification, fine-tuned speech models for every dialect, face
recognition, multi-city sales, custom PCB/enclosure manufacturing,
open-source release.

---

## 2. Where we are now

| Phase | Name | Status |
|---|---|---|
| 1 | Web prototype — prove the idea | ✅ Done |
| 1.5 | 5 languages + teach/learn | ✅ Done |
| 2.0 | Simple app UI + architecture | ✅ Done |
| 2.1 | Bridge hardware v1 — RF/IR real control | ⏭️ **Next** |
| 2.2 | Zigbee + real devices + camera/intruder | Planned |
| 2.3 | Store app packaging, accounts, pilot homes | Planned |
| 3.0 | **MVP launch** | Goal |

Live today: demo https://jike2025-ai.github.io/ulo-ai-home-assistant/ ·
simple app https://jike2025-ai.github.io/ulo-ai-home-assistant/app.html ·
repo https://github.com/jike2025-ai/ulo-ai-home-assistant

---

## 3. The phases, one by one

### Phase 1 — Web prototype ✅ DONE
- **Goal:** Prove a Nigerian home assistant in our languages can exist.
- **Built:** Web prototype, Igbo/Pidgin command parser, simulated
  rooms/devices, Naija scenes (NEPA don go/come, generator, movie night,
  good night), energy panel, bond-bridge concept, docs.
- **Done criteria met:** Demo runs, parser tests pass, Judah tested it.

### Phase 1.5 — Languages + learning ✅ DONE
- **Goal:** Not Igbo-only — every person chooses their language; Ụlọ learns
  the household, with permission.
- **Built:** Igbo, Yoruba, Hausa, Pidgin, Nigerian English selector per
  person; teach-a-phrase; opt-in local learning/routine suggestions with
  forget/clear controls; contributor setup; repo made public for
  collaborators; brand/logo created and rights-protected.
- **Done criteria met:** 5-language commands work in demo; privacy rules
  documented ([LEARNING_AND_PRIVACY.md](LEARNING_AND_PRIVACY.md)).

### Phase 2.0 — Simple app + architecture ✅ DONE
- **Goal:** Stop being busy — feel like a real smart-home app; decide where
  the brain lives.
- **Built:** Simple installable app UI (Home · Rooms · Camera · Ask Ụlọ),
  simulated gate camera with arm/disarm + intruder alert, PWA manifest/
  service worker, [ARCHITECTURE_V2.md](ARCHITECTURE_V2.md): **phone app ↔
  Ụlọ Bridge hub in the home (brain, local-first) ↔ optional cloud**.
- **Done criteria met:** Judah tested the simple app; architecture agreed:
  final product is a downloadable phone app + Bridge hardware.

### Phase 2.1 — Bridge hardware v1: real RF/IR control ⏭️ NEXT
- **Goal:** Ụlọ stops simulating. One Bridge in Judah’s home learns and
  controls real remotes: fan, TV, AC, socket/gate (RF 433MHz + IR).
- **Tasks:**
  - Buy core parts (list in [HARDWARE_BRIDGE.md](HARDWARE_BRIDGE.md)):
    Raspberry Pi 4/5 (or mini-PC) + storage + official PSU; 2× ESP32;
    RF 433MHz TX/RX superheterodyne sets; IR receiver/LEDs; Zigbee
    coordinator dongle + USB extension; wires/breadboard/enclosure/antenna.
  - Assemble Bridge v1 on breadboard: Pi hub + ESP32 RF/IR node.
  - Firmware/software: ESPHome/Tasmota-style ESP32 node; Mosquitto MQTT on
    Pi; Ụlọ Core service on Pi talking MQTT; RF/IR **learn/clone flow**
    (point remote → capture code → name it → replay from app).
  - Connect the simple app to the Bridge local API (home Wi-Fi): device
    tiles and Ask Ụlọ commands now switch real devices.
  - NEPA/changeover survival v1: hub on UPS/pass-through battery; log
    power events; safe restart after outage.
  - Safety: low-voltage prototyping only; anything mains/gate/pump wired
    by a qualified electrician.
- **Judah’s tasks:** approve/buy parts (or approve a priced list first);
  provide test remotes/devices at home; hands-on assembly/wiring with
  guidance; test in his own rooms; report range/reliability honestly.
- **Muse’s tasks:** exact buy list with sourcing options and price checks
  when asked (no invented prices); wiring diagrams; firmware/config code;
  Bridge API + app connection code; learn/clone UX; test scripts; docs.
- **Cost buckets (no prices quoted here — they move; we price before
  buying):** core electronics (Pi, ESP32s, RF/IR modules, Zigbee dongle);
  power/storage (PSU, SD/SSD, UPS/battery); prototyping consumables
  (wires, breadboard, enclosure, antenna); test devices if needed;
  shipping/market transport. One prototype set first — no bulk buying.
- **Done when:** From the phone app at home, Judah can say/type a core
  command in his language and a **real** fan/TV/AC/socket responds via
  learned RF/IR, repeatedly and reliably; Bridge survives NEPA changeover
  and comes back by itself; learn/clone of a new remote works without code
  changes.
- **Risks:** RF range/interference; some remotes use rolling codes that
  cannot be cloned (gate remotes especially — we detect and say so, never
  bypass security); Pi availability/price in Nigeria; SD-card corruption
  on power cuts (mitigate: SSD or read-only/overlay setup + backups).

### Phase 2.2 — Zigbee, real devices, camera + intruder alert
- **Goal:** The Bridge becomes a proper smart-home hub and security
  monitor: Zigbee devices paired, existing camera linked, intruder alerts
  reach the phone.
- **Tasks:**
  - Zigbee2MQTT (or ZHA) on Pi with the coordinator dongle; pair real
    devices: smart plug (energy monitoring), door sensor, PIR motion,
    bulb/switch/relay; rooms/scenes control them from the app.
  - Energy awareness v1: CT-clamp or smart-plug sensing + inverter/NEPA
    state input; inverter-mode load-shedding rules; prepaid/generator
    status in app (manual entry acceptable at first, sensing where safe).
  - Camera link: connect a real IP camera/NVR via **RTSP/ONVIF**; live
    view in app on home network; motion/person events from camera AI or
    local detection (Frigate-style pipeline if hub compute allows);
    zones (gate/compound/door), arm Home/Away/Disarm, snapshot + event
    log, siren/strobe/light response options, “not an intruder” feedback.
  - Voice: phone mic speech-to-text in app for core commands (cloud or
    on-device where available), spoken replies; wake-word on Bridge is a
    stretch goal, not a blocker.
  - Reliability hardening: watchdog/auto-restart, encrypted local backup,
    signed OTA update path for Bridge software, event/error logging.
- **Judah’s tasks:** choose/buy Zigbee test devices and confirm camera/NVR
  model(s) available to test (his own or a client’s with permission);
  install sensors/camera positions; live with it daily and report false
  alarms/missed events; electrician for any mains-wired relays.
- **Muse’s tasks:** Zigbee/camera integration code and config; detection
  pipeline tuning; alarm rules engine; app Camera page wired to real
  feed/events; false-alarm reduction; security review of credentials
  storage (camera passwords encrypted on hub only).
- **Cost buckets:** Zigbee devices/sensors for testing; camera/NVR if one
  must be bought for the lab; siren/strobe; storage for snapshots/clips;
  possible AI accelerator (e.g. Coral-class) only if local detection needs
  it; electrician labour for mains work.
- **Done when:** Zigbee devices pair and respond from app/voice; a person
  entering the armed zone triggers a **snapshot alert on the phone**
  within seconds, with acceptable false-alarm rate over a trial week;
  NEPA/inverter state shows correctly and load-shedding works; system
  runs a full week without manual restart.
- **Risks:** Camera brands vary — some are cloud-only with no RTSP (we
  publish a supported list, never promise every camera); false alarms from
  rain/curtains/headlights/generator vibration; hub compute limits for
  local person detection; privacy — video stays local by default, no face
  recognition of visitors.

### Phase 2.3 — Store app, accounts, remote access, pilot homes
- **Goal:** Ụlọ becomes an installable product other people can use
  safely: Play/App Store beta, accounts, away-from-home control, real
  pilot households in Awka.
- **Tasks:**
  - Package the app with **Capacitor**: Android build first (Google Play
    internal/closed beta), then iOS (TestFlight → App Store). Native push
    notifications, biometrics, BLE/QR Bridge pairing, background alerts.
  - Accounts & roles: owner, family, guest, house-help (limited rooms);
    per-person language; account deletion path; privacy policy + store
    data-safety declarations; support email.
  - Remote access: encrypted outbound tunnel/relay (no port-forwarding,
    no open ports at home); away control + camera snapshot alerts;
    local control still works if internet/cloud is down.
  - Onboarding: QR pairing of Bridge, guided device/camera setup,
    teach-a-phrase in app, demo mode for store reviewers.
  - Pilot programme: install in a small number of Awka homes (Judah’s
    first, then trusted clients/family); feedback loop, bug tracker,
    weekly fixes; measure: commands understood per language, alert
    accuracy, uptime through NEPA cycles, install/setup time.
  - Business readiness: decide Bridge pricing/installation model (sell
    hardware + install, subscription for cloud features, or both) — Judah’s
    decision, informed by pilot costs; trademark filing decision for the
    Ụlọ AI brand.
- **Judah’s tasks:** Google Play developer account (and Apple when ready —
  note Apple’s yearly fee and review rules); approve privacy policy and
  store listing; recruit pilot homes and do/oversee installations;
  decide pricing model; approve beta release to pilots.
- **Muse’s tasks:** Capacitor packaging and store builds; account/relay
  backend; push notifications; onboarding flows; store listing assets
  (screenshots, descriptions) using approved brand; pilot feedback
  tracking and fixes; release notes.
- **Cost buckets:** developer accounts (Google one-time, Apple yearly —
  check current fees at signup); cloud relay/push hosting (small at pilot
  scale); pilot hardware sets (Bridge + sensors per home); installation
  transport/time; possible trademark/legal fees. No spending without
  Judah’s approval per item.
- **Done when:** A pilot user installs Ụlọ AI **from the Play Store beta
  link**, pairs their Bridge by QR, controls real devices at home and
  away, receives an intruder snapshot alert while out, in their chosen
  language — without Judah or Muse touching their phone.
- **Risks:** Store review rejection (privacy/permissions/background
  alerts — mitigate with demo mode + clear declarations); relay/cloud
  cost and security; supporting non-technical users (onboarding must be
  truly simple); iOS build requires Mac/Xcode access or a cloud build
  service.

### Phase 3.0 — MVP launch 🎯
- **Goal:** Declare MVP only when the §1 checklist is fully true; launch
  to the public in a controlled way.
- **Tasks:** Freeze MVP feature set; final security/privacy review;
  public Play Store release (App Store when approved); Bridge v1
  build/install guide so Cyber_Techx can repeat installations; launch
  posts (WhatsApp/Facebook/LinkedIn) with real pilot proof — no fake
  testimonials; support process (WhatsApp + Remote Support tie-in);
  pricing published; feedback → Phase 3.x backlog.
- **Judah’s tasks:** final go/no-go; pricing and launch approval; first
  customer installations; brand/trademark decisions.
- **Muse’s tasks:** release builds, listing, launch materials, docs,
  monitoring, bug-fix releases.
- **Cost buckets:** launch marketing (only with approved budget); initial
  Bridge stock; support time.
- **Done when:** §1 items 1–7 all verified in pilot homes and the app is
  publicly installable. Then we can honestly say: **“Ụlọ AI MVP is live —
  people can start using it.”**

---

## 4. Rules we keep at every phase
- **Honest status:** simulated vs real is always labelled. No fake users,
  testimonials, prices or capabilities.
- **Safety first:** mains/gate/pump/generator work by qualified
  electricians; voice alone never opens a gate or disarms security;
  no unattended generator auto-start.
- **Privacy:** opt-in learning, local-first data, video not in cloud by
  default, camera credentials encrypted on the hub, forget/delete controls.
- **Brand:** logo/name © Cybertechx / Judah Ike; nobody else uses the
  brand without written permission.
- **Money:** no purchases, subscriptions or store fees without Judah’s
  explicit approval; prices checked live before any buy list is final.
- **Small-small:** one phase at a time, each with a testable “done when”.

## 5. After MVP (not part of MVP)
- Alexa Skill + Google Home action; Matter/Thread expansion; Tuya/eWeLink
  and other adapters widened.
- Consented speech datasets per language → fine-tuned ASR/TTS, dialect and
  mannerism packs; wake-word on Bridge.
- Custom Bridge PCB/enclosure; manufacturing partners.
- **Open-source decision:** Judah may open-source parts (e.g. language
  packs, parser, integrations) under MIT/Apache-2.0 so others can integrate
  Ụlọ into their work, while keeping the brand/trademark and possibly the
  app/cloud proprietary. Decided deliberately after MVP, announced in the
  README/LICENSE if it happens.
- Multi-city rollout, installer network, subscription tiers.

---

*Owner: Judah Ike / Cybertechx Engineering Enterprises. Roadmap agreed
23 Dec 2026. Next step: Phase 2.1 — price and buy the Bridge core parts.*

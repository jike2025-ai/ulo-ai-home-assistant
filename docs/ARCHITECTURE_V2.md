# Ụlọ AI Architecture V2 — App, Ụlọ Bridge, Cameras & Alarm

> Product decision (23 Dec 2026): the first demo proved the idea, but it is
> too busy. Ụlọ AI should feel like a simple smart-home app — open it, see
> your home, tap a big tile, talk in your language. The intelligence and
> device control live mainly **inside the home, in the Ụlọ Bridge**, not
> only in a phone app or a distant cloud.

## 1. The three parts, in plain language

```mermaid
flowchart TB
  subgraph PHONE["📱 Ụlọ App — phone / tablet"]
    UI["Simple app: Home · Rooms · Camera · Ask Ụlọ"]
    PWA["PWA now → Play Store / App Store build later"]
  end
  subgraph HOME["🏠 Inside the house — Ụlọ Bridge hub"]
    CORE["Ụlọ Core: parser, scenes, routines, energy, alarm rules"]
    RADIO["Bond bridge radios: RF 315/433 · IR · Zigbee · Matter/Thread · Wi-Fi · BLE"]
    CAM["Camera engine: RTSP/ONVIF ingest · motion/person events · snapshots"]
    STORE["Local store: devices, taught phrases, opt-in learning, event log"]
  end
  subgraph DEVICES["Devices already in Nigerian homes"]
    D1["Lights · fan · TV · AC · socket · pump"]
    D2["Gate · smart lock · door/window sensors · PIR"]
    D3["CCTV / IP cameras · NVR/DVR · siren"]
    D4["NEPA · inverter · generator · prepaid meter"]
  end
  CLOUD["☁️ Optional cloud: remote access relay, push notifications,<br/>updates, backup, optional LLM help"]
  UI <-->|"home Wi-Fi / local API (works offline)"| CORE
  UI <-->|"away from home, encrypted relay"| CLOUD
  CLOUD <-->|"outbound-only tunnel, no open ports"| CORE
  CORE --> RADIO --> D1
  RADIO --> D2
  CORE --> CAM --> D3
  CORE --> D4
  CORE --- STORE
```

### 1.1 Phone app — the remote control and window
- **Now:** installable **PWA** (`app.html` + `manifest.webmanifest` +
  service worker). One link, works on Android/iPhone browsers, “Add to Home
  Screen”, no store approval needed while we learn from real users.
- **Next:** wrap the same app with **Capacitor** for Google Play and the
  Apple App Store. This reuses the web UI and adds native push
  notifications, biometrics, BLE provisioning and background alerts.
  A React Native rewrite is only justified later if native performance or
  deep OS integration demands it — it is not needed to launch.
- The app must stay **simple**: four bottom tabs — **Home, Rooms, Camera,
  Ask Ụlọ**. Big tiles, one tap on/off, language selector at the top.
  Advanced setup (teach phrases, learning, bridge pairing) lives behind
  settings, never on the home screen.
- Store readiness checklist: developer accounts, privacy policy, data-safety
  declarations, screenshots, support email, account deletion path, and a
  demo mode for reviewers. No store launch until the bridge controls real
  devices reliably — reviewers and users must not be misled by simulation.

### 1.2 Ụlọ Bridge — the brain in the house
- **Hub:** Raspberry Pi 4/5 (or small mini-PC) running Ụlọ Core as local
  services. **Nodes:** ESP32 boards for RF/IR blasting and sensors in other
  rooms. Zigbee coordinator dongle; Matter/Thread border-router path.
- **Local-first AI:** language parser (Igbo/Yoruba/Hausa/Pidgin/English),
  taught phrases, scenes, routines and alarm rules run on the hub.
  Voice wake-word/ASR/TTS move on-device as models mature; cloud speech or
  an LLM is an optional, consented enhancement — never a dependency for
  turning on a light or sounding an alarm.
- **Bond bridge:** learn/clone RF and IR remotes; pair Zigbee/Matter/Wi-Fi/
  BLE devices; adapters for Tuya/Smart Life, Sonoff/eWeLink, Broadlink,
  Home Assistant/MQTT, and later Alexa/Google Home exposure.
- **Works when things fail:** no internet → local app control, scenes and
  alarm still work. NEPA goes → inverter-aware load-shedding protects
  battery; hub itself on small UPS/battery backup so security monitoring
  survives changeover. Generator actions require explicit confirmation and
  safety interlocks — never unattended auto-start without CO/ventilation
  checks.
- **Pairing & updates:** QR-code pairing, per-user roles (owner, family,
  guest, house help with limited rooms), signed OTA updates with rollback,
  encrypted local backups the owner controls.

### 1.3 Cloud — optional helper, not the landlord
Used only for: remote access away from home (outbound encrypted tunnel —
no port-forwarding), push notifications, update delivery, optional
encrypted backup, and optional LLM answers for questions the local parser
cannot handle. If the cloud is down, the house still works. Camera video
does **not** go to the cloud by default.

## 2. Cameras, intruder detection and alarm

Ụlọ should link to a camera setup the client already has, and also support
new cameras we install.

### 2.1 Connecting cameras
| Source | How Ụlọ connects | Notes |
|---|---|---|
| IP camera / NVR with RTSP or ONVIF | Bridge pulls RTSP sub-stream locally | Preferred. Works with many Hikvision/Dahua/UNIVIEW-style systems; credentials stored encrypted on hub only |
| Camera with built-in AI (person/vehicle) | Camera sends motion/person events (ONVIF events/webhook) | Cheapest compute; quality varies by brand |
| Plain camera, no AI | Bridge runs detection (below) | Needs hub CPU/GPU headroom |
| Tuya/cloud-only camera | Vendor cloud adapter where API allows | Least preferred: internet-dependent, privacy trade-off, must be disclosed |

Live view in the app is streamed from the hub on the home network; remote
viewing goes through the encrypted relay at reduced bitrate. Recording
stays on the NVR/SD/hub storage the owner chose — Ụlọ is the monitor and
alarm brain, not a compulsory video landlord.

### 2.2 Detection pipeline (local)
1. **Motion gate:** cheap frame-difference/PIR/door-sensor trigger wakes
   analysis — saves power and reduces false alarms from rain, curtains,
   generator vibration and headlights.
2. **Person confirmation:** on-device model (e.g. Frigate-style pipeline
   with Coral/USB accelerator or Pi-class NPU) or the camera's own AI
   confirms “person”, with zones (gate, compound, door) and schedules.
3. **Context check:** alarm armed? Known household member expected?
   Gate opened with a valid code/fob? Time of day?
4. **Response:** snapshot + short clip saved locally, push notification
   with snapshot to owner/family, siren/strobe if armed-away rules say so,
   lights on, event in the app timeline. Voice announcement in the
   household language is a later option.
5. **False-alarm learning:** owner marks “not an intruder”; zones,
   sensitivity and schedules adjust. No face recognition of visitors by
   default; any future person-identification is opt-in, household-only,
   and separately consented.

### 2.3 Alarm modes
- **Disarmed:** cameras record/monitor, no siren; motion events logged.
- **Armed Home (night):** perimeter only — gate, compound, doors/windows;
  indoor motion ignored so family can move.
- **Armed Away:** perimeter + indoor; entry delay for the main door,
  instant alarm for forced entry/broken zone.
- Siren can be a Zigbee/RF siren, smart plug + horn, or NVR alarm output —
  with battery backup so cutting NEPA does not silence it.
- Every arm/disarm, alert and override is in an audit log the owner sees.

## 3. Privacy, consent and security (non-negotiable)
- Learning from chats/activity is **opt-in, local-first, per person**, with
  forget/clear controls. No covert recording; microphone/camera indicators
  and physical mute/shutter options on future Ụlọ hardware.
- Camera credentials, RF/IR codes and lock/gate permissions never leave
  the hub except in owner-encrypted backup. Gate/lock/alarm-disarm actions
  require an authenticated user (app login + biometrics/PIN); voice alone
  never opens a gate.
- Encrypted transport everywhere, signed updates, least-privilege device
  adapters, rate-limited commands, and a clear “who did what” audit trail.
- Data shared with collaborators for language training only with explicit
  consent, anonymised, and revocable.

## 4. Roadmap — small-small, each phase usable

| Phase | Deliverable | Done when |
|---|---|---|
| **1.5 (done)** | Public demo, 5-language parser, teach/learn, simulated home | People can try commands on their phones |
| **2.0 (this change)** | Simple app UI (PWA): Home/Rooms/Camera/Ask, big tiles, simulated camera + arm/disarm + intruder alert | Judah approves the simple look; installable from the demo link |
| **2.1** | Bridge v1 on Pi + ESP32: real RF/IR clone, one Zigbee plug/sensor, local API the PWA talks to | App turns a real light/fan on/off on home Wi-Fi, offline |
| **2.2** | Camera link v1: one RTSP camera, motion/person event, snapshot push, siren rule | Walking past the gate triggers a correct alert; rain does not |
| **2.3** | Capacitor store builds (Android first), accounts, push, multi-user roles | Closed beta in real homes; Play internal testing |
| **3.0** | Energy pack (inverter/prepaid/generator awareness), Matter/Alexa/Google bridges, consented speech models per language | Public launch decision by Judah |

## 5. What the simulation in the app does and does not claim
The Camera tab simulates a feed, motion and intruder events, and
arm/disarm so Judah and collaborators can judge the experience. It does
**not** connect to a real camera, detect real people, or sound a real
siren yet. Those arrive in Phase 2.1–2.2 on bridge hardware, and the UI
labels simulation clearly until then.

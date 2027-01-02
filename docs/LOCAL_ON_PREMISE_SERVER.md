# Ụlọ Local Server — on-premise architecture (no cloud required)

**The Ụlọ Bridge is the server.** It lives inside the house, on the home
network, and it is the engine that runs the whole home. This is the core
difference from Alexa/Google Home: those send your voice to a cloud server
on the internet and wait for the answer to come back. Ụlọ does not need
that round-trip.

```
                 ┌─────────────────────────────────────────────┐
 Phone / voice ─►│  Ụlọ Bridge = local home server (ulo.local) │
                 │  registry · rules · routines · voice brain  │
                 └──┬───────┬────────┬───────┬───────┬─────────┘
              Wi-Fi LAN  Zigbee   Matter   RF 433    IR
                    │       │        │        │        │
                 switch   light    plug     fan      TV/AC
                    └───────┴────────┴────────┴────────┘
                    point-to-point, inside the house only

 Internet ──✗── not required for control (only optional extras:
                 remote access away from home, updates, cloud backup)
```

## How it works

1. **Discovery (inside the house).** The Bridge finds devices on the home
   network: **mDNS/SSDP** broadcasts for Wi-Fi devices, **Zigbee
   permit-join** for Zigbee, **Matter commissioning** for Matter/Thread,
   **RF/IR learn** (clone the original remote) for fans, gates, TVs and ACs,
   **BLE scan** for nearby Bluetooth devices. Every found device goes into
   the Bridge's **local device registry** with its protocol and address
   (LAN IP or radio id).
2. **Direct point-to-point control.** A command goes **Bridge → device**,
   and the acknowledgement comes **device → Bridge**. Both directions stay
   inside the house; typical local latency is tens of milliseconds, not the
   seconds a cloud round-trip can take. Wi-Fi LAN, Zigbee, Matter and BLE
   confirm with an ack; RF/IR are one-way like the original remote, so Ụlọ
   honestly reports those as *sent, state assumed*.
3. **No internet needed.** If the ISP is down, NEPA goes, or the router has
   no WAN, control keeps working as long as the Bridge and router have
   power (inverter/UPS). Internet is only for optional extras: controlling
   from outside the house, software updates, cloud backup — each opt-in.
4. **Offline queue.** If the home network drops or a device is offline,
   commands queue **on the Bridge** and flush automatically when the device
   is reachable again. Nothing is lost, nothing is sent to a cloud queue.
5. **Safety.** Gates, locks and alarm disarm are never fired by voice,
   routines or the hub engine alone — they always need explicit
   authenticated confirmation in the app.

## Protocols

| Protocol | Discovery | Ack | Typical devices |
|---|---|---|---|
| Wi-Fi LAN | mDNS / SSDP | Yes | wall switches, plugs, bulbs (local API, no vendor cloud) |
| Zigbee | permit-join via coordinator dongle | Yes | lights, sensors, plugs, relays |
| Matter / Thread | commissioning (mDNS) | Yes | newer plugs, bulbs, locks |
| RF 433MHz | learn/clone remote | No (one-way) | fans, gate remotes, sockets |
| Infrared 38kHz | learn remote | No (one-way) | TV, AC, decoder |
| Bluetooth LE | BLE scan | Yes | nearby sensors/locks |

## What runs where

- **Bridge (Pi/mini-PC + ESP32 nodes):** device registry, discovery,
  command engine, routines/rules, local voice brain, event log, queue.
  See `HARDWARE_BRIDGE.md` for the parts list.
- **Phone app:** talks to the Bridge over the home Wi-Fi (`ulo.local`);
  away-from-home access is an optional, opt-in extra — never required.
- **Cloud:** nothing by default. No account, no subscription, no data
  leaving the house for normal control.

## Simulation in this repo

`assets/js/local-hub.js` is a testable simulation of this engine
(registry, discovery, direct command/ack, offline queue, internet-down
behaviour, safety blocks) and the **Ụlọ Local Server** panel on the app
Home screen shows it live: toggle internet/NEPA/home-network and watch
devices still respond locally. Real radio/LAN control arrives with the
Bridge hardware. Tests: `node tests/local-hub.test.js`.

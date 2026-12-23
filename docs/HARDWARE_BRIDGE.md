# Ụlọ Bond Bridge — hardware plan & shopping list (prototype v1)

Goal: one box that clones/controls the remotes, sensors and smart devices
already in Nigerian homes — RF, IR, Zigbee, Matter/Thread, Wi-Fi, BLE —
and survives NEPA changeover. This is the exact list Judah needs to get
for the first working prototype. **No prices are quoted** because they move
fast: check Jumia, AliExpress, Konga and local electronics markets
(e.g. Alaba/Computer Village Lagos, Onitsha main market electronics lines)
and compare before buying. Buy the ⭐ core items first; the rest can follow.

## ⭐ Core — get these first
| # | Item | Qty | Purpose / notes |
|---|---|---|---|
| 1 | Raspberry Pi 4 or 5, 4GB (or a small mini-PC) | 1 | Bridge brain: runs Ụlọ Core, Home Assistant/Zigbee2MQTT, MQTT. Pi 5 preferred if available; Pi 4 4GB is enough. Alternative budget brain: Pi Zero 2 W (slower, no Zigbee2MQTT headroom). |
| 2 | microSD card 64GB A2 (SanDisk/Samsung) **or** USB SSD 128GB+ | 1 | OS + data. SSD lasts longer than SD; SD is fine to start. |
| 3 | Official Pi power supply (USB-C, 5V/3A Pi 4, 5V/5A Pi 5) | 1 | Weak chargers cause random reboots — don't cheap out here. |
| 4 | ESP32 dev board (ESP32-S3 or classic ESP32-WROOM-32, USB-C) | 2 | RF/IR blaster node + spare/test node. One lives by the TV/fan, Pi stays central. |
| 5 | RF 433MHz transmitter + receiver module set (superheterodyne receiver, e.g. RXB6/SRX882 + STX882) | 2 sets | Clone/control fan, gate, socket remotes. Superheterodyne receiver >> cheap regenerative ones. Add 315MHz set only if a remote needs it. |
| 6 | IR receiver TSOP38238 / VS1838B (38kHz) | 3 | Learn TV/AC remote codes. Spares are cheap. |
| 7 | IR LED (940nm) + transistor (2N2222/BC547) + resistors kit | 5 LEDs | Blast IR back at TV/AC. One LED works; 2–3 in series/parallel for range. |
| 8 | Zigbee coordinator USB dongle — Sonoff ZBDongle-E (EFR32) or ZBDongle-P (CC2652P) | 1 | Zigbee 3.0 network for sensors/relays/bulbs. E version can also do Thread/Matter border-router firmware later. |
| 9 | USB extension cable (male-female, 1m) | 1 | Move Zigbee dongle away from Pi USB3 interference. Important, often forgotten. |
| 10 | Jumper wires (M-M, M-F, F-F) + breadboard (830 tie-point) | 1 set each | Prototyping without soldering. |
| 11 | Enclosure / project box + small antenna (433MHz spring or SMA) | 1 | Protect the build; antenna improves RF range. |
| 12 | USB cables (USB-C + micro-USB) + 5V/2A phone charger | 1 each | Power ESP32 nodes. |

## Sensors & devices to test with
| Item | Qty | Purpose |
|---|---|---|
| DHT22 or BME280 temperature/humidity sensor | 2 | Room climate; BME280 is more accurate (I2C). |
| PIR motion sensor (HC-SR501) | 2 | Presence/automation triggers. |
| Magnetic door reed switch (wired) + Zigbee door sensor (e.g. Sonoff SNZB-04) | 2 each | Gate/door open-close; compare wired vs Zigbee. |
| Zigbee smart plug (energy monitoring if possible) | 1–2 | Fridge/TV load + power sensing. |
| Tuya/Smart Life Wi-Fi bulb or Sonoff BASIC R4 / MINI | 1 each | Test Wi-Fi/Tuya + eWeLink integrations. |
| Broadlink RM4 Mini (optional) | 1 | Reference IR/RF blaster to compare our ESP32 node against. |
| CT clamp current sensor (SCT-013, non-invasive) | 1 | Sense NEPA/inverter/generator load without touching mains wiring. |
| Relay module 5V, opto-isolated, 2–4 channel | 1 | **Low-voltage loads only** in prototype (see safety). |
| 18650 cells + holder / small UPS power bank with pass-through | 1 set | Keep bridge alive through changeover so it can log/react. |

## Later / optional
- Thread/Matter: second ZBDongle-E flashed as Thread border router, or a
  Matter device (bulb/plug) to test commissioning.
- LoRa module (SX1278) for compound/farm sensors at distance.
- Z-Wave USB stick — low priority in Nigeria (few devices, region variants).
- Soldering iron + solder, multimeter, heat-shrink, screw terminals — if not
  already in Judah's toolkit.
- Spare ESP32 + spare RF set: one node will get fried during learning. Normal.

## How it fits together
```
Phones/voice ──► Raspberry Pi (Ụlọ Core + MQTT + Zigbee2MQTT + Home Assistant)
                    │  USB: Zigbee coordinator dongle (on extension cable)
                    │  Wi-Fi/MQTT
                    └──► ESP32 node(s): RF 433 TX/RX + IR TX/RX + sensors
                         (ESPHome/Tasmota-style firmware, local control)
```
Local-first: everything above works with no internet and during NEPA outage
(on inverter/UPS). Cloud adapters (Alexa/Google/Tuya) are optional extras.

## ⚠️ Safety — read before wiring
- **Mains electricity (220V) can kill.** Prototype relays switch low-voltage
  loads only (LED strips, DC fans, test lamps on battery).
- Anything wired into house circuits, generator changeover, gate motors or
  pumps must be done/checked by a qualified electrician, with proper
  isolation, fusing, rated cable and enclosed terminals.
- Never auto-start a generator unattended without CO/ventilation safeguards.
- CT clamp sensing is non-invasive — prefer it over opening distribution boards.
- Lithium cells: use protected cells/holders, never bare-wire charging.

## Firmware/software for v1
ESPHome or Tasmota on ESP32 nodes; Mosquitto MQTT + Zigbee2MQTT + Home
Assistant on the Pi; Ụlọ Core talks MQTT locally. Signed OTA updates before
any customer deployment.

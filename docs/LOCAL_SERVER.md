# Ụlọ home server (local, no internet)

A small program that runs on a computer or Raspberry Pi in the house. It finds
devices on the home network, sends them commands and reads back their state.
Nothing goes to a cloud.

```
phone (Ụlọ app) ──Wi-Fi──> home server ──Wi-Fi──> plugs and switches
                <─────────             <─────────
```

## Start it

1. Install Node.js 22 or newer on the computer.
2. Download this repository onto it.
3. In that folder run `node server/home-server.js` (no `npm install` needed).

It prints an address such as `http://192.168.1.10:8321` and a pairing code.
Allow Node through the computer's firewall if asked. Give the computer a fixed
address in your router so the phone keeps finding it.

## Connect the app

In the app: **Settings → Home server**. Type the address and code, tap
**Connect**, then **Search my network**, and choose which app button each real
device should be. The phone must be on the same Wi-Fi.

The Android app can connect. The website on GitHub Pages cannot, because a
secure web page may not call a plain `http` address. A laptop browser can open
the app straight from the server's address instead.

## Devices that work

| Device | Notes |
|---|---|
| Shelly (Gen1 and Gen2+) | Password must be off. First relay only. |
| Tasmota firmware | Password must be off. First relay only. |
| Ụlọ's own hardware | Protocol below. |

Not yet supported: Tuya / Smart Life (each device needs a secret local key),
Zigbee, Matter, infrared and 433 MHz remotes.

## Protocol for Ụlọ hardware

- `GET /ulo` returns `{"ulo":1,"id":"a1b2c3","name":"Parlour switch","on":false}`
- `GET /ulo/set?on=1` (or `0`) switches and returns the same shape.

## Safety

- The app and server need the pairing code; wrong guesses are slowed down.
- Opening a device linked as a gate or lock always asks a person first.
- Only private home network addresses are contacted.
- Traffic inside the house is plain `http`, and the devices themselves have no
  password. Use a Wi-Fi password, and never forward port 8321 to the internet.
- The code and device list are kept in `~/.ulo-server.json`. Delete it to get a
  new code.

## Still needs the internet or is simulated

Voice recognition in the browser needs the internet (typed commands do not).
Camera recognition, temperature, alarm and energy readings are simulated. The
Ụlọ Brain runs while the app is open, not yet on the server.

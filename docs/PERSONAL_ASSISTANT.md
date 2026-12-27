# Ụlọ Personal Assistant — phone pairing, calls & whole-home monitoring

Ụlọ is not only a device remote. When the owner is at home with hands busy
— cooking, bathing a child, working — Ụlọ should act as a personal
assistant for the house: announce who is calling, offer to pick the call,
reply by message, or call back in 10 minutes; check the calendar and
tasks; help with reservations; and watch the home (cooking temperature,
shower left running, smoke, leaks, fridge, water tank) and warn the owner.

**Status in this repo: simulated in the web app** (Ask Ụlọ →
📱 Personal Assistant). Real pairing and sensors arrive with the Ụlọ
phone app + Bridge. This document says plainly what is simulated, what
the real product needs, and the privacy/safety rules that never change.

## Try it in the app

1. Open https://jike2025-ai.github.io/ulo-ai-home-assistant/app.html → **Ask Ụlọ**.
2. In **📱 Personal Assistant**, tick only the permissions you want
   (contacts, calendar, tasks, incoming calls, message replies,
   reservations, home monitoring), choose Bluetooth / Wi-Fi / phone app,
   and tap **Pair phone** (simulated).
3. Tap **📞 Simulate Nkechi calling** — Ụlọ announces:
   *“Nkechi is calling you. Do you want me to pick the call for you, reply
   by message that you are busy, or tell Nkechi you will call back in
   10 minutes?”* Then tap **Pick the call**, **Reply: I am busy**, or
   **Call back in 10 min** (which adds a task).
4. Tap **🌅 Calendar + tasks briefing**, **🍽️ Make reservation**,
   **🍳 Cooking temperature alert** and **🚿 Shower left on**.
5. Or type/say: `pair my phone by bluetooth`, `Nkechi is calling`,
   `message her I am busy`, `call her back in 10 minutes`, `my briefing`,
   `remind me to buy fuel`, `book a table`, `check the cooking`,
   `shower check`, `home check`.

## Privacy rules (non-negotiable)

- **Nothing is read before pairing + per-permission opt-in.** Contacts,
  calendar, tasks, calls, messages, reservations and home monitoring are
  separate switches, all off by default.
- Switching a permission off clears the shared demo data immediately;
  unpairing clears contacts/calendar/tasks and resets every permission.
- A web page **cannot** silently read a phone's contacts, calendar, calls
  or messages — and Ụlọ never will. The real product gets access only
  through the phone operating system's own permission prompts in the
  Ụlọ app (Android/iOS), which the owner can revoke in phone settings.
- Local-first: personal data stays on the phone/Bridge in the home.
  Any future cloud sync must be opt-in and end-to-end encrypted
  (see [Learning & privacy](LEARNING_AND_PRIVACY.md)).
- Ụlọ never sends a message, answers a call or makes a reservation
  without the owner choosing that action.

## Safety rules

- Cooking/shower/water alerts **ask first**: “The shower has been running
  for 22 minutes. Do you want me to turn it off?” Switching a stove,
  shower or water off requires explicit owner confirmation (in the app:
  tap the button twice; by voice: “yes, turn off the shower”).
- Smoke/leak alerts tell the owner to check the house and get everybody
  safe first — Ụlọ does not pretend a sensor replaces that.
- Personal-assistant actions can never unlock the gate/door or disarm
  the alarm (same rule as routines/gestures/TV).

## What the real product needs

| Capability | Simulated now | Real implementation |
|---|---|---|
| Phone pairing | Bluetooth/Wi-Fi/app buttons | Ụlọ phone app paired to the Bridge (BLE/Wi-Fi, authenticated); Bluetooth hands-free (HFP) for call audio where supported |
| Contacts | Demo contacts after opt-in | Phone contacts API with owner permission; caller-name matching on-device |
| Calendar & tasks | Demo events/tasks, briefing, add-task | Phone calendar/reminders APIs (EventKit / Calendar Provider) with permission |
| Incoming calls | Nkechi scenario + answer/busy/callback | Android call-screening/telecom APIs; iOS CallKit limits — announce + owner-approved actions only, per platform rules |
| Message replies | Simulated busy reply | Owner-approved send via the phone's messaging APIs; never silent sending |
| Reservations | Request prepared, “pending provider confirmation” | Provider/restaurant booking APIs or owner-confirmed web booking; Ụlọ only says “booked” after provider confirmation |
| Cooking temperature | Simulated 86°C + unattended alert | Bridge kitchen temperature sensor + stove state (smart plug/current clamp or hob sensor); thresholds tuned per home |
| Shower left on | Simulated 22-minute alert | Water-flow sensor / smart valve on the Bridge; owner-confirmed shut-off |
| Smoke / leak / fridge / tank | Simulated alerts | Zigbee/Matter smoke, leak, temperature and tank-level sensors via the Bridge |

## Code

- Logic: `assets/js/personal-assistant.js` (pure, Node-testable):
  `pairPhone`, `unpairPhone`, `setPermission`, `incomingCall`,
  `handleCallAction`, `briefing`, `addTask`, `makeReservation`,
  `evaluateHome`, `applyHomeAction`, `simulateScenario`,
  `parsePersonalCommand`.
- UI: Ask Ụlọ → 📱 Personal Assistant in `app.html` /
  `assets/js/simple-app.js`; state persists locally in the browser demo.
- Tests: `node tests/personal-assistant.test.js`.

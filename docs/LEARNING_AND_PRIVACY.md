# Learning & privacy — how Ụlọ learns you (with permission)

Judah's vision: a personal home assistant that learns the client's language,
mannerisms and daily behaviour — what they want, and when. That only works
with trust, so learning is designed consent-first:

## Principles
- **Opt-in only.** Learning is OFF by default. The household switches it on;
  switching it off stops all new recording immediately.
- **Local-first.** Learned phrases, activity and routines live on the device /
  home bridge, not in a cloud account. Nothing is uploaded in this prototype.
- **No covert surveillance.** No always-on recording, no hidden listening.
  Voice is processed only when the user taps the mic / says the wake word.
- **Visible & deletable.** Everything learned is listed in the app; any phrase
  can be forgotten individually, and "Forget everything" wipes it all.
- **Per-person.** Each household member has their own name + language profile,
  so Mama's Igbo routines don't mix with Adebayo's Yoruba ones. Guests/children
  can use a no-learning profile.
- **Suggestions, not silent automation.** Ụlọ may *suggest* a routine
  ("you usually turn the fan on around 22:00 — make it a routine?") and only
  acts after the user accepts. Gate/lock/generator actions always need
  explicit confirmation.

## What is implemented now (Phase 1.5)
- Language + name profile per person (localStorage).
- **Teach Ụlọ**: phrase → action/device/scene; taught phrases are checked
  before built-ins, so the house's own way of talking wins.
- **Activity log** (only while learning is ON): commands and device toggles
  with timestamps, capped and stored locally.
- **Routine learner**: counts repeated actions by hour and suggests a routine
  after 2+ repeats; accept/dismiss; accepted routines listed.
- **Forget controls**: per-phrase forget + clear-all.

## Feeding language & mannerisms (roadmap)
- In-app teaching (above) is the first data source — the client teaches Ụlọ.
- Optional, separately-consented voice contributions to improve Igbo/Yoruba/
  Hausa/Pidgin speech models: clear consent screen, purpose stated, speaker
  credited/paid, anonymised, deletable, reviewed by native speakers.
- Culture packs curated with communities: greetings by time/age/respect,
  festival scenes (Christmas, Eid, New Yam), prayer-time awareness (opt-in),
  NEPA/inverter/generator rhythms, market-day and school-run routines.
- On-device personalisation first; any future cloud sync is end-to-end
  encrypted and off by default.

# Contributing to Ụlọ AI 🏠🇳🇬

Welcome! Ụlọ AI is a Nigerian home assistant that speaks **Igbo, Yoruba,
Hausa, Pidgin and Nigerian English**, learns each household member's
mannerisms with permission, and bridges RF/IR, Zigbee, Matter/Thread,
Wi-Fi and Bluetooth smart devices. Collaborators are welcome — language
speakers especially.

> **⚠️ Licence clarity (please read first):** This repository is currently
> **proprietary — © Cybertechx Engineering Enterprises, all rights
> reserved** (see [LICENSE](LICENSE)). It is public so collaborators can
> view, discuss and contribute *to this project*; it is **not yet open
> source**, so you may not copy, redistribute or use it commercially
> without written permission. By submitting a contribution you agree it
> becomes part of Ụlọ AI under the project's licence. If the owner
> (Judah Ike) later chooses an open-source licence (e.g. MIT/Apache-2.0),
> this file and LICENSE will be updated and announced. If licence terms
> matter to you, ask in an issue before contributing code.

## Ways to contribute
1. **Language phrases** — native/fluent speakers of Igbo, Yoruba, Hausa or
   Pidgin: add or correct commands, greetings, replies and mannerisms.
2. **Code** — parser/NLU, web/mobile app, bridge firmware, integrations
   (Alexa, Google Home, Tuya, Sonoff/eWeLink, Broadlink, Home Assistant,
   MQTT, Matter).
3. **Hardware** — RF/IR cloning, Zigbee, sensors, energy (NEPA/inverter/
   generator/prepaid) testing notes.
4. **Docs, tests, bug reports and ideas.**

## Fork & pull request flow
1. Fork `jike2025-ai/ulo-ai-home-assistant`, clone your fork.
2. Create a branch: `git checkout -b feat/short-name` (or `fix/…`,
   `lang/igbo-phrases`, `docs/…`).
3. Make a focused change. Run the tests (below).
4. Push and open a Pull Request against `main`, filling in the PR template.
5. A maintainer reviews; language changes need native-speaker review
   (below). Small PRs merge fastest.

Trusted regular contributors may be invited as collaborators by the owner
via **Settings → Collaborators**; everyone else contributes by fork + PR.
Please do not ask for direct push access in issues.

## Language contributions (Igbo / Yoruba / Hausa / Pidgin)
- Use the **Language phrase** issue template, or edit `data/intents.json`
  and the parser in a PR.
- For every phrase give: language + dialect/region if relevant, the phrase
  **with diacritics** and a plain-ASCII variant (users type both),
  literal meaning, the intent/action (e.g. `light.on`, `fan.off`,
  `door.open`, `scene.good_night`), and an example sentence.
- Mark whether you are a native speaker, fluent speaker, or learner.
  **Native-speaker review is required before merge** — if none is available
  yet, the PR stays open labelled `needs-native-review`; that is normal,
  not rejection.
- Respect mannerisms: greetings by time of day, respect forms for elders,
  regional variants are welcome — label them, don't overwrite others.
- No machine-translated phrase dumps without human verification.

## Code style
- Plain, readable JavaScript (no build step in the web prototype);
  2-space indent, semicolons, descriptive names.
- Keep the parser data-driven: phrases belong in `data/intents.json`,
  logic in `assets/js/parser.js`.
- Diacritic-insensitive matching must keep working.
- Comment *why*, not *what*. Update docs when behaviour changes.

## Tests
```bash
node tests/parser.test.js     # must pass before every PR
python3 -m http.server 8000   # manual check at http://localhost:8000
```
Add a parser test case for every new phrase/intent you add.

## Safety & privacy rules (non-negotiable)
- **No secrets in the repo** — no API keys, tokens, passwords, Wi-Fi
  credentials, device codes, or personal data. Use `.env.example`
  placeholders; real values stay local.
- Learning is **opt-in and local-first**: no covert recording, no sending
  household audio/activity to a server without explicit consent and a
  documented purpose. See `docs/LEARNING_AND_PRIVACY.md`.
- Hardware: mains/generator wiring guidance must carry electrician-only
  warnings. No unattended generator auto-start designs.
- Never present simulated devices as real control; be honest in UI/docs.
- Security issues: do not open a public issue with exploit details —
  contact the owner privately first.

## Commit messages
Short imperative subject, e.g. `Add Hausa fan phrases with tests`,
`Fix Pidgin scene matching`. Reference issues (`#12`) where relevant.

Thank you — ẹ ṣé, nagode, daalụ, thank you well-well. 🙏

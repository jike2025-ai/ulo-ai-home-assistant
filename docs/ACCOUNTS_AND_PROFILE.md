# Accounts, profile, settings & self-learning

Ụlọ AI is a professional product, so the app now has real account
structure: a welcome-first entry screen (introduction, then register /
 sign in / guest), a feature-limited guest mode with no time limit, a user
profile, settings, and a self-learning profile connected to the account.

## Honest status: local-first simulation

There is **no Ụlọ account server yet**. In this prototype, accounts are
stored only in the browser's `localStorage` on this device
(`ulo-accounts-v1`). That means:

- An account created here works on this device/browser only.
- There is no email verification or password-reset email yet.
- Clearing browser data deletes the local account.
- **Do not reuse an important password here.**

Phase 2.3 (store app) replaces this with server accounts: email
verification, password reset, secure sessions, household invites, and
end-to-end-encrypted sync of profile/learning between phone and Bridge.

## Password security

Passwords are **never stored in plaintext**. Each account stores:

- a random 16-byte salt, and
- a **PBKDF2-SHA-256** hash (210,000 iterations) of the password.

Sign-in re-hashes the entered password with the stored salt and compares
in constant time. The public profile object shown in the UI never
contains the salt or hash. Change-password and delete-account both
require the current password.

## Roles

### Guest (limited features, no time limit)

- Starts instantly, no email; **no time limit** — guest access is
  limited by features, not by the clock.
- Can: control devices, run scenes/routines, Smart TV, gestures/sound/
  taps, Ask Ụlọ, view the camera.
- Cannot: pair a phone, use the personal assistant/reservations, create
  routines, arm/disarm the alarm, edit profile/settings, or teach/learn.
- Nothing personal is kept; ending guest mode returns to the welcome screen.

### Member (registered account, full access)

- Sign up with name, email and password; session lasts 30 days.
- Everything a guest can do, plus phone pairing, personal assistant,
  reservations, routine creation, camera/alarm control, profile,
  settings and self-learning.

Gated actions explain themselves: *"🔐 Pair phone is for registered Ụlọ
members…"* and point to Profile → Create account.

## Profile

Display name, preferred name (used in greetings), default language
(Igbo/Yorùbá/Hausa/Pidgin/English), home name, city, household role and
avatar (initials + colour). Profile language and settings language stay
in sync; per-utterance language auto-detection still overrides the
default for each reply without rewriting it.

## Settings

Default language, voice replies, wake-word listening, notifications,
quiet hours, temperature unit, self-learning on/off, routine
suggestions and personalization.

## Self-learning profile connection

Learning is **opt-in** (off until the member switches it on) and tied to
the member profile, so each household member's Ụlọ learns them
separately. Guests never learn.

What is recorded is counts, not transcripts: languages used,
devices/scenes touched, active hours, and phrases the member explicitly
teaches ("when I say *emechie ụlọ*, lock up and arm Home"). From that,
Ụlọ derives insights and suggestions — e.g. *"You mostly talk to Ụlọ in
igbo — make it your default?"* or *"You run good-night around 22:00 —
turn it into a routine?"* Suggestions are offered, never silently
applied. **Forget everything** wipes all learning instantly; deleting
the account wipes profile, settings and learning with it.

See also [LEARNING_AND_PRIVACY.md](LEARNING_AND_PRIVACY.md).

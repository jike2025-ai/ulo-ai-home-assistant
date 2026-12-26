# Feedback & analytics — privacy first

Philip Nuhu's LinkedIn feedback (Dec 2026): Pidgin replies must stay in
Pidgin all the way through. We audited the demo/app Pidgin strings, fixed
drift into formal English, and added `tests/pidgin-consistency.test.js`.

## How feedback works now
- In-app / demo links to GitHub feedback + language-phrase issue templates,
  and a mailto fallback. Voluntary only; nothing is auto-sent.
- A local "commands tried" counter (localStorage `ulo-try-count`) shows each
  tester their own count on their own device. It is never transmitted, so
  the project cannot see it — it is for the tester, not analytics.

## What we can and cannot count on GitHub Pages
- GitHub Pages serves static files with **no visitor analytics**: we cannot
  see how many people opened the demo/app, clicked a link, or tried a
  command. There is no server log available to the project.
- What we *can* see: LinkedIn impressions/reactions/comments on posts,
  GitHub repo traffic (views/clones, repo only — not the Pages demo),
  and voluntary feedback issues/emails.
- A real counter would need a third-party analytics service (account,
  possible cost, cookies/consent, privacy policy). Not added: no signup,
  no spending, no invasive tracking for a prototype. Revisit at pilot
  stage with a privacy-friendly, cookieless option and clear notice.

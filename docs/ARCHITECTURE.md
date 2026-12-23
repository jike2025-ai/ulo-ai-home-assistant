# Architecture
Layers: App (web now, mobile later) → NLU (rule seed → trained Igbo model)
→ Core (scenes, energy/load-shedding, safety interlocks, audit log) →
Bridge (local-first hardware) + Cloud adapters.
Principles: local-first control (works when internet/NEPA fails), explicit
confirmation for gate/lock/generator actions, no voice data leaves the home
without consent, every device action logged and reversible where possible.
Safety: never auto-start a generator unattended without CO/ventilation
checks; gate/lock commands require authenticated user; rate-limit commands.

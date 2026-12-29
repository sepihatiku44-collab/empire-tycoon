# Phase B — Real-engine harness feasibility audit

## Confirmed source paths (`src/economy.ts`)

- Mutable state is created with `let S:State=fresh()`.
- `CLOCK` is a module-level object; `CLOCK.now()` delegates to `Date.now()`, while `CLOCK.ready` depends on `HOSTED`.
- `A.buy` and `A.up` mutate `S` and schedule work through `startWork`. They reject unavailable Builder Slots; `A.buy` also checks plots, HQ and cash.
- `finishBuilds()` uses `CLOCK.now()` to finish scheduled jobs, clears `fresh` and upgrades building levels.
- `tick(dt,paid)` advances `S.t`, processes construction, industry, sinks, business income and logistics trips.
- `upkeepStep(day)` is a separate calendar-driven path, not automatically called in the `tick` function shown above.

## Harness implications

A faithful progression run must control both **wall clock** (construction, calendar) and **game seconds** (`tick`). Advancing only `tick(dt)` would omit construction completion if `CLOCK.now()` does not move. Advancing only wall clock would omit earnings. Daily wage/repair logic must also be explicitly driven at the proper calendar boundary.

Before running scenarios, implement a test-only adapter that isolates `S`, `CLOCK`, deterministic randomness and storage/network side effects; verify legal plot IDs and actual action paths. No simulated earnings or Level 60 ETA is claimed yet.

## Guardrails

No edits to gameplay, persistent saves, Cloud Save, Diamonds, Builder Slots, or Fleet limits. Keep PR #30 Draft until tests and CI pass. Physical iPhone verification is still outstanding.

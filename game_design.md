# EMPIRE TYCOON — GAME DESIGN & MOBILE LIVE OPS
Version: 1.0 proposal (28 Dec 2026)
Repository: sepihatiku44-collab/empire-tycoon
Status: Implementation roadmap, not a claim that every feature is already shipped.

## 1. Vision
A mobile-first, persistent 3D business sandbox where a player grows from one shop to an interconnected island and eventually a global company. The game should remain fun for years because new choices, rivals, projects and competitive events reshape the economy—not because timers grow endlessly.

### Non-negotiables
- Build on the EXISTING TypeScript + Three.js + Python-generated geometry + single-page GitHub Pages + Supabase stack.
- Never wipe or overwrite existing players' `empire-tycoon-v1` saves. Use additive optional fields, migration/defaults and automated regression tests.
- Preserve existing industry, shipping, HQ, investments, mayor tax, disasters, space and calendar systems. Do not replace working systems with toy demos.
- Keep the free economy playable. No paid advantage or hidden gambling. Existing gem sales remain disabled unless the owner explicitly re-enables them.
- A full gameplay action must work with one hand on a phone, 44px+ hit targets, safe-area insets, responsive portrait/landscape.
- Offline solo play may continue as currently supported; server-authoritative competitive rewards and world events must require connectivity.

## 2. Existing code orientation
- `src/economy.ts`: balances, state, economy; `src/game.ts`: save, UI, input and main loop.
- `src/world.ts`, `src/buildings.ts`, `src/models.ts`, `src/materials.ts`: 3D world.
- `src/trade.ts`, `src/harbour.ts`: supply chain and logistics.
- `src/calendar.ts`: existing ten rotating daily events and five weekly events.
- `src/cloud.ts`, `src/guard.ts`, `supabase/functions/save`: cloud authentication/validated saves.
- `src/page.html`: existing responsive HTML/CSS and `build.sh` assembles `docs/index.html`.
- Preserve the current server-clock use (Asia/Kuala_Lumpur) and idempotent claim semantics.

## 3. Three core upgrade pillars

### A. District customers and footfall
Every retail plot has a district profile: residents, office workers, tourists, industrial staff, and transport passengers. Visitor waves follow a predictable local day (morning commute, lunch, evening and weekend). Shop type, price tier, nearby offices, roads, events and rivals change expected visits.
- Player chooses `Budget`, `Standard`, or `Premium`; each has demand, margin and satisfaction trade-offs.
- Customer traffic is simulated in aggregates, not one pathfinding NPC per person.
- Players see forecast before buying; the calculation is deterministic and inspectable.
- Profits must integrate with `incOf` through a bounded modifier (initial target ±10%; balance using simulation).
- No invisible daily penalties to existing saves. Roll out with opt-in or neutral baseline until validated.
- UI: "Footfall today", peak times, buyer types, customer satisfaction, price tier, and comparison against district.

### B. Reactive AI competitors
Rivals maintain a compact state machine: expansion, price response, marketing, product specialization, and truce.
- On nearby player discount, rival may respond with a temporary promotion or free delivery.
- Add clear intent and cooldown; rivals should never permanently eliminate beginner cash flow.
- Give player counters: advertise locally, differentiate products, negotiate, relocate, acquire.
- Tie AI to existing rival system, `src/economy.ts` rival cut and `src/game.ts` display.
- When offline, no surprise punishment from rivalry timers. Keep deterministic tests and bounded losses.

### C. Community infrastructure
First shared landmark: Starter City Lighthouse.
- Three stages: pier, tower, lit beacon. Each is visually distinct and remains on the island after completion.
- Supply sinks: timber, steel and glass, donated from existing non-premium stock.
- Solo contributions work offline. Shared totals are online-only and server verified; never trust a client-submitted total or adjust players' inventory twice.
- An explicit "Sync contribution" action; idempotency key, atomic inventory verification, one-way progress, no accidental double-deduction.
- Any progress due to other players is read-only until a valid server response.
- If database migration isn't deployed, show "Solo project"; do not falsely say community progress is synchronized.
- No gems or real-money rewards. Permanent civic prestige/cosmetic city upgrades only.

## 4. Daily / weekly / seasonal retention
**Daily (5–15 minutes):** Collect, examine today's market, complete one quick objective, make one trade-off.
**Weekly (30–90 minutes):** One four-stage supply-chain challenge, district competition or construction project.
**Monthly (3–5 hours):** A 4-week themed season with narrative stages, evolving economics, and personal milestones.
**Quarterly (8–15 hours):** A new region / industry route / permanent landmark with catch-up missions.
**Annual:** Year-in-review company report, optional veteran cosmetics, anniversary trade fair and one new systemic mechanic.

### Event rotations (52-week design)
13 themes × 4 weeks. Themes: Harbor Rush; Tourism Boom; Food Festival; Green Energy; Manufacturing Week; Logistics Race; Startup Season; Retail Expo; Airport Upgrade; Construction Drive; Space Trade; City Arts; Global Commerce. Each theme has four distinct objectives (forecast, source, dispatch, optimize), different modifiers and cosmetic reward visuals.
- Content data is versioned; static event definitions are separate from the engine.
- A seeded event generator must always provide at least three feasible solutions.
- No FOMO: missed weekly objectives are accessible as season catch-up until season ends; archives are replayable with cosmetic-only rewards.
- Leaderboards are optional; private solo progression is always valid.
- No reward claim from device time. Calendar and reward grants checked by the server.

### Additional event types (backlog)
Shipping puzzle; public tender; market crash recovery; tourist parade; factory shortage; contract auction; corporate takeover defense; port renovation; public transit week; district zoning referendum; artisan market; charity fundraiser; startup pitch; investor summit; innovation lab; clean energy transition; export expo; emergency reconstruction; billionaire showcase; airport cargo race; eco-island restoration; housing demand surge; tourism off-season; supply scarcity; cooperative harbor build.

## 5. Supply-chain event: playable first vertical slice
An isolated three-mode optimization puzzle:
- Player chooses how many trucks, trains and ships to dispatch within a constrained budget.
- Trucks are fast and low capacity, ships slower and high capacity, trains balanced.
- Contract has target delivery capacity and a maximum budget. Reward is an event medal / progression, not unvalidated main-game money.
- Generated puzzles are deterministic by time bucket and seed, so the same week gives comparable plans.
- UI explains why a plan succeeds/fails and compares capacity, cost and ETA. Never imply an invalid plan is valid.
- Store event medals separately from economic saves as a temporary vertical slice; server validation is required before multiplayer rankings/rewards.
- Touch-first controls, clear zero-state, close button, reduced-motion support.

## 6. Graphic overhaul
Direction: premium stylized tropical 3D city; readable from a small mobile camera, sunlit coast, colorful port and strong architectural silhouettes; NOT photo-realism at the expense of FPS.
- Replace repetitive "FOR SALE" billboards with subtle lot tint + one selected-lot label.
- Distinct zone palettes: commercial coral, office blue glass, industrial slate, residential pastel, port amber/teal.
- Improve window reflection, roads, shore gradients, landscaped paths, cargo ship wakes, distant haze, clouds and day/night rhythm.
- Level-of-detail: instanced repeated props; merge static geometry; cap shadow-casting lights; simplify distant foliage and interiors.
- Tap affordances: glowing outlines on selection, distance-aware labels, build preview silhouette, predictable orbit/pinch camera.
- Cinematic welcome art may be used at launch but do not force a heavy video preload.
- UI: bottom navigation, expandable command drawer, action sheets above iPhone home bar, no occluded primary action in portrait.

## 7. Mobile performance specification
- Target 60 FPS on capable devices, degrade gracefully to stable 30 FPS on low-end supported devices; measure real phones.
- Dynamic DPR 0.75–1.75; never use >physical screen pixel ratio without justification.
- Throttle map labels, animation particles and shadows offscreen; aggressively pause rendering on hidden tab.
- Track frame time p50/p95, draw calls, geometries, texture memory, load time and battery thermal performance.
- Test Safari iOS (including home-screen PWA), Chrome Android, landscape and portrait at 320–430 CSS px width.
- No unintended page scroll, modal footer hidden under bottom nav, or 300ms tap delay.
- Respect reduced motion, color contrast and text scaling; no tiny unreadable font in essential financial views.

## 8. Economy and live operations
- Event modifiers are capped and transparent; never alter existing income globally without simulation.
- Use telemetry only with consent; no collection of unnecessary personal information.
- Server-controlled live configurations with signed/versioned event windows. No insecure service role keys shipped to browser.
- Feature flags and staged rollouts; easy kill switch for faulty events without damaging saves.
- Cloud validation, RLS, race-safe rewards and idempotent RPCs. Test duplicate submissions/reconnects.
- Maintain an immutable economy rule version and deploy `supabase/functions/save/rules.js` in lockstep with client changes.
- No rewards for payment or pressure-based streak loss. Free player has meaningful long-term progress.

## 9. Implementation milestones (do not skip validation)
M0 — Snapshot baseline: build, tests, visual screenshots, mobile profiling, save compatibility.
M1 — Standalone weekly supply-chain puzzle (no server economy writes), mobile UI and deterministic tests.
M2 — District demographics + price tier preview; integrate profit modifier only after balance simulations.
M3 — Rival reaction state machine + counters and regression tests.
M4 — Lighthouse solo material donation, persistent models and offline tests.
M5 — Server-validated community project migration, RLS/RPC, idempotence, load/retry tests.
M6 — 3D graphic pass and LOD, actual-phone measurements, accessibility.
M7 — Season engine, 13 themes and catch-up plus safe leaderboard.
M8 — Long-term region/industry updates, analytics dashboard and calendar tooling.

## 10. Acceptance criteria
- `npm test` and `./build.sh` pass, or failures documented with actionable reproduction.
- Existing cash, building levels, ships, islands, HQ, gems and save migration unchanged by default.
- Event resets cannot be manipulated using device clock.
- Every new action has an explicit success, unavailable and recoverable-error state.
- Visual checks on real 320/375/430 px-wide phones; button interactions never hide behind navigation or safe area.
- 13 themes are distinct, repeat with evolving objective parameters and remain solvable.
- No simulated multiplayer represented as synchronized online multiplayer.
- PR includes changed-file summary, screenshots, FPS before/after, data migrations and rollback plan.

## Claude Code execution instruction
Inspect current files before edits; implement milestone by milestone, preserving structure and constraints. For each milestone: explain change, write tests, run tests and build, inspect phone screenshots, report unverified claims, keep changes on a feature branch and open a PR. Never overwrite live Supabase data or deploy a schema without explicit deployment approval.
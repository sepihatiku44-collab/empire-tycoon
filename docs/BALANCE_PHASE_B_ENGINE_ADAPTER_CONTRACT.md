# Phase B — Engine adapter integration contract

## Source inspected
`src/economy.ts` at production `main` (post PR #30).

The real game state is initialized by `const fresh=():State=>({...})` and `let S:State=fresh()`. The actual gameplay driver is `tick(dt,paid)`, with `finishBuilds()` tied to `CLOCK.now()`; `upkeepStep(day)` must be invoked on day transitions. `A.buy` and `A.up` enforce cash, plots, HQ, and available builder slots.

## Adapter acceptance criteria
1. Compile the actual `src/economy.ts` with its existing project TypeScript pipeline; do **not** evaluate source strings or maintain a second copy of economy formulas.
2. Inject or replace the clock **only in a test process**; never override browser clocks or production save paths.
3. Initialize isolated `fresh()` state for each scenario and reset any module-level auxiliary arrays/timers. Ensure zero network and storage side effects.
4. Drive legal `A.buy`, `A.up`, `A.hq`, `A.map` and fleet actions; advance both `tick(dt)` and `CLOCK.now()` for construction. Invoke `upkeepStep` on each calendar day.
5. Use seeded randomness for random market/tender events. Snapshot net worth, cash, level, business inventory, fleet, wages owed, construction queues, and simulated elapsed time.
6. Test save/reload parity, negative cash prevention and fleet max 10/category. Run CI before proposing any production formula changes.

## Current limitations
The existing `tests/helpers/balance-dual-clock.cjs` is an isolated scheduling utility. It is **not connected to actual engine state**. The numerical checkpoints and source guards do **not** prove Level 1–60 progression or player time-to-level.

No economy constants, Cloud Save, Diamond, Builder Slots, fleet cap or production game code changed in this phase.

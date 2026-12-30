# MAP-R5c — Economy & Cloud Save readiness (pilot feasibility)

**Release classification: planning and automated synthetic verification only.** No new island is registered or unlocked in production. All costs in this report are *unapproved hypothetical prices*, not game economy changes.

## Pilot selected: Tropical Paradise Island (reserved ID 18)

This pilot reuses the MAP-R5b candidate description, but **does not** attempt to implement tourism revenue, resort production, island terrain or actual Cloud Save migration. Its currently proposed HQ threshold is level 3, and the simulation additionally requires existing Global Business District (map ID 5) to be unlocked and the island to be discovered by an expedition. These two extra prerequisites are deliberately design assumptions and **are not supported by the current production `mapReady` implementation**; they must be implemented and reviewed before a production launch.

### Sensitivity matrix

The pilot cost band is **$0.8 billion–$4 billion**, with a notional midpoint of **$2.4 billion**. The standalone command `node planning/expansion-readiness.cjs` emits **12 synthetic sensitivity cases** (3 price levels × 4 cash balances) for cash $0.5 billion, $5 billion, $50 billion and $200 billion. A discovered, HQ-eligible, predecessor-eligible account with sufficient cash passes the notional gate; the same account without discovery always fails. The model *only* checks notional affordability and gate consistency. It **does not predict whether a real player can earn the money**, nor simulate construction, upkeep, production input chains, logistics rates, revenue, competition, inflation, real user account data or progression to level 60.

### Synthetic legacy-save check

`tests/map-r5c-economy-save-readiness.test.js` creates a **synthetic** v1-compatible object containing existing map IDs, plot `1:2`, a built business, cash, diamonds, fleet counts and expedition state. It JSON round-trips the object, probes proposed unlock conditions **without writing to it**, and verifies every field remains unchanged. It also asserts that the current game's `readSave` fallback for invalid map IDs and Cloud parser's v1/saved/cash guards are still present.

This is **not a replay of real Supabase Cloud Saves**, not a migration test across backend versions, and not proof of schema compatibility for an actually released map 18. Existing CI economy, game tests and cloud parity gates provide additional protection, but cannot substitute for a pre-release migration rehearsal using sanitized real-world save shapes.

### Production baseline invariants

- Existing 16 map registrations, costs, HQ levels and layouts remain unchanged; candidate 18 is absent from the runtime `MAPS` registry.
- Existing `A.mapReady` and `A.map` logic is untouched; no purchases, payments or map access can be triggered by the harness.
- No added `State` fields, Cloud Save writes, new `PLOT` IDs, production `GROWN` changes or new economy goods.
- Current fleet caps and premium currency must stay unchanged. The harness does not mutate either.

### Decision gates before MAP-R5d

1. **Economy simulation:** reuse real game formulas to model income, expenses, construction and unlock affordability across level 1–60. Compare the pilot with baseline late-game saves under several play-time assumptions.
2. **True save replay:** create *sanitized*, representative existing Cloud Save fixtures and verify actual game restore/serialize behaviour, including missing/future map IDs, unknown expedition state and interrupted saves.
3. **Unlock and expedition design:** select a non-conflicting explicit dependency rule for region 18; the existing map-ID predecessor rule is not suitable as-is.
4. **World and visual budget:** measure mobile map load, WebGL context recovery and dense-scene FPS on a physical iPhone before adding an island to live `MAPS`.
5. **Approval and rollout:** only then set an approved cost and build out `THEME`, `LAYOUT`, `WHERE`, `LAND`, `PLOTS`, trade values and new region content with a controlled feature gate and rollback.

**Outcome of this phase:** proposed unlock conditions and price sensitivity are verified in isolation, but **live map launch remains blocked** pending the four engineering/QA gates above.

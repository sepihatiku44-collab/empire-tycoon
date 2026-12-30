# MAP-R5e — Earned Progression & Interrupted Save Recovery

**Test-only milestone.** No production map, economic pricing, premium Diamonds, fleet caps, or Cloud Save schema is modified.

## Earned starter progression

The new suite `tests/map-r5e-earned-recovery-stress.test.js` runs the TypeScript-compiled production economy in an isolated Node VM. It starts from the actual `fresh()` state ($25,000), uses real `A.buy` to purchase a starter `shop1`, real `finishBuilds` for construction, real `A.up` for an upgrade, and real `A.hq` and `A.map(2)` to unlock Large Office HQ and Industrial Island using earned cash only. Income and upkeep use `tick(1000)` and `upkeepStep`, bounded to 365 standardized simulation steps; a failed wage payment fails the test.

**Limits:** As with earlier earned-progression regression tests, the simulation bypasses industrial/consumer sinks (`stepIndustry` and `stepSinks`) to isolate passive business earnings, overrides `known(2)` to simulate the existing discovery prerequisite, and advances the calendar by one day for each 1,000-second income step. This is **not** a real-world one-day earnings projection, full level 1–60 speedrun, or proof of the candidate-18 unlock cost.

## Interrupted save recovery

The suite executes the **actual compiled `readSave` function** against a synthetic v1 save saved while a construction job is pending. It checks that the unfinished job is retained; after advancing the synthetic clock to its original deadline, the job finishes once, and a second finish does not repeat. The same sequence is performed for an interrupted upgrade, ensuring the building moves from Level 1 to Level 2 exactly once. Missing legacy optional fields are filled by the existing restore path.

Corrupt version/nonfinite-cash saves are rejected. A synthetic save with a selected but unregistered region 18 falls back to map 1 and removes the unregistered plot. **Caveat:** the current game restore does not guarantee that `State.maps` is fully sanitized for unsupported IDs; a future migration design must explicitly verify/reconcile owned-map lists as well as `State.map`.

## Release blockers

- Test restore does **not** contact real Supabase accounts or emulate retries, network failures, conflicting cloud revisions, and server-side record writes.
- Full economic profitability across level 1–60, legitimate mid/late-game growth, taxes, player purchases, industrial supply chains and shipping remains unverified.
- Candidate region #18 is still not present in `MAPS`, `LAYOUT`, globe registries or production unlock logic.
- Physical iPhone Safari FPS, memory and context-loss verification remains outstanding.

**Decision:** retain **NO GO** for live region #18 until full progression/balance, sanitized Cloud Save recovery rehearsals, explicit unlock rules, and physical iPhone QA are complete.

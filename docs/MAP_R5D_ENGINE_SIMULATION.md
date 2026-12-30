# MAP-R5d — Production Economy Simulation & Save Restore Replay

**Status: test-only / release blocked.** No live map 18, pricing, player earnings, save schema, or unlock route is changed by this milestone.

## Scope and method
The new regression suite `tests/map-r5d-production-simulation.test.js` executes **TypeScript-compiled production `src/economy.ts`** in a sandboxed Node VM. Unlike MAP-R5c's hypothetical cash-to-price ratio, this test invokes live game formulas `bizIncome()`, `wagesDue()`, `tick(120)`, `upkeepStep(day)`, `level()` and `priceOf()` for three synthetic business portfolios for 365 simulated day steps. It records simulated earned cash, per-day wages, arrears and first date affordable at the pilot candidate's *unapproved* $0.8B / $2.4B / $4B prices.

The test also extracts the **actual compiled `readSave` function** from `src/game.ts`, combines it with the real compiled economy, and checks legacy v1 restoration with missing optional fields, preservation of an existing company building and mixed fleet caps, and fallback behaviour when a synthetic save references an **unregistered** map 18 and an invalid map-18 lot ID. This is stronger than comparing JSON strings, but it does not contact Supabase or perform an authenticated Cloud Save replay.

## What this does NOT establish
- **Not an earned progression simulation:** three synthetic portfolios have pre-existing developed businesses and HQ/regions for controlled comparisons. They are **not** assertions that a new player can build them or reach level 60. These portfolios are artificially provisioned test inputs.
- **Not calibrated playtime:** each modelled day uses one `tick(120)` interval and a single `upkeepStep`. It is a standardized 365-step sensitivity test, not 24 hours of actual gameplay per day or an exact real-time earnings forecast.
- **Not complete economy stress:** production chain input goods, live competitors, real operations, transport throughput and player cash purchases are not modelled; production `stepIndustry` and `stepSinks` are explicitly replaced with no-ops to focus on company passive earnings and payroll.
- **Not real Cloud data:** no production saves are queried, copied, mutated or uploaded; only representative synthetic v1 fixtures are replayed.
- **Not actual new-map compatibility:** when the map is unregistered, `readSave` intentionally falls back to Starter City and drops invalid future lot entries. New map IDs require controlled migration and rollout tests after registration.

## Release gates that remain
1. Validate affordability under actual legitimate fresh-game earned progression and complete production expenses, supply chains and taxes.
2. Test sanitized representative Supabase Cloud Save snapshots in a staging environment with recovery and conflict scenarios; preserve fleets, premium Diamonds and original lot IDs.
3. Approve an explicit HQ/predecessor/expedition gate for candidate 18, then add complete registries and world assets together behind a controlled release flag.
4. Run physical iPhone Safari visual, WebGL context-loss, memory and FPS validation.

**MAP-R5d outcome:** real engine partial-economy and readSave compatibility checks, with no change to gameplay. A production release decision for Tropical Paradise Island remains **blocked**.

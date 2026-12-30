# MAP-R5b — World Expansion Blueprint (design review only)

## Existing production baseline
The current game has **16** registered playable/expedition islands in `src/economy.ts` (`MAPS` and `LAYOUT`), including the existing Starter City, Industrial Island, Metropolitan City, International Port, Global Business District, resource islands, and expedition islands. Do not overwrite or reuse map IDs 1–16.

The **globe** uses `WHERE`, `LAND`, `THEME`, procedural island meshes, navigation, fog and expedition discovery; the world uses `LAYOUT`, `PLOTS`, `GROWN`, and built plot IDs. `MAPS` drives unlock pricing, HQ requirements, trade multipliers and related economic formulas. The Cloud Save system stores `State.maps`, `State.map`, `State.b`, `State.exp.known`, fleet data and more. In-place edits to existing plot numbering or region semantics may break saved accounts.

## Proposed expansion candidates
All figures are **provisional design hypotheses, not live costs**. JSON metadata is stored in `planning/world-expansion-candidates.json` and is intentionally excluded from the runtime build.

| Reserved design ID | Region | Concept | Hypothetical HQ gate | Indicative initial cost band |
|---|---|---|---|---|
| 17 | Highland Tech Valley | Hydropower, semiconductor and alpine technology campus | HQ 4 | $5–15 billion |
| 18 | Tropical Paradise Island | Resort, tourism and marina economy | HQ 3 | $0.8–4 billion |
| 19 | Solar Desert Megapark | Solar arrays, battery storage and desert industry | HQ 4 | $6–18 billion |
| 20 | Aerospace City | Aircraft industry and research campuses | HQ 4 | $12–40 billion |

These costs are **not approved**. Existing map progression is not simply an ascending map-ID chain for free/resource islands. Before launch, every candidate must have an explicit accessibility dependency model and a balance simulation. HQ level by itself is not an adequate unlock gate.

## Required engineering sequence
1. **Freeze the production contract:** snapshot map IDs, old `PLOT` IDs, `LAYOUT`, `GROWN` and current Cloud Save state shape, and verify 16-region parity. Any new map starts with distinct IDs and no edits to existing IDs or lot order.
2. **Economy model and simulation:** assess new land prices, business categories, district competition, construction cost, item production, operating expenses, transport income, upgrade curves, the full Level 1–60 progression, affordability and source parity. Benchmark each proposed region against existing late-game cashflows and avoid new resource-chain dead ends.
3. **Unlock rules and expedition visibility:** select HQ and predecessor requirements *explicitly*; preserve known/unknown fog and expedition progression, prevent direct purchase of undiscovered regions, and handle old saves that lack the new region. Define rollback and recovery behaviour.
4. **World plumbing:** add `THEME`, `LAYOUT`, `GROWN`, `WHERE`, `LAND` and world/globe asset treatment together. Build one map at a time on the existing lazy-loaded scene, instead of loading four new high-density regions simultaneously.
5. **Save & cloud verification:** old saves must restore unchanged, regions become visible only when permitted, never remove or rewrite existing buildings, and never create premium currency or fleet cap side effects. Retain **10 trucks total, 10 trains total and 10 ships total** regardless of model.
6. **Mobile graphics gates:** use instancing, reusable geometry, texture limits, quality flags, and the existing `?renderStats=1` overlay. Compare iPhone Safari FPS, peak GPU memory and context-loss recovery before rollout; physical device tests are still required.
7. **Controlled release:** stage each candidate behind an explicit availability flag only after migration, economy, Cloud Save and QA checks; avoid claims of availability until it appears in the actual game.

## MAP-R5b deliverable
This change is a **reviewable design artefact and automated registry guard**, not a new island release. It does not update gameplay, UI, Cloud Save, build scripts or map costs. No user account needs a migration for MAP-R5b itself.

## Proposed decision gates for MAP-R5c
First complete the economy simulation and Cloud Save replay for **one** new region. Review unlock dependency and mobile rendering before committing production `MAPS` registrations. Tropical Paradise Island may need extra scrutiny because a resort mechanic already exists; Highland Tech Valley may need new manufacturing inputs. These are risks to resolve, not approved features.

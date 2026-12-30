# MAP-R6C — Region Management (review build)

## Audit and data provenance
- World Map region panel: `src/globe.ts`; visual styles: `src/page.html`.
- Registered regions, HQ levels, base unlock costs and per-map plots: `src/economy.ts`.
- Occupied buildings: `S.b` by plot ID, which only counts registered buildable plots (excludes HQ and water).
- Region building income is calculated from the existing `incOf(id)`, including existing in-game modifiers. It does **not** claim to cover transportation, global income, costs or net profit.
- `b.done` denotes construction or upgrade work in progress (zero when complete). The dashboard displays both groups.
- Unlock eligibility continues to use existing `regionRequirement`, `S.hq`, `S.maps`, and `S.cash`; actual transaction still goes through existing `ACT.unmap` / `A.map` only.

## Changes
1. Region dashboard: developed plots, existing building income, completed buildings, work in progress, proportional development bar and existing commercial / industry / port / other capacity.
2. Read-only, explicit HQ, previous-region (where applicable), cash requirement rows, and unlocked/locked status.
3. Guarded Starter City to avoid referencing map 0 as a predecessor; acquired regions show owned state even when current cash is below historical unlock cost.
4. Responsive compact two-column cards and progress bar, with narrow-device fallback.
5. Execution tests extract the actual TypeScript-compiled helper functions and verify derived statistics, first-region logic, unlock prerequisites, privacy and no save mutation.

## Scope / release gates
- This branch depends on unmerged R6B PR #77, which depends on unmerged R6A PR #76.
- No new regions, unlock thresholds, resource spending, transactions, Cloud Save, Diamonds or save schemas.
- **Region #18 remains absent and locked.**
- PR remains draft. CI verification is necessary but not sufficient: physical iPhone Safari visuals, keyboard and interaction/performance QA are still required before approval.
- No merge or deployment is authorized.

## CI staging
The draft PR may briefly target `main` solely to run the existing main-only PR workflow. After CI, restore the stacked base to `feature/r6b-globe-rendering`. This never authorizes deployment.

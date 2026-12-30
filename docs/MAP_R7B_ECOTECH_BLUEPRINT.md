# MAP-R7B — EcoTech Island conceptual blueprint

## Audit
- `src/economy.ts` stores the live `MAPS`, `LAYOUT`, `PLOTS` and `KINDS` used by game economics and Supabase validation.
- `src/world.ts` loads actual `LAYOUT` and `THEME` for 3D island generation. Installing proposed Region 17 there would require a separate save/guard/price rollout.
- R7A PR #82 provides *planning-only* future-region coordinates and globe survey controls. Region 18 remains entirely absent.
- No modifications to live economy, Supabase Cloud Save, gem wallet, region purchase logic, shipping or island meshes.

## Implemented R7B foundation
- `src/ecotech_blueprint.ts`: immutable conceptual 8×8 zoning sketch (64 design cells) with water, nature reserve, offices, clean industry, renewable generation and ports.
- Eight descriptive building concepts: Solar Farm, Offshore Wind Park, Battery Storage, Green Hydrogen Plant, Recycling Center, Clean Energy Research Campus, EcoTech Operations Hub, Low-Emission Port.
- Concept dependencies documented as design inputs; **no prices, yields or income boosts are live**.
- `src/globe.ts`: region-17-only read-only diagram and building concept cards inside R7A survey. Selecting the site rotates the globe camera; no new active map or building assets.
- `src/page.html`: compact mobile CSS zoning legend and concept cards.
- Metadata compilation order in `tsconfig.json` and `build.sh`.
- Deterministic executable tests for zoning counts, reserved Region 18, no store purchases, no Cloud Save mutation, no premium wallet changes.

## Proposed next gate
1. Review nature preserve ratio, land zoning, exclusive assets and power balancing formula.
2. Define real plot IDs and price balancing without destabilizing existing lot assignments, with migration plan and save validator compatibility.
3. Authenticate staging Supabase two-device Cloud Save, real gem ledger and recovery; verify on physical iPhone Safari including GPU and touch.
4. Enable active Region 17 **only in a separate release approved after all gates**. Region 18 remains NO GO.

Draft branch depends on unmerged R7A PR #82. Do not merge or deploy without explicit user instruction.

## CI staging
The repository's PR workflow targets `main` only; PR #83 may temporarily point to `main` for full-stack tests, then must return to R7A before ending. Do not merge or deploy.

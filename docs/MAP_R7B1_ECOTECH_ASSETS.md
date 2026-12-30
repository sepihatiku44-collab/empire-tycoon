# MAP-R7B.1 — EcoTech Building 3D Asset Prototypes

## Audit
- Existing game geometry is built through `Geo` in `src/models.ts`, with up to four material batches; `src/buildings.ts` provides the current live building models.
- Placing a building requires the live `KINDS`, `MAPS`, `LAYOUT`, `PLOTS` and save-guard logic. This release **does not** register any EcoTech asset in those systems.
- The R7B blueprint is strictly concept-only, with no actual Region 17 unlock. Region 18 remains NO GO.

## Implemented
- Eight reusable geometry-prototype constructors in `src/ecotech_assets.ts`: solar farm, wind park, battery storage, green hydrogen, recycling center, research campus, operations HQ and low-emission port.
- Uses the game's own `Geo.box`, `Geo.cyl` and `Geo.at` batching operations, with restrained mobile/desktop detail budgets. Prototype geometry is only instantiated when a future approved viewer calls `buildEcoTechAsset`.
- Metadata includes dimensions, accent colors and 3D design features; Region 17's read-only World Map catalogue now labels the prototypes clearly.
- Tests execute all eight asset constructors against a deterministic geometry collector and assert finite/limited operations, mobile budgets, matching blueprint IDs, immutable gameplay and region locking.
- `tsconfig.json` and `build.sh` load the prototype module before the World Map view.

## Known limitations and release gates
- The previews in the World Map are currently **text/specification cards**, NOT live 3D render thumbnails. The geometry prototypes are authored but deliberately not mounted in the active game scene to avoid rendering cost and save migration.
- Some dimensions are concept scale. Final geometry must be reviewed for silhouette, ground alignment, collisions, materials, lower-end iPhone GPU performance and 3D visual fidelity before it is used.
- Real purchases, production yield, upgrades, energy networks, shipments and region unlock mechanics require an independently approved implementation.
- Cloud Save staging conflict/recovery, premium Diamonds ledger, and physical iPhone Safari testing are outstanding. Region 18 NO GO.
- PR is stacked on unmerged R7B PR #83, which depends on R7A PR #82. **Draft only; no merge/deploy without explicit approval.**

## CI staging
The existing PR test workflow listens only to pull requests targeting `main`. PR #84 temporarily targets `main` to verify the full R7A–R7B.1 stack, then must be restored to `feature/r7b-ecotech-island-blueprint`. The draft must not be merged or deployed.

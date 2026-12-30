# MAP-R6A — World Map UI Redesign (review build)

## Audit
- Real globe renderer / labels / map actions: `src/globe.ts`.
- UI shell, responsive sheet, safe-area: `src/page.html`.
- Existing map costs, registered regions and plot classes: `src/economy.ts`. Region #18 has no live entry.
- Cloud Save and premium ledger: **not modified**.
- The current 3D globe draws multiple text sprites every frame without screen-space collision control; phone map picker was a long horizontal region strip.

## Changes
1. Region navigator uses existing registered `MAPS` as source; compact numbered region rail with open / locked / unexplored presentation.
2. Search matches names **only for already discovered islands**; non-discovered names render as `Unknown island`, including DOM accessibility names.
3. Clear two-column accessible touch region cards on phones and narrow one-column fallback. Search target at least 44px, safe-area preserved.
4. Globe screen-space label deconfliction with selected region priority, edge clipping and panel occlusion. No additional label creation in the frame loop and no renderer/material pipeline changes.
5. A toggle to a compact Map peek state; existing swiped full-size sheet remains available.
6. Targeted Node regression tests that execute the compiled picker and verify no owned-map mutation, undiscovered information leak or Region #18 activation.

## Non-goals / remaining QA
- No new territories, pricing, spending, unlock order, construction, Cloud Save or Diamonds changes.
- No GL texture/lighting/planet overhaul; that belongs to R6B.
- UI tests run against generated JS and source; a physical iPhone Safari touch / visual check remains necessary.
- PR is draft and **must not be merged/deployed** until user confirmation.
- Region #18 remains planning only / locked pending separate Cloud Save and iPhone physical gates.

## R6A mobile QA hardening (follow-up)

- Fixed a CSS rule cascade collision: legacy mobile globe panel height now explicitly excludes `.map-peek` so 28dvh compact view can work.
- Preserved region search text, focus and caret location when background status redraws the Map panel; UI changes are not persisted into game saves.
- Reset `.map-peek` on screen transitions to prevent other panels inheriting globe-only layout.
- Added reduced-motion rule for sheet animation and explicit touch behavior for region rail.
- New regression tests: `tests/map-r6a-mobile-hardening.test.js`.
- **Physical iPhone Safari remains UNVERIFIED.** Automation validates source contracts and build but cannot certify gestures, rotation, notch safe area, screenshot layout or real FPS.

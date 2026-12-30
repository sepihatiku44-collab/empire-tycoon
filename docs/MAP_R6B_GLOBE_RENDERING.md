# MAP-R6B — Adaptive Globe Rendering

## Base and scope
- Based on the **unmerged** R6A branch `feature/r6a-world-map-ui`. Review R6A before accepting R6B.
- Only `src/globe.ts` changes the renderer. No changes to economy, save, wallet, map registry, region unlocks or island discovery.
- The live registered Region #18 remains absent; the region is **NO GO**.

## Renderer audit
The globe previously used three independent 144×96 sphere geometries, 1,400 star vertices, uniform 20×72 island topology, and a near-full-opacity procedural cloud shell. All were set up at scene creation, irrespective of device size.

## Implemented
1. Deterministic `globeQualityProfile(width,coarse,reducedMotion)`: low-power mobile and desktop budgets, read once at scene construction.
2. Shared unit sphere geometry for ocean, cloud shell and outer atmosphere, independently scaled to existing radii, preserving the existing shader normals.
3. Mobile island grid 12×40 instead of 20×72; desktop preserves prior island grid. Same landmarks, positions, discovery fog and navigation.
4. Ocean shallow-water/coast color boost and reused shoreline color in island vertex blending; no new mesh or draw call.
5. Mobile cloud opacity .57 vs desktop .68; cloud rotation stops when reduced-motion is preferred.
6. Star count 520 mobile vs 1,200 desktop; avoids additional per-frame allocations.
7. Automated Node tests for profile, shader/mesh budget contracts, discovery fog, and locked Region #18.

## Boundaries
- Adaptive selection occurs at initial app load. Dynamic resizing does not rebuild the globe, intentionally avoiding GPU churn.
- Shader compile, memory usage and FPS **must be measured on physical iPhone Safari** before claims of improved real-device performance.
- This is an R6A-dependent **draft** PR. No merge, pages deploy, or Supabase deploy approved.

## CI staging
For pull-request CI, the draft base may temporarily target `main` because the workflow is limited to `pull_request: main`. Restore the dependency base to R6A after verification. This never authorizes a merge or deployment.

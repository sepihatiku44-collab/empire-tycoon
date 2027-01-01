# Building Visual Overhaul R1 — Implementation Contract

Status: design/audit stage; no production rendering changes in this commit.
Branch: feature/building-visual-overhaul-r1

## Audited baseline
- src/buildings.ts: procedural storey/block, curtain wall, signs, awnings, rooftop plant, side equipment, fire escapes and architectural trim.
- docs/RENDERING_PIPELINE_ROADMAP.md: Three.js WebGL, ACES, day/night, PCF shadows, mobile GPU budget, diagnostics with ?renderStats=1.
- package.json: build.sh and TypeScript plus Node test suite.

## Scope
1. Improve geometry differentiation across residential, commercial, industrial, civic and headquarters archetypes. Keep current object identities, placement footprints, level semantics, economic values and saved object schema.
2. Add restrained facade depth: recessed doors, lintels, parapets, mullions, signage supports, rooftop HVAC, entrance canopies. Reuse existing Geo helpers and deterministic seeds. Avoid excessive draw calls.
3. Tune material palette for concrete, masonry, glass and metal with physically coherent roughness/metalness. Audit texture color spaces before altering them.
4. Night lighting: emissive window distribution keyed deterministically by building seed; warm commercial signs, cool office glazing, modest entrance accents. Prefer emissive materials over one real-time light per window.
5. Existing day/night and weather system remains authoritative; no new timers or persistent save fields. Do not force expensive bloom on mobile.
6. LOD and mobile fallback: decorative geometry tiered by existing quality settings; pool repeated materials and geometry where compatible.

## Acceptance and validation
- Screenshot comparisons for daylight, sunset, night, rain/storm at low and high building levels.
- Build and tests: npm test && npm run build.
- Measure ?renderStats=1 for dense map on desktop and physical iPhone Safari; compare draw calls, triangles, FPS and context loss.
- Verify gameplay interactions, lot picking, building upgrades, fleet limits, Cloud Save conflict/recovery, Diamonds and Region #18 NO GO.
- No merge/deploy until screenshots, CI and iPhone validation are reviewed.

## Suggested execution sequence
R1A: materials and facade detail on two representative buildings.
R1B: deterministic window/sign emissive at night.
R1C: expand across archetypes and introduce LOD.
R1D: benchmark, visual regression, QA and review.

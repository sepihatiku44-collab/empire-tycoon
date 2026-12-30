# MAP-R1 — Environment Visual Overhaul

## Production slice: street readability

This slice adds a small amount of procedural geometry to the existing city-grid road network: subdued curb-edge seams and narrow reflective lane boundary guides. They complement existing intersection signals, crossings and centerline marks.

**Deliberate limits:** The existing map terrain, business lot IDs, block dimensions, train rails, port geometry and road traffic routes remain unchanged. This change does not add purchasable plots, any persistence fields, new economy values, or Fleet slots.

### Visual constraints

- Keep markings clear at mobile camera zoom; no bloom or extra shadow casters for decorative lines.
- Maintain consistency with the existing road and pavement palette, avoiding neon striping.
- Avoid intersections and level-crossing conflict by drawing line guides only in short middle stretches.
- Use the existing procedural `Geo` batching, without independent meshes or per-frame updates.
- Verify on a dense map, at day and night, before claiming visual excellence.

## Roadmap

1. **MAP-R1a (this PR):** low-poly road/sidewalk surface polish and source regression tests.
2. **MAP-R1b (this PR):** original low-poly public park paths, seating and planters within existing park blocks; retain existing shoreline rocks, palms and port clearance. No extra animation or separate mesh per prop. Zone-dependent material palettes and shoreline refinement remain future work; visual output and iPhone performance are not yet validated.
3. **MAP-R2a (this PR):** animated instanced visual park visitors (8 mobile / 24 desktop maximum), using paths confined to public parks. These NPCs are decorative, not navigational AI; no company vehicle, economy, or save changes. Street pedestrians, smarter interactions and traffic decoration are future sub-phases requiring proper pathing and physical-device QA.
4. **MAP-R2b (this PR):** extend the two existing NPC instanced meshes with visual foot traffic along the inner sidewalk edges of commercial `s`/`L` blocks, sharing the existing global 8-mobile / 24-desktop NPC budget. Sidewalk paths oscillate within each block and do not enter vehicle lanes or intersections. No new pedestrian collision, traffic AI or saved state.
5. **MAP-R2c (this PR):** scale *visual* commercial walkers using existing player-owned Level 1–5 building data, 1–3 walkers per populated block with round-robin distribution, keeping the combined global maximum at 8 on mobile / 24 on desktop. Sidewalk walkers briefly pause at endpoints before reversing; no new AI pathfinding, traffic collision, save fields, or economy adjustments. Real-device FPS, screenshot and crowded-city checks remain to be done.
6. **MAP-R3a (this PR):** introduce Level 4 and Level 5 roofline crowns on finished player-owned Office buildings and the Shopping Mall; reuse the existing batched Geo mesh (no additional building draw calls). On mobile, omit optional outer pylons. Unfinished, fresh and lower-level buildings remain unchanged. This is not new purchasable Evolution, not a texture/model replacement, and does not alter save or building productivity. Full architecture variants and visual LOD remain later work.
7. **MAP-R3b (this PR):** add restrained Level 5 glass-and-metal facade fins and accent illumination to completed owned Offices and Shopping Mall. Use the existing geometry batching (no new Mesh objects) and omit secondary fins on mobile. The visible treatment is architectural polish only, not a building model replacement, revenue change or Evolution purchase. Visual QA and physical iPhone checks remain unverified.
8. **MAP-R4a (this PR):** add a single batched, transparent wet-asphalt highlight overlay along existing road corridors, dynamically tied to storm level and night lighting. Highlights disappear in dry weather; iPhone and Saver settings reduce the effect. No screen-space reflections, ray tracing, extra render pass, collision or save changes. Physical iPhone and screenshot validation remain outstanding. Future MAP-R4b may introduce rain puddle normals and physically based wet-surface response only if GPU budget permits.
9. **MAP-R4b (this PR):** deterministic shallow puddle patches and compact reflective-style glints in the existing road highlight Geo batch, with an 8-puddle mobile / 24-puddle desktop cap. Puddles appear only when the existing weather sheen is visible and stay in mid-block roads away from pedestrian crossings. No new render pass, liquid simulation, actual reflected scene geometry, collision, save or economy changes. Real iPhone performance and visual QA remain unverified.
10. **MAP-R5a (this PR):** show an information-only Region Preview on the existing globe for already-discovered islands: buildable lot counts by category, HQ requirements, unlock order and existing costs. It reads registered MAPS/PLOTS; undiscovered expedition islands remain unknown. No new maps, lots, coordinates, prices, purchases, save fields or Cloud Save changes. New island creation is deferred pending backend economy reconciliation and mobile performance review.

11. **MAP-R5b (this PR):** freeze and verify the current 16 live maps, assess four proposed design-only world-expansion candidates (Highland Tech Valley, Tropical Paradise Island, Solar Desert Megapark, Aerospace City), and document unlock, economy, Cloud Save and iPhone performance gates in `docs/MAP_R5B_EXPANSION_BLUEPRINT.md`. Candidate metadata under `planning/` is excluded from production registries; no new live maps, lot IDs, economy prices, saves or gameplay UI.

12. **MAP-R5c (this PR):** run a design-only Tropical Paradise Island (candidate 18) affordability and HQ/predecessor/discovery sensitivity harness, preserve old maps and synthetic legacy save fields, and document unresolved production release gates. No runtime new island, unlock, migration, costs or production economy changes. See `docs/MAP_R5C_ECONOMY_SAVE_READINESS.md`.

13. **MAP-R5d (this PR):** execute the compiled production economy's passive income, wages, daily upkeep and level formulas across three synthetic business portfolios and 365 standardized test steps; replay actual compiled `readSave` on synthetic old/future-map save shapes. No real Supabase connection, new maps, approved pricing, production goods or gameplay edits; see `docs/MAP_R5D_ENGINE_SIMULATION.md`.

14. **MAP-R5e (this PR):** run the actual compiled production purchase/upgrade, HQ and Industrial Island unlock paths from a fresh account with earned cash; stress actual compiled `readSave` during interrupted starter construction and upgrades, including invalid version and future-map fallback. Synthetic offline regression only; no new region, Cloud Save server replay or physical iPhone validation. See `docs/MAP_R5E_EARNED_RECOVERY_STRESS.md`.

### Gates

Run the full TypeScript build, automated tests, save parity and GitHub Pages deploy. Check iPhone Safari with the opt-in `?renderStats=1` overlay and compare dense-map performance before extending decorative density.

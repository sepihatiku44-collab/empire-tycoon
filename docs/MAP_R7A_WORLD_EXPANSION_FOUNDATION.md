# MAP-R7A — World Expansion Foundation (planning-only)

## Audit of production implementation
- Live `MAPS` and `LAYOUT` in `src/economy.ts` register **16** playable regions (IDs 1–16).
- `PLOTS` and `PLOT` are generated only from `MAPS`; they are used in economy, construction, guard, and Cloud Save payload validation.
- `WHERE` in `src/trade.ts` defines 16 live navigation coordinates and determines routes, globe meshes, shipping and expeditions. Ocean GLSL contains an explicit 16-island uniform loop.
- `src/globe.ts` displays and allows camera control, sail and expeditions. `S.maps` / `S.map` are persisted Cloud Save fields.
- Supabase Cloud Save and premium Diamonds are independent and **untouched**.

## Implemented on separate feature branch
1. `src/world_expansion.ts`: immutable proposal catalogue for Regions 17, 19, 20–25. Region 18 intentionally omitted. No plot layouts, HQ requirements, costs or real unlock metadata.
2. Unique latitude/longitude and biome/economy concepts for eight future sites. `futureWorldCoordinates()` returns normalized planet positions (no render dependencies).
3. `src/globe.ts`: eight thin shared-geometry survey ring markers and a read-only World Map roadmap, clearly labeled **PLANNING ONLY / LOCKED**. Survey marker or accessible list selection rotates the camera to a proposed position, but does not set `GL.sel`, `ui.a`, `S.map`, buy/sail/explore state or save.
4. `src/page.html`: mobile survey cards. `build.sh` loads metadata before globe code.
5. Automated tests execute TypeScript-compiled metadata and verify no new live regions, no Region 18, no economy/save mutation, legacy shader/route invariance and touch UI.

## Hard safety gates
- **Region 18 = NO GO**. No Region 17–25 becomes playable in R7A.
- No `MAPS`, `WHERE`, `WANTS`, `LAYOUT`, `PLOTS`, `fresh()`, `readSave()`, Supabase function, wallet, fleet, shipment or expedition changes.
- No claim of actual undiscovered terrain: these are conceptual geolocated survey rings, *not* meshes or fog-discovered land. Adding actual regions would require a design approval, shader/island-capacity work, economic balancing and authenticated staging save verification.
- Mobile GPU/FPS and touch tests require **physical iPhone Safari** validation.
- GitHub PR stays Draft. Do not merge or deploy absent explicit authorization.

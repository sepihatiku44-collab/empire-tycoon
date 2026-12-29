# City Evolution — EV-01–EV-05 Design Specification

**Status:** design proposal; only EV-01 read-only full-map guidance is in this branch. No evolved buildings or new income formulas are available to players yet.

## Existing mechanics to preserve

- Buildings occupy fixed plot IDs with zone and footprint restrictions (`fits`); do not move or delete them.
- Standard upgrade levels are 1–5. Keep existing prestige and builder behavior intact.
- Current HQ levels, map unlocks, Cloud Save validation, player gems/Diamonds and Fleet caps (10 **total** Trucks, 10 Trains, 10 Ships) remain authoritative.
- A rival-held plot is occupied. Locked districts/maps should not be presented as full just because their plots are inaccessible.
- `build.sh` generates both the browser bundle and local Edge validator parity; this does **not** deploy the live Supabase Edge Function. See Issue #50.

## EV-01 — safe map-full notice (first implementation)

In the Build panel, detect zero free, **currently buildable** plots for the current map; include rival occupation and exclude HQ/locked or unusable lots. Show a non-modal card directing users to current Business/Upgrade and HQ menus. Avoid trapping players in a mandatory modal. Existing construction, purchasing, and Cloud Save flows remain untouched.

## EV-02 — Evolution eligibility and durable data (requires separate review)

Only completed, player-owned standard buildings at level 5 may evolve. Introduce an **optional**, backward-compatible per-building evolution tier in a future schema-reviewed PR. A pending evolution must survive save/restore and use existing builder capacity, construction timing and cash authorization. Never derive an evolution solely from full-map status. Supabase production validation must accept the new fields before any customer-facing evolution action is deployed.

## EV-03 — architectural concept catalogue

| Existing type | Advanced / Tier II | Elite / Tier III | Signature / Tier IV | Visual signature |
|---|---|---|---|---|
| Small / Medium / Large Shop, Mall | Modern retail pavilion | Mega Shopping Complex | Skyline Commerce Campus | Glass atrium, retail terraces, rooftop garden; controlled signage |
| Small / Large Office, Corporate Tower | Corporate glass tower | Twin Executive Skyscraper | Arcology Mega Tower | Stepped silhouettes, skybridge, glass fins, green terraces |
| Warehouse / Container Yard | Vertical Logistics Hub | Autonomous Cargo Nexus | Global Distribution Spire | Stackable bays, cargo elevators and animated conveyors |
| Garage | Smart Vehicle Depot | Mobility Operations Centre | Autonomous Fleet Campus | Repair bays, covered charging/dispatch lane; **does not** raise Fleet 10 limit |
| Train Terminal | Modern Intermodal Terminal | Hyper Rail Terminal | Global Rail Exchange | Track silhouette preserved, elevated platform and light canopy; **no** extra train count |
| Port Facility | Smart Port | Mega Smart Port | Global Maritime Exchange | Container gantries, blue-white control tower and quay lights; **no** extra ship count |
| General industrial factories | Smart Industrial Factory | Robotics Manufacturing Campus | Advanced Materials Complex | Clean rooflines, visible conveyor/robot cells, industrial piping |
| Agriculture / extraction sites | Precision Agriculture or Mining | Automated Resource Campus | Sustainable Materials Complex | Readable farm or extraction identity; contextual plant, conveyor and storage assets |

Each concept should remain recognizable from the original category at mobile zoom, respect its exact footprint and not occlude selection/highlight overlays.

## EV-04 — draft economy guards (NOT implemented)

- Prefer targeted capacity, throughput and operating efficiency benefits over unbounded global income multipliers.
- Model cash, net worth, payback, wages, repair burden, and time-to-build under normal and worst-case conditions using the existing `PAYBACK`, `INC`, `UPC`, `upkeepStep` functions.
- Provide an explicit cost/income/maintenance preview and clear rollback conditions **before** a purchase.
- Preserve hard 10-unit per-category Fleet cap; improved terminal or port changes throughput only.
- Prestige/signature buildings must have per-map limits, robust sell/refund semantics, and save-parity tests.

## EV-05 — mobile art and QA contract

- Stylized 3D with muted materials, strong silhouettes, low-cost window highlights and compressed textures.
- Shared materials and low-detail meshes at distance; disable decorative animation when off-screen.
- Prioritize physical iPhone Safari frame rate and touch target QA. Desktop test PASS alone is insufficient.
- Include night mode, model visibility/collision checks and repeated full-map rendering load test.
- All asset models must be original or licensed; do not use reference images as production textures.

## Release checkpoints

1. EV-01 UI visibility and regression tests PASS; verify GitHub Pages deployment.
2. EV-02 data and server-parity plan approved, migration and rollback tested against safe fixtures.
3. EV-03 first two categories ship behind a feature flag with original 3D assets.
4. EV-04 balance simulation and save migration regressions PASS.
5. EV-05 iPhone physical QA, accessibility, mobile performance and release checklist PASS.

No new evolution purchases or persistent fields should be merged before cloud/server rule compatibility is verified.

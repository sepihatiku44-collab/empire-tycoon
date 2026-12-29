# Phase A — Fleet and progression unlock audit

This is a **source-rule audit**, not a playthrough or a full-engine simulation. Reproduce guard checks with `npm test`.

## Source-derived constraints

- Fleet cap: `FLEET_MAX=10`, `SHIP_MAX=FLEET_MAX`; legacy ship saves are not automatically trimmed.
- Fleet capacity: Trucks use `4 * garage level`, trains use `terminal level`, ships use `port level`. These are **capacity prerequisites**, not a promise that buying a vehicle is always allowed; other rules and the 10-per-category cap still apply.
- Fleet contributes via `logiIncome()` and `logiAssets()`; Net Worth includes logistics assets.
- Buying a building requires an available builder, vacant plot, open map/district, matching zone/size, adequate HQ tier, and enough cash.
- Selected map prices and minimum HQ tiers:

| Map | Cost | HQ tier |
|---|---:|---:|
| Starter City | $0 | 0 |
| Industrial Island | $500,000 | 1 |
| Metropolitan City | $50,000,000 | 2 |
| International Port | $500,000,000 | 3 |
| Global Business District | $3,000,000,000 | 3 |

## Implications

- A simulated portfolio that purchases arbitrary plots or fleets without these gates is not representative of actual gameplay.
- Level 1–60 timing cannot be certified from isolated shop simulations; a real-engine scenario needs to model available plots, build timers, HQ progression, map unlocks, fleet income, wages, repairs, cash affordability and saved-state compatibility.
- Do **not** change map costs, vehicle limits, income multipliers or the level formula based on this audit alone.

## Safety gate

PR #29 remains draft. Production economy, Cloud Save, diamonds, Builder Slots and fleet limits are unchanged. Confirm CI for the final commit before considering a merge; a separate decision is needed before any gameplay rebalancing.

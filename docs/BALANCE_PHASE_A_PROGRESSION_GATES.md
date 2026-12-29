# Phase A — HQ, map and fleet progression gates

**Method:** Source-rule inspection plus regression assertions in `tests/balance-progression-gates.test.js`. This is not a time-stepped full-engine run and cannot establish actual Level 1–60 time-to-completion.

## HQ and map purchase requirements

| HQ tier | Upgrade cost | Additional gate |
|---|---:|---|
| 0 — Small Office | $0 | Starting tier |
| 1 — Large Office | $40,000 | Cash and HQ readiness |
| 2 — Corporate HQ | $8,000,000 | Cash and HQ readiness |
| 3 — Mega Corporate HQ | $800,000,000 | Cash and HQ readiness |
| 4 — Rocket HQ | $20,000,000,000 | Map 5 already owned |

Map purchases require minimum HQ tier, a known map, enough cash and (for non-free maps) ownership of the preceding map. This creates an important dependency: Map 5 is needed to unlock Rocket HQ, not the reverse.

## Fleet affordability and capacity

- Trucks, trains and ships each have a global maximum of 10 units in their category.
- Truck capacity requires Garage levels (4 slots per level); train capacity requires Terminal levels; ship capacity requires Port levels.
- A fleet purchase also requires cash; meeting capacity alone is insufficient.
- These rules are protected by source regression tests; the tests do not demonstrate that a player can afford the prerequisites at any given time.

## Unresolved simulation requirements

1. Execute legal build, upgrade, HQ, map and fleet purchase actions with the actual economy state and plot layout.
2. Include construction timers and Builder Slots, income, wages, repairs, unpaid wage penalty, offline caps and bonuses.
3. Record time-to-level, progression deadlocks, affordability gaps and Net Worth attribution through Level 60.
4. Verify Cloud Save and server validation parity before authorizing any production rebalancing.

**Release gate:** PR #29 remains Draft; no live constants, saved data or fleet limits changed.

# Phase 4 — Shop-only 30-day scenario results

Source: `scripts/balance-shop-simulation.cjs` at PR #28. Reproduce with `node scripts/balance-shop-simulation.cjs --json`.

**Important:** This is an isolated small-shop reinvestment model, **not** the full game engine, actual observed play, or a verified Level 1–60 ETA. All runs assume one builder, 60-second simulation steps, no taxes/wages, no trading, no Fleet, no other buildings, no offline cap, no unlock friction, and income that continues during an upgrade. The hypothetical earning fractions are not measured idle behavior.

| Scenario | Starter city shop plots | Effective earning fraction | 30-day net worth | 30-day level | Completed investment actions |
|---|---:|---:|---:|---:|---:|
| Constrained idle | 1 | 25% | $26,892,781 | 21 | 5 |
| Balanced | 3 | 60% | $193,956,175 | 26 | 15 |
| Active | 8 | 100% | $862,465,250 | 31 | 40 |

## Time-to-level in simulated days

| Milestone | Idle | Balanced | Active |
|---|---:|---:|---:|
| Level 5 | 0.20 | 0.05 | 0.02 |
| Level 10 | 0.75 | 0.16 | 0.07 |
| Level 15 | 3.67 | 0.56 | 0.16 |
| Level 20 | 20.23 | 2.86 | 0.68 |
| Level 25 | Not reached | 15.87 | 3.61 |
| Level 30 | Not reached | Not reached | 20.17 |
| Level 50 | Not reached | Not reached | Not reached |

## Interpretation

- Reinvestment in a single cheap building category alone cannot establish full-game Level 50 pacing.
- A larger portfolio and higher earning uptime increase the measured outcome substantially, but these variables change together, so the model cannot attribute the difference to one variable alone.
- The simulator's `invested` bookkeeping is a **simplification** of building value. Real `netWorth()` also includes other assets and may value upgrades differently.
- Do **not** change the Level formula or production building prices based on this simplified scenario.
- The next required model should execute the actual game engine with legal plots, unlocks, construction, building values, Fleet, wages, taxes, events and Cloud Save guard parity.

## Release decision

Keep PR #28 as draft. The existing UI improvement and diagnostics are covered by CI, but this model is not sufficient evidence to rebalance the live economy or certify a Level 1–60 target. No save migration, diamonds, or Builder Slot changes are authorized by this report.

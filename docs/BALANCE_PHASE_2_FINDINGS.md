# Economy Growth Balance — Phase 2 Baseline Findings

This is a **static, deterministic formula audit**, not a real-time gameplay simulation. It uses the source constants in `src/economy.ts` and is reproducible with `node scripts/balance-baseline.cjs` (or `--json`). Values below are rounded.

## Progression thresholds

The current level function is `max(1, 1 + floor(2 * log2(max(1, netWorth / 25000))))`.

| Level | Minimum net worth |
|---|---:|
| 1 | $25,000 |
| 10 | $565,686 |
| 20 | $18,101,934 |
| 30 | $579,261,876 |
| 40 | $18,536,380,024 |
| 50 | $593,164,160,152 |
| 60 | $18,981,253,124,851 |

These are net-worth thresholds, **not** predicted time to reach each level. Level 1 can also apply below $25,000.

## Marginal investment payback in minutes, including construction

Assumptions: starter-map multiplier 1, no event discounts or income multipliers, no wages, taxes, rival penalties, wear, idle downtime, or other businesses. Lv 1 is the initial purchase; Lv 2–5 are incremental upgrades. These are idealized payback periods for **additional** income, not total return on an entire company.

| Building | Lv 1 | Lv 2 | Lv 3 | Lv 4 | Lv 5 |
|---|---:|---:|---:|---:|---:|
| Small shop | 21 | 29 | 44 | 58 | 83 |
| Medium shop | 58 | 81 | 125 | 165 | 237 |
| Large shop | 122 | 170 | 260 | 345 | 497 |
| Shopping mall | 317 | 440 | 675 | 899 | 1300 |
| Small office | 31 | 43 | 65 | 86 | 123 |
| Large office | 182 | 253 | 388 | 515 | 744 |
| Corporate tower | 602 | 834 | 1280 | 1711 | 2483 |

## Preliminary findings

1. **Small buildings have much faster idealized ROI than premium buildings.** At Level 1, the small shop takes ~21 minutes versus ~602 minutes for the corporate tower. This can be intentional, but may make expensive buildings feel unrewarding unless scarce plots, unlocks, and additional perks justify them.
2. **High-level upgrades have progressively longer payback.** Example: small shop Lv 2 ~29 minutes versus Lv 5 ~83 minutes; corporate tower Lv 2 ~834 minutes versus Lv 5 ~2,483 minutes.
3. **Net worth, not XP or business milestones, determines player level.** A Level 50 threshold of ~$593 billion does not establish that a player can reach Level 50 in 30 days.
4. **Do not immediately change prices or multipliers.** The economy includes many interacting bonuses, logistics, events, offline progress and server-side guard checks. Any pricing/income change needs simulation plus client/server rule parity.

## Recommended next validation

- Run a deterministic **time-stepped** scenario for three profiles: idle, active balanced, and optimized trader.
- Include cash flow, construction concurrency, HQ/island unlock requirements, available lots, upkeep, wages, repairs, fleet capacity, and offline behavior.
- Compare time-to-level, net-worth growth, income per second, ROI by tier, and bankruptcy/deadlock frequency.
- Test proposed parameters on a separate branch and ensure the Supabase save validator uses identical rules before deployment.
- Preserve existing Cloud Save, gem ledger, payment history, and Builder Slots. Do not migrate saved economy data without a separate review.

## Reproduction

```bash
node scripts/balance-baseline.cjs
node scripts/balance-baseline.cjs --json
npm test
```

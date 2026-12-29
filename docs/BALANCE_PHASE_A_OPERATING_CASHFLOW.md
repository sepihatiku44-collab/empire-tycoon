# Phase A — Operating cashflow sensitivity (30 simulated days)

Source: `scripts/balance-operating-cashflow.cjs`. Run `node scripts/balance-operating-cashflow.cjs` to reproduce. Figures are rounded to whole in-game dollars. **These are hypothetical, fixed portfolios of three Small Shops at the specified upgrade level, not observed players or a full-engine Level 1–60 forecast.**

| Shop level | Earning fraction | Repair policy | Gross income | Wages | Repairs | Net operating cashflow |
|---:|---:|---|---:|---:|---:|---:|
| 1 | 25% | daily | 8,100,000 | 4,500 | 720 | 8,094,780 |
| 1 | 25% | never | 6,378,750 | 4,500 | 0 | 6,374,250 |
| 1 | 60% | daily | 19,440,000 | 4,500 | 720 | 19,434,780 |
| 1 | 60% | never | 15,309,000 | 4,500 | 0 | 15,304,500 |
| 1 | 100% | daily | 32,400,000 | 4,500 | 720 | 32,394,780 |
| 1 | 100% | never | 25,515,000 | 4,500 | 0 | 25,510,500 |
| 3 | 25% | daily | 28,350,000 | 25,200 | 3,780 | 28,321,020 |
| 3 | 25% | never | 22,325,625 | 25,200 | 0 | 22,300,425 |
| 3 | 60% | daily | 68,040,000 | 25,200 | 3,780 | 68,011,020 |
| 3 | 60% | never | 53,581,500 | 25,200 | 0 | 53,556,300 |
| 3 | 100% | daily | 113,400,000 | 25,200 | 3,780 | 113,371,020 |
| 3 | 100% | never | 89,302,500 | 25,200 | 0 | 89,277,300 |
| 5 | 25% | daily | 81,000,000 | 128,700 | 19,350 | 80,851,950 |
| 5 | 25% | never | 63,787,500 | 128,700 | 0 | 63,658,800 |
| 5 | 60% | daily | 194,400,000 | 128,700 | 19,350 | 194,251,950 |
| 5 | 60% | never | 153,090,000 | 128,700 | 0 | 152,961,300 |
| 5 | 100% | daily | 324,000,000 | 128,700 | 19,350 | 323,851,950 |
| 5 | 100% | never | 255,150,000 | 128,700 | 0 | 255,021,300 |

## Findings and boundaries

- A shop's income suffers up to a 25% wear penalty at 50 wear. Daily repair removes wear before modeled daily earnings, at a recurring repair cost. This model does not decide whether the player has sufficient cash to pay that cost.
- The modeled daily wages equal 1% of building asset value (no manager). The production upkeep rule only charges **one wage bill** on a calendar-day transition, even if multiple days elapsed; the simulation deliberately assumes a wage bill for **each** modeled day and therefore is a stress scenario, not offline billing parity.
- Wages, repairs and gross income are tracked independently; net cashflow is gross minus those costs. No initial construction spending is deducted in this fixed-portfolio operating view.
- The source `upkeepStep` can leave wages owed when cash is insufficient, and `globalMul` penalizes unpaid wages. Neither debt carryover nor this income penalty is simulated here. There are also no taxes, unlocks, build timers, offline caps, Fleet, HQ, managers, rivals, calendar bonuses or Cloud Save events.
- **No conclusion about Level 1–60 pacing or actual bankruptcy rates is supported by these results.** Do not tune production economy constants based solely on this table.

## Next release gate

Before changing income or prices, add engine-parity scenarios that include calendar transitions, insufficient-funds wages, affordability-gated repairs, legal plots/unlocks and Fleet income; compare server-side save validation. Keep PR #29 draft and production untouched until CI passes and a separate review approves tuning.

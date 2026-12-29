# Phase B — Level 1–60 progression validation plan

**Status:** pre-production audit. No economy constants, player saves, diamond entitlements, builder slots, or fleet caps are changed in this branch.

## Entry gate
- Phase A PR #29 merged, CI and GitHub Pages deployment passed.
- Physical iPhone acceptance for the Phase A release is **not yet reported**. Do not infer PASS from CI.
- Production changes remain blocked until iPhone smoke tests, CI and progression validation pass.

## Phase B validation order
1. Establish deterministic engine harness: fake clock, fixed RNG, isolated state and zero network writes. Confirm it exercises actual economy actions rather than copied formulas.
2. Run legal scenarios from $25,000 starter cash: builder slot and construction completion, available plots, HQ and map ordering, Fleet prerequisites and purchase caps.
3. Model operating calendar transitions, unpaid wages, wear and affordable repairs; verify save/reload parity.
4. Record checkpoints for levels 1, 5, 10, 20, 30, 40, 50 and 60 with net worth composition, simulated elapsed time, cash balance and blocked actions. Explicitly distinguish active vs offline progression.
5. Test iPhone performance and Cloud Save, diamonds, builder slots, fleet limits (10 per category). Require CI PASS and review before proposing production economy tuning.

## Evidence quality
- Phase A scripts under `scripts/balance-*.cjs` are **isolated sensitivity or source-derived models**, not full-engine runs.
- A scenario with hypothetical cash grants does not establish time-to-level or unlock affordability under real gameplay.
- Never publish Level 60 ETA or change economy constants based on source guards alone.

## Release decision
The first Phase B PR is documentation and test harness work only. Keep it draft. No merge/deploy until latest CI passes and the user explicitly approves the next release.

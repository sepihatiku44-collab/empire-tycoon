# MAP-R6D — Infrastructure Evolution

## Audit
- Existing City Evolution EV-01/02/03 in `src/game.ts` is **preview-only**; it must remain that way until persistent Cloud Save recovery hardening passes live integration.
- Existing legal gameplay: building upgrades via `up|id`, Level 5 prestige via `prestige|id`, HQ progression, fully owned `S.b` assets; no additional building tier or new save schema.
- Existing `cityEvolutionStatus` includes rival-owned plot occupation; R6D does not sell, destroy or replace buildings.
- Region #18 is not present in `MAPS` and remains locked.

## Implementation
- Read-only map-level Infrastructure Evolution card on already unlocked and discovered regions only.
- Occupancy based on currently usable plots, including rival blockers, excluding HQ / unavailable plots.
- Four progress stages: Early development, Growth, High density and Full capacity.
- Actionable list of up to four player-owned buildings ready for existing upgrade, up to four eligible Level 5 buildings ready for existing prestige, and a construction count. Links always open existing building screen, never purchase directly.
- HQ and business-management shortcuts; clear statement that futuristic models / new evolution purchases are not live.
- Responsive panels, progress meter, minimum 44px touch action, and tests executing the compiled helpers to prove state immutability and lock behavior.

## Gates
- PR is stacked on R6C PR #78, R6B PR #77, R6A PR #76; all remain drafts.
- No economy balancing, additional unlocks, building models, saved fields, gem wallet or cloud contract changes.
- Staging two-device Cloud Save, real Diamonds ledger and physical iPhone Safari QA are still necessary before enabling a separate active building evolution transaction.
- Do not merge or deploy without user approval.

## CI staging
To run the existing workflow limited to pull requests against `main`, this Draft PR temporarily targets `main`. Restore the stacked base to `feature/r6c-region-management` immediately after CI. Do not merge or deploy.

# Phase D — Safe rollout of reactive business competition

## Implemented: D1 (client-side economic intelligence)
- Demand preview now responds to active, nearby AI discount/free-delivery campaigns and the player's business promotions.
- Competitors are selected from existing rival state, limited to the same mapped city block, and their campaigns expire using existing `S.t`.
- Forecast caps: rival sites reduce audience index by no more than 12, active rival campaigns by no more than 8, and player promotions add no more than 8.
- Small-screen UI displays rival sites, live campaigns, and player promotions. The audience index is illustrative, not the source of revenue.

## Intentionally NOT activated: D2 (real income modifiers)
`src/economy.ts` currently computes real earnings through `incOf`, while the deployed Supabase Edge Function imports **pinned** server validation rules:
`supabase/functions/save/index.ts` imports `supabase/functions/save/rules.js` at commit `e2e7c29dd0da928ede0f5e68c2157c3a0aec2f58`.

Turning on a new market-share or price elasticity multiplier on the browser without shipping matching server validation may cause normal Cloud Saves to be rejected. This must not be deployed only on GitHub Pages.

## D2 rollout checklist
1. Decide the allowed income model and limits: player-facing price tiers, office/retail demand, rival discount, logistics and subsidies.
2. Simulate multiple saves over 1 hour / 1 day / 30 days at low/mid/high company sizes to verify no punitive runaway losses. Require no new pay-to-win.
3. Update **both** `src/economy.ts` and server guard rules in one reviewed release; regenerate `supabase/functions/save/rules.js`.
4. Update Supabase Edge Function to a pinned reviewed rules commit; deploy it with authorized Supabase access and verify health checks.
5. Deploy browser feature behind a server-synchronized version gate. Abort or roll back if save refusal rates increase.
6. Test mobile UI and live gameplay with safe, disposable test accounts; never overwrite actual users' Cloud data.

## Phase C prerequisite
The weekly medal SQL migration exists at `supabase/migrations/20261228_weekly_dispatch_medals.sql`, but **is not confirmed installed in Supabase**. GitHub Pages deployment does not execute SQL. Until installed and verified, events remain practice-only without verified medals.

## Acceptance criteria
- No change to existing save schema or `incOf` in D1.
- No false claims that demand forecast is actual revenue.
- CPU cost bounded by existing per-block entities, not simulated customer pathfinding.
- Mobile forecast and popup remain legible on 320px-wide screens.
- `npm test` and `./build.sh` succeed before merge.

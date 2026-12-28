# D2b — real pricing economy, release-gated candidate

**Status: STAGED / NOT LIVE.** The deterministic model is in `tools/economy-v2-model.js` and regression tests are in `tests/phase-d2b-model.test.js`. They are not imported by `src/economy.ts`, `src/game.ts` or the Supabase Edge Function. The existing Pricing Lab continues to be an estimate, **not a live change in prices**.

## Candidate rule set
- Value: 90% price, 117% expected customer volume.
- Standard: 100% price and 100% volume.
- Premium: 115% price, 85% volume.
- Up to two active rival campaigns reduce effective commercial revenue by 2.5% each. Expired campaigns must be excluded by the game runtime.
- Beginners with fewer than four business properties receive **no campaign penalty**.
- Combined multiplier is bounded between **0.85 and 1.08** of pre-existing real income; noncommercial properties are exempt.
- Existing business promotions, management and rival base reduction are already counted in `incOf`; do not double-apply the base promotion bonus.
- This model never mutates money, stock, saved objects, or login state.

## Release blockers

1. **Supabase administrative access is absent in this session.** The Fasa C weekly medal SQL migration is only committed to GitHub; there is no evidence it has been applied to the Supabase project. No account medal functionality can be claimed active based solely on Pages deployment.
2. The production save Edge Function currently imports **pinned rules** from commit `e2e7c29dd0da928ede0f5e68c2157c3a0aec2f58`. A browser-only income change would risk Cloud Save rejection. **Never remove that pin as a quick workaround.**
3. A server-authoritative feature gate has not been deployed. No feature flag stored solely in localStorage, the URL or a client JavaScript variable may authorize live pricing.
4. No production baseline of save-refusal rates or physical iPhone regression was available to this review.

## Activation sequence for a later authorized release

1. Back up Supabase saves, server validation metadata and the current Edge Function deployment configuration. Use nonproduction accounts for the initial test.
2. Deploy a reviewed, immutable, pinned new server validation bundle with the same `priceModel` semantics as the client. Check that older saved companies are still accepted under the old rules. The Edge deployment must expose a strictly server-owned, authenticated economy protocol version; refuse new-version saves if the backend does not support them.
3. Perform a canary test with disposable accounts: new, mid-level, high-level and concurrent-device saves. Verify both ordinary income and value/premium tier changes survive reload, sign-in and Cloud conflict resolution.
4. Roll out client implementation gated by a fresh, authenticated server version acknowledgement. Default disabled on any error/offline/older backend.
5. Monitor save refusals, income outliers, economy inflation and client crashes. Disable the server gate on regression; maintain a rollback that accepts both old and new save versions until accounts are migrated.
6. Only then update Pricing Lab copy and live player-facing price controls. After successful Supabase validation, enable live economic bonuses or penalties.

## CI acceptance criteria
- `npm test` and `./build.sh` must pass.
- Shadow pricing model passes zero-income, invalid input, beginner protection, rival-expiry and bounds tests.
- Test portfolio simulations cover 1 hour, 1 day and 30 days across company sizes.
- `src/economy.ts` and the existing Supabase Edge pin remain unchanged on this staging-only PR.

## Read-only check for Fasa C Supabase status

Run in the **Supabase SQL Editor** when database access is available:

```sql
select
  to_regclass('public.weekly_dispatch_medals') is not null as medal_table_exists,
  to_regprocedure('public.claim_weekly_dispatch(integer,integer,integer)') is not null as medal_rpc_exists;
```

If either returns false, follow the existing reviewed migration `supabase/migrations/20261228_weekly_dispatch_medals.sql`. Do not claim verified Cloud medals are active until both the SQL and authenticated claim/RLS tests have passed.

## D2c staged capability handshake (added 2026-12-29)

- `tools/economy-v2-capability.js` validates **authenticated, server-transport-validated** economy capability responses with a short TTL based on **server time**. Unavailable or mismatched responses disable the new economy.
- `supabase/functions/economy-capability/index.ts` is a **candidate Edge Function**, not a deployed endpoint. It currently advertises `economy-v1`, while its required guard is `economy-v2-guard-v1`; this intentionally prevents activation even if an environment variable is toggled.
- To enable later, first deploy and verify the new save Edge Function with matching `economy-v2-guard-v1` rules, and ensure its response derives from authenticated server context rather than browser inputs. Only after this independent verification should the capability endpoint's hard-stop version be updated and deployed.
- The live client still **does not** import the candidate capability or pricing model. No new save fields are introduced.
- Do not treat the presence of a Supabase URL/publishable key in browser code as administrative permission; applying SQL migrations and deploying Edge Functions require authorized Supabase access.
- CI tests must fail if guard versions, capabilities, expiry semantics or production income isolation regress.


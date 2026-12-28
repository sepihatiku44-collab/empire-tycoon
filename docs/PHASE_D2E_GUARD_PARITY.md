# Phase D2e — Generated Cloud Save parity verification

**Status:** Automated parity checks added to CI. This verifies locally generated guards but **not** the deployed Supabase Edge Function or its currently pinned remote rules.

## Why this matters
Normal game income can be rejected if the game-side economy changes and the server-side Cloud Save validator has different rules. The production Edge Function currently pins a historical rules.js revision, so a successful GitHub Pages build alone cannot prove that live backend validation is synchronized.

## CI preflight (no Supabase credentials)

After ./build.sh, GitHub Actions executes:

    node tools/economy-release-preflight.js
    node tools/verify-save-parity.js

The parity check compares the browser-side build/{economy,trade,risk,guard}.js against newly generated supabase/functions/save/rules.js. Both validators execute the same first-save, normal-income, loss, abnormal-cash, corrupt-building, negative-cash and rapid-time cases. CI fails if their results diverge or if the anti-cheat cases pass incorrectly.

## Limitations

1. **This is not a live Supabase check.** No real players' accounts, Supabase APIs, or deployed Edge guard are inspected.
2. No production SQL, Edge Function, Cloud Save schema, or live earnings are changed by this phase.
3. The v2 pricing model remains staged and is not wired into the game. The CI release preflight blocks accidental activation.
4. The Phase C medal migration remains unverified; use the SQL readiness query in docs/PHASE_D2D_PRODUCTION_CHECKLIST.md.

## Next authorized release gates

- Inspect currently deployed save Edge revision in Supabase Dashboard and take a recovery backup.
- Run actual sign-in, earnings, save, reload, device conflicts, and rollback in a staging Supabase project.
- Pin the server guard to a new immutable reviewed revision, deploy server-first, prove older saves still work.
- Test with disposable accounts and physical iPhone Safari before production rollout.

**User data safety:** Do not reset or overwrite production saves as part of parity verification.
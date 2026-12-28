# D2d — Production economy preflight and rollout runbook

**Current status: RELEASE-GATED; NOT ENABLED ON PRODUCTION SUPABASE.**

## Completed in repository

- Added \`tools/economy-release-preflight.js\`. This audits source code without credentials or network access.
- CI now runs \`node tools/economy-release-preflight.js\` after production build and before Pages upload, so accidental client-only model activation or guard-version changes stop delivery.
- Regression tests simulate attempted bypasses of the pinned save guard, disabled staged endpoint, missing authentication, and bundling candidate economic code into live HTML.
- No modifications to live cash calculation, save schema, Supabase database or the deployed production save Edge Function.

## Explicit administrative dependency

A GitHub Pages build cannot apply the Supabase SQL migration, inspect deployed Edge Function versions or change secure Supabase settings. The existing GitHub connection does **not** grant Supabase administrative access. Obtain authorized access in the Supabase Dashboard (or approved Supabase CLI/service tooling). Do **not** paste service-role keys or passwords into chat, source files, CI logs, or browser code.

## Read-only Phase C medal readiness

In the Supabase project's SQL Editor, check:

\`\`\`sql
select
  to_regclass('public.weekly_dispatch_medals') is not null as medal_table_exists,
  to_regprocedure('public.claim_weekly_dispatch(integer,integer,integer)') is not null as medal_claim_function_exists;
\`\`\`

If either is false, review and apply \`supabase/migrations/20261228_weekly_dispatch_medals.sql\` as an authorized administrator. Confirm RLS is enabled and players can select **only their own** medal records. Test medal claims via two disposable authenticated accounts: each can see only its own row, cannot directly insert or modify medals, and cannot claim the same week twice.

## Required pre-release evidence

1. Capture production baseline: recent Cloud Save refusals (by reason), save response error rates, app JS errors, and current deployed save guard commit.
2. Back up \`saves\`, \`meta\`, leaderboard-related rows and active Edge Function releases. Test restoring **one disposable account**.
3. Deploy the paired server-authoritative economy rules to **staging**. Explicitly verify the exact version of the pinned \`rules.js\` bundle and \`economy-v2-guard-v1\` implementation.
4. Authenticated capability request must return \`enabled:false\` against old guard, no user, version mismatch, timeout, or disabled flag. Test capability expiry using synchronized **server** time.
5. With staging-only test users, verify normal save, upgraded value/premium prices, cloud conflict, restore backup, sign-in/out and iPhone Safari behavior. Confirm real and validated earnings agree over 1 hour and 1 day; simulate 30 days.
6. Perform an explicit, reviewed PR changing client income and server guard **together**. Review and intentionally update safety preflight only after server release proof, not to bypass CI.
7. Enable canary only for disposable or explicitly consented test accounts; monitor and roll back on unexpected save refusals, excess earnings, money loss or crashes.
8. Only after canary passes, authorize gradual production rollout, with a reversal path accepting old and new saves.

## Rollback checklist

- Switch the **server-owned** economy gate off first.
- Restore previously pinned server validation without rejecting any already migrated test saves.
- Revert the browser runtime gate only after the server is stable.
- Verify Cloud Save is working before restoring broader traffic. Never roll back production database state automatically or overwrite players' newer saves.
- Keep Pricing Lab explicitly marked **Simulation only** while server activation is disabled.

## Minimum local/CI commands

\`\`\`bash
npm ci
npm test
./build.sh
node tools/economy-release-preflight.js
\`\`\`

**Live feature state:** Pricing Lab is a read-only simulator. The true income formula \`incOf\` and Supabase save guard remain unchanged. Fasa D2d is *not* a claim that live pricing or Phase C medals are active.

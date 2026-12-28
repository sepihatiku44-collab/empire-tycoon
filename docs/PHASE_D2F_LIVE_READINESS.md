# Phase D2f — Read-only Supabase production readiness

**Scope:** client/server diagnostic tooling and automated regression tests; **not** a live economic release.

## Run a read-only endpoint health inspection

With Node 22+ on a trusted development machine, optionally set a Supabase publishable (public) API key in an environment variable. Do not use or paste service-role or admin credentials.

    EMPIRE_SUPABASE_URL=https://iiyzjmcytjpfivcppmle.supabase.co node tools/probe-supabase-readiness.js --read-only

The command makes **two GET requests only**, to the save Edge Function and economy-capability Edge Function. A gateway may require an apikey. In that case use EMPIRE_SUPABASE_PUBLISHABLE_KEY from your own secure environment. The probe will report a protected or inconclusive endpoint rather than attempting authentication.

The output explicitly sets these values to false: saveGuardRevisionVerified, medalSqlVerified, authenticatedCanaryVerified, and economyV2ProductionReady. The probe cannot claim server guard parity on the basis of a 200 / {ready:true} health response.

## Supabase administrator verification — still required

1. In Supabase Dashboard confirm the correct project, current deployed Edge Function revision and pinned save guard. Compare the deployed commit against the reviewed source. The Github `main` branch alone does not reveal a function's runtime version.
2. Verify the Phase C medal migration from the SQL Editor using the read-only checks described in docs/PHASE_D2D_PRODUCTION_CHECKLIST.md, plus RLS and authenticated test-user verification.
3. Set up a **separate staging project** and use disposable staging accounts for normal save, tampered save refusal, cloud restore, two-device conflicts, and version downgrade tests.
4. Deploy the reviewed economy V2 validation rules on staging **before** enabling any V2 client. Confirm the authenticated capability handshake identifies the exact model and server guard and expires based on server time.
5. Record zero unexpected save refusals in a staged canary, verify the old and new save revisions can be safely read, and preserve a rollback to the original rules.
6. Enable the production version only with authorized administrator access, backup, and an explicitly reviewed deployment. Do not use GitHub Pages alone to toggle real pricing.

## Automated quality gate

The test file `tests/phase-d2f-live-readiness.test.js` runs under npm test in CI. Tests mock network responses; **CI never makes live calls to Supabase and never writes player data**.

## What this phase does not do

- No real account login, no production save changes, no SQL execution, no Supabase Function deployment.
- No actual iPhone regression test and no claim that Economy V2 or weekly Cloud medals are active.
- No use of the Supabase service-role key in a browser, code, or GitHub Actions logs.
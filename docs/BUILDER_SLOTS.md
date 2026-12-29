# Builder Slots — 1 free, up to 5 concurrent construction crews

## Planned progression

| Slot | Diamond cost | Acquisition |
| --- | ---: | --- |
| 1 | 0 | Default/free to all players |
| 2 | 600 | Supabase-backed permanent purchase (legacy 600-gem builder counts) |
| 3 | 800 | Supabase-backed permanent purchase |
| 4 | 1,000 | Supabase-backed permanent purchase |
| 5 | 1,200 | Supabase-backed permanent purchase |

- Builder slots allow **that many simultaneous construction or upgrade jobs**. They do not reduce construction duration or alter money income.
- The previous game gave 2 free slots and 1 purchased slot. Existing purchased legacy 'builder' status is grandfathered as slot 2, and active jobs in excess of a new slot count may complete; new jobs cannot start while all owned slots are occupied.
- A builder entitlement belongs to the authenticated gem wallet. It is **not** saved in player company data or localStorage.
- The client never chooses the price, the slot number, or deducts gems for this purchase. An authenticated PostgreSQL RPC chooses the next available slot, checks wallet balance, locks to prevent duplicate transactions, writes the entitlement and debits the ledger atomically.

## Important Supabase prerequisite

Builder purchases are deliberately **disabled** until an authorized administrator applies `supabase/migrations/20261229_builder_slots.sql` in the correct Supabase project's SQL Editor. GitHub Pages deployment cannot apply this migration. The shop checks the `builder_slots_ready` marker returned by `gem_wallet`, so players are not charged by an unavailable or mismatched backend.

Apply only after reviewing the SQL and backing up `public.gem_ledger`, active function definitions and relevant policies. Never paste database service-role keys into web code or chat.

## Staging QA before production

1. Confirm new account has one free builder, and starting a second simultaneous construction is blocked.
2. Give a disposable authenticated test account 3,600 diamonds via the existing developer-only admin flow. Buy builder slots 2–5, verifying costs of 600 / 800 / 1,000 / 1,200.
3. Refresh and sign in on another device. Confirm all owned builder slots persist. Trigger attempts to buy again after slot 5 and while two requests are concurrent: they must not charge twice.
4. Confirm accounts with the historical `builder` gem ledger entry start with two slots without repurchasing. An old in-progress second or third job should continue normally.
5. Try insufficient-diamond accounts, unauthenticated requests, unexpected RPC arguments, and malicious browser-supplied prices. The SQL function must decline invalid purchases.
6. Confirm standard Gem Shop payments, skin unlocks, skip-job payments, Cloud Save and leaderboards continue functioning.

## Server validation limitation

CI can verify the SQL and JavaScript code, but the deployed Cloud Save Edge function has an independently pinned guard revision. Although gem spending is protected by the server-side purchase RPC, construction-concurrency anti-tamper enforcement in the live Save Guard is not proven by this release. A future coordinated server-guard update should check that saves respect account builder entitlements; do not claim it is fully enforced until deployed and tested.

## Deployment boundary

No Supabase administrative connector is available in this development environment. The GitHub Pages client can display owned slots and show the upgrade path, but no new builder purchase becomes usable until the SQL migration has been authorized, applied, and tested.
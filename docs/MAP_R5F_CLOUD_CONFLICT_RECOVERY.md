# MAP-R5f — Cloud Save Conflict & Recovery Hardening

**Classification: test/audit only; not a Cloud Save release approval.** Based on deployed MAP-R5e baseline. This branch adds synthetic restore regression coverage and code-contract checks; it does not mutate the live Cloud Save schema, economy, fleet caps, building costs, premium wallet, or Region #18.

## Tests and recovery scenarios

| Scenario | Coverage | Remaining gate |
| --- | --- | --- |
| Older v1 company with a pending level-2 building | Actual compiled `readSave` restore, legacy defaults, building/timer retention | Rehearse with sanitized real account fixture |
| Corrupt/future version and unsupported selected map | Actual compiled `readSave` rejects invalid schema/cash, drops unknown plot and selects map 1 | **BLOCKER:** `S.maps` owned region IDs are not fully sanitized; Region 18 may survive in the owned array |
| Internet interruption during save | Source contract: failure pauses game, keeps in-memory state and emergency JSON export | Offline→online retry with authenticated account and rejected/accepted server writes |
| Two-device version clash | Source contract: server compares timestamp baseline; client requests explicit choice | **BLOCKER:** no transaction/field-level reconciliation proof for simultaneous editors; test cross-device revisions and replay/rollback |
| Premium Diamonds / Gems | Audit confirms `WALLET.gems` is outside company `S` save | **BLOCKER:** separate wallet/ledger reconciliation with purchase history and idempotency; company backup alone cannot prove wallet recovery |
| Region #18 | Verify absent from production `MAPS` | Maintain NO GO pending gates |

## Additional findings requiring design review

1. Cloud conflict currently compares only `saved` and a few summary attributes for equivalence; it does not compare building/ownership state or premium wallet. No automatic deep merge is safe.
2. The server `save` Edge function allows `force` to bypass base-revision mismatch during legacy import, and acknowledges identical `saved` values without comparing payload hashes. Audit whether stale/duplicate timestamps can be abused to mask lost updates. Avoid automatic overwrite or accepting timestamp equality as proof of content equality.
3. The client uses monotonically increasing millisecond timestamps (`Math.max(Date.now(),baseline+1,...)`) instead of a dedicated immutable server revision ID. A two-device CAS / retry / idempotency contract must be specified before claims of complete concurrency safety.
4. Error handling currently permits an emergency export, **not durable automatic offline persistence**. Closing the tab before confirmed upload can lose unsaved in-memory building changes; display this limitation honestly.
5. An import rejection or cloud clash is not evidence that the premium balance was persisted; premium transactions must be server-authoritative and reconciled separately.

## Mandatory live matrix before approval

- Device A offline with construction in progress; Device B saves newer company; reconnect A; preserve both snapshots, forbid silent overwrite.
- Device A and B submit saves with same `saved` timestamp but different building lists; reject false acknowledgement and identify a unique revision.
- Repeat save after timeout/ambiguous response; verify idempotent result and no duplicate economic reward or premium charge.
- Old v1 missing optional fields, malformed build data, unknown maps in `map` and `maps`, unknown plot IDs; sanitize copies, never destroy original backup.
- Confirm pending building and upgrades finish exactly once after a real Cloud reload.
- Premium purchase and refund during network interruption; reconcile transaction ledger and wallet balance independent of company snapshot.
- Auth change during inflight fetch/upload, server 409/500, token expiry and airplane-mode recovery.
- Physical iPhone Safari: memory pressure, tab suspension, WebGL context loss, cloud reconnection and dense-map FPS.

## Decision

**NO GO** for Region #18 and **NO GO** for declaring Cloud Save conflict/recovery fully hardened. Review the above blockers and complete authenticated staging + physical iPhone QA first. This branch is safe to review as a test-only milestone, not a production feature release.

## MAP-R5f.2 — implemented on this PR branch

- Added pure `decideSaveRevision` logic imported by the Supabase Save Edge function.
- Accepts an ambiguous retry as already committed **only when both the server `saved` timestamp and the exact serialized payload match**.
- A timestamp collision with a different payload returns a conflict; a stale base (including `force: true`) cannot bypass revision checking; timestamp rollback is rejected.
- The existing conditional UPDATE `eq("saved", row.saved)` remains, so competing writes cannot both silently update the same observed revision. Further concurrent insert/commit race rehearsal is still required.
- Synthetic Node tests cover precise retry, changed building at equal timestamp, two-device stale base, attempted forced rollback, invalid revision and initial-save mismatch.
- **Important:** this is a source-code change only. The Edge function needs an independently reviewed Supabase deploy to take effect; merging GitHub Pages alone does **not** deploy the Edge function.
- `saved` remains a client-origin timestamp, not an immutable server revision token. Current optimistic CAS is an interim guard; it is not an end-to-end multi-device transaction proof.
- No client schema, building or premium wallet changes; authentic account tests and physical iPhone QA remain release blockers.

## MAP-R5f.3 — simulated two-device recovery QA

- Added `tests/map-r5f3-device-recovery.test.js`, a deterministic **in-memory model** of two devices using the actual pure revision policy. The model covers offline construction retained on device A, a newer committed device B save, rejection of A's stale replay, exact retry after an ambiguous timeout, and rejection of equal timestamp with changed building payload.
- Added a separate toy premium ledger in the test model to illustrate that a company save conflict does not mutate the premium ledger. **This is not a live payment, gem-wallet or database integration test**; production SQL only receives source-contract checks for server-authoritative accounting.
- Hardened revision policy to reject a mismatch between `body.saved` and the serialized `data.saved`.
- On an UPDATE compare-and-swap race, the Edge function now re-reads `saved,data` and returns a conflict containing the authoritative latest record. No automatic merge or forced replacement is allowed.
- No authenticated staging credentials, real device sessions, payment transactions or physical iPhone results were available in this phase.
- **Review before deployment:** Supabase Edge functions are a separate deployment pipeline from GitHub Pages. Validate the Edge build/import path, return shape for HTTP 409, and existing client clash handling against an isolated staging project. Existing client invocation may surface 409 as a thrown error instead of parsing its conflict body.
- **Release status:** pending actual signed-in two-device concurrency, lost-response replay, recovery exports and premium ledger reconciliation; Region #18 remains NO GO.

## MAP-R5f.4 — HTTP 409 recovery integration boundary

**Implemented in PR #75 (not deployed to Supabase production):**

- The Cloud client reads structured JSON from the Supabase Functions error Response (`error.context.json()`) when the Save function replies with HTTP 409. This keeps an authoritative server conflict visible instead of misclassifying it as a generic offline error.
- The conflict chooser offers a manual device JSON backup. Choosing Cloud now requires an explicit warning/confirmation; the unsaved company is never silently replaced.
- Comparison of a previous-device backup and the cloud company is no longer based solely on headline cash/earnings; mismatched serialized records cannot be assumed equivalent.
- Deterministic tests exercise HTTP 409 body decoding, malformed responses, network failures, confirmation/backup UI guards and server CAS conflict shape.

**Not yet authenticated live QA.** There is no Supabase staging Edge deployment or signed-in dual-device run from this session, and no real Diamonds wallet mutation. Do not infer successful live recovery, merge, or production deployment from CI success.

**Unresolved hard blockers:** Player's unsaved in-memory progress still requires a manual export if the browser closes; legacy import with older timestamps may be rejected under strict revision policy, requiring an explicit safe migration protocol; CAS insert race, server-backed diamond ledger verification, account switches during in-flight requests, and physical iPhone Safari all require further validation. Keep Region #18 locked.

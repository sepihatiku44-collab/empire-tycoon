# Empire Tycoon — Cloud-only save mode

## Important

- Production gameplay now requires a signed-in Supabase account and a successfully loaded Cloud company. Starting a new company requires a verified server save before gameplay starts.
- Game progress is **not written to localStorage**. The browser may still retain Supabase **authentication session information** through the auth SDK. Legacy game saves are **read only** and only to offer import or a manual JSON export.
- Do not clear your browser's website data until any older device company has been successfully imported and verified in the account. No old browser save is deleted by this upgrade.
- Account data and earnings are still validated by the deployed Supabase `save` Edge function. Its pinned rules may reject a save; the client must not claim that rejected data is in Cloud.

## Moving an old company to Cloud

1. Open the online game and sign into the Supabase Cloud Save account.
2. If an older device save is found, choose **Import to Cloud** and confirm. If a newer verified Cloud company exists, a comparison is displayed instead of silently replacing either version.
3. Wait for the message **Legacy company imported and saved to Cloud**.
4. If the server rejects the import, the old browser copy is retained untouched. The existing Cloud company is not overwritten.
5. From Settings → Older device save (import/export), you can download a JSON backup for safekeeping.

## Normal gameplay and save failures

- Game changes schedule a Cloud upload, and periodic autosaves continue. Only the server's positive `ok` response counts as saved.
- A network error, save rejection, or unresolved conflict pauses Cloud progress and displays retry or conflict resolution instead of silently reloading the entire game.
- When the server refuses progress, the game shows an **emergency JSON export**. This manual download is a safeguard, not a hidden browser save. If the user closes/reloads while the latest progress is not confirmed by Cloud, the last confirmed Cloud state is the only automatic recovery source.
- Manual save first displays a neutral pending message, followed by **Cloud save confirmed** only when the backend acknowledges it.

## Remaining validation

- CI tests and production build verify the client code. **Live Supabase deployment status and authenticated iPhone Safari tests are not independently verified** by this release.
- The Phase C medals migration and Economy V2 staging are separate features. Neither is activated by the Cloud-only client release.
- Never share Supabase service-role credentials or account passwords in source code or support tickets.
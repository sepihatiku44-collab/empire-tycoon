// Pure revision decision; no database or auth dependencies. Runs in Deno and Node tests.
// The server must still use an atomic compare-and-swap UPDATE after this check.
export function decideSaveRevision(row, body, data) {
  if (!Number.isSafeInteger(body.saved) || body.saved <= 0 ||
      !Number.isSafeInteger(body.base) || body.base < 0) return 'invalid';
  // Do not let a forged outer revision acknowledge a different inner snapshot.\n  let inner;\n  try { inner = JSON.parse(data) } catch { return 'invalid' }\n  if (!inner || inner.saved !== body.saved) return 'invalid';\n  if (!row) return body.base === 0 ? 'write' : 'clash';
  // Exact replay after a timeout is idempotent. A matching timestamp alone is NOT proof.
  if (row.saved === body.saved && row.data === data) return 'replay';
  if (row.saved !== body.base || row.saved === body.saved) return 'clash';
  // Never roll back a confirmed revision, including explicit old-device imports.
  if (body.saved <= row.saved) return 'stale';
  // force cannot bypass the observed server revision; it only requests a guarded import.
  return 'write';
}

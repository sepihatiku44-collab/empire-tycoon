// Pure decision policy. Server must still use atomic compare-and-swap.
export function decideSaveRevision(row, body, data) {
  if (!Number.isSafeInteger(body.saved) || body.saved <= 0 ||
      !Number.isSafeInteger(body.base) || body.base < 0) return 'invalid';
  // Outer revision must match the actual serialized snapshot.
  let inner;
  try { inner = JSON.parse(data) } catch { return 'invalid' }
  if (!inner || inner.saved !== body.saved) return 'invalid';
  if (!row) return body.base === 0 ? 'write' : 'clash';
  // Idempotency: exact payload, not timestamp alone.
  if (row.saved === body.saved && row.data === data) return 'replay';
  if (row.saved !== body.base || row.saved === body.saved) return 'clash';
  if (body.saved <= row.saved) return 'stale';
  // 'force' cannot bypass the observed revision.
  return 'write';
}

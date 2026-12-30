export const PRODUCER_HISTORY_FIELDS = ['name', 'face', 'sign', 'level', 'officialRole', 'officialTitle'];

/** The API orders by the original timestamp, preserving PostgreSQL microseconds. */
export function buildProducerHistoryModel(rows) {
  if (!Array.isArray(rows)) throw new TypeError('Invalid producer history');
  const snapshots = rows.map((row, index) => {
    if (!row || !Number.isFinite(Date.parse(row.recordedAt))) throw new TypeError('Invalid history timestamp');
    for (const key of ['fans', 'level', 'officialRole']) {
      if (row[key] != null && !Number.isSafeInteger(row[key])) throw new TypeError('Invalid history number');
    }
    const previous = rows[index - 1];
    // Multiple snapshots at one instant have no known chronological order.
    const ambiguous = row.recordedAt === previous?.recordedAt || row.recordedAt === rows[index + 1]?.recordedAt;
    const previousAmbiguous = previous && previous.recordedAt === rows[index - 2]?.recordedAt;
    const comparable = Boolean(previous && !ambiguous && !previousAmbiguous);
    return {
      ...row, id: String(index), initial: index === 0 && !ambiguous, ambiguous: Boolean(ambiguous || previousAmbiguous),
      fansDelta: comparable && row.fans != null && previous.fans != null ? row.fans - previous.fans : null,
      changes: PRODUCER_HISTORY_FIELDS
        .filter((field) => !comparable || (row[field] ?? null) !== (previous[field] ?? null))
        .map((field) => ({ field, before: comparable ? previous[field] ?? null : null, after: row[field] ?? null, comparable })),
    };
  });
  const first = snapshots[0];
  const last = snapshots.at(-1);
  return {
    rows: [...snapshots].reverse(), first, last,
    netChange: snapshots.length > 1 && !first.ambiguous && !last.ambiguous && first.fans != null && last.fans != null
      ? last.fans - first.fans : null,
  };
}

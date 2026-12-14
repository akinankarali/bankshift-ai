import { scenarioEntries, adjustment } from "./data";
import type { State, ExecutionSnapshot } from "./model";
import { repairsFor } from "./simulation";
/** Retain raw sources and apply only explicit user-selected transformations. */
export function transform(state: State) {
  const repairs = repairsFor(state);
  const raw = scenarioEntries(state.seed, state.faults.includes("duplicate"));
  const seen = new Set<string>();
  const quarantinedIds: string[] = [];
  const rows = raw.filter((row) => {
    const duplicate = seen.has(row.id);
    seen.add(row.id);
    if (duplicate && repairs.deduplicate) {
      quarantinedIds.push(row.id);
      return false;
    }
    return true;
  });
  const ids = new Set<string>();
  const duplicateIds: string[] = [];
  rows.forEach((row) => {
    if (ids.has(row.id)) duplicateIds.push(row.id);
    ids.add(row.id);
  });
  const revenue = (entries: typeof rows) =>
    -entries
      .filter((r) => r.account === "410001")
      .reduce((s, r) => s + r.amountCents, 0);
  const multiplier =
    repairs.unitMultiplier ?? (state.faults.includes("unit") ? 1 : 1000);
  const sourceRef =
    state.faults.includes("missing-evidence") && !repairs.restoreEvidence
      ? null
      : adjustment.source;
  const snapshot: Omit<ExecutionSnapshot, "originalDraft" | "stages"> = {
    sourceRecordCount: raw.length,
    processedRecordCount: rows.length,
    sourceLedgerCents: revenue(raw),
    ledgerCents: revenue(rows),
    quarantinedIds,
    duplicateIds,
    adjustment: {
      amount: adjustment.amount,
      unit: adjustment.unit,
      multiplier,
      normalizedCents: adjustment.amount * multiplier * 100,
      sourceRef,
    },
  };
  return { raw, rows, snapshot, repairs };
}

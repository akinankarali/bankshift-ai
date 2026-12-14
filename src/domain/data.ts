import { Entry } from "./model";
export const adjustment = {
  id: "ADJ-001",
  account: "410001",
  amount: 50,
  unit: "EUR thousands",
  approved: true,
  approvedBy: "controller-source",
  source: "adjustments-nov-2026.xlsx#Sheet1!B2",
  period: "2026-11",
};
export const definition = {
  id: "interest-income",
  name: "Interest income",
  version: "1.0",
  owner: "Finance Control",
  period: "2026-11",
  currency: "EUR",
  units: "cents internally; EUR for display",
  formula:
    "-SUM(ledger.amountCents WHERE account = 410001) + approved adjustment × 1000 × 100",
  sources: ["GL-NOV-2026", "ADJ-001"],
  validation:
    "Reconcile to source ledger and approved adjustment; prevent duplicate source IDs",
  assumptions:
    "One entity, one reporting period, EUR only in this slice. Revenue credits are negative in the ledger.",
};
export function generateLedger(seed = 42): Entry[] {
  let x = seed >>> 0;
  const rand = () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x;
  };
  const weights = Array.from({ length: 5000 }, () => 1 + (rand() % 1000));
  const total = weights.reduce((a, b) => a + b, 0);
  let allocated = 0;
  return weights.flatMap((w, i) => {
    const amount =
      i === 4999 ? 125000000 - allocated : Math.floor((w / total) * 125000000);
    allocated += amount;
    const base = {
      journal: `J-${i + 1}`,
      currency: "EUR" as const,
      period: "2026-11",
      entity: "MER-NL",
      source: `GL-NOV-2026:row-${i + 1}`,
    };
    return [
      { ...base, id: `GL-${i + 1}-D`, account: "100001", amountCents: amount },
      { ...base, id: `GL-${i + 1}-C`, account: "410001", amountCents: -amount },
    ];
  });
}
export function scenarioEntries(seed: number, duplicate: boolean) {
  const rows = generateLedger(seed);
  return duplicate ? [...rows, { ...rows[1] }] : rows;
}

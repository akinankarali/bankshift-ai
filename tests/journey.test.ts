import { describe, it, expect } from "vitest";
import {
  startJourney,
  advanceJourney,
  rewindJourney,
  journeyMetric,
  proposalControls,
} from "../src/domain/journey/engine";
import { verifyAudit, validateControls } from "../src/domain/engine";
import { defaultControls } from "../src/domain/model";
import { executeFinancialTools } from "../src/domain/financial-tools";
describe("Guided transformation artifact chain", () => {
  it("completes twelve dependent steps, retaining the manual error and separate colleague approval", () => {
    const j = startJourney();
    const go = (input: Record<string, unknown> = {}) =>
      advanceJourney(j, { step: j.step, version: j.version, ...input });
    expect(() => journeyMetric(j)).toThrow();
    expect(() => advanceJourney(j, { step: 8, version: j.version })).toThrow(
      "changed",
    );
    go({ choice: "Manual handoffs" });
    go();
    expect(j.sources?.rows).toBe(10000);
    go({ amountEUR: 50 });
    expect(j.manual?.actualCents).toBe(125005000);
    go();
    go({ choice: "1" });
    expect(j.step).toBe(5);
    expect(j.lastResult?.ok).toBe(false);
    go({ choice: "1000" });
    expect(j.modern?.actualCents).toBe(130000000);
    expect(j.modern?.trace.provider).toContain("none");
    expect(() => go({ choice: "raw-sum" })).toThrow("definition");
    go({ choice: "credit-reversal" });
    const metric = journeyMetric(j);
    expect(metric.actualCents).toBe(130000000);
    go({ metricRunId: metric.runId });
    go();
    expect(j.assisted?.trace.calls).toHaveLength(4);
    expect(j.assisted?.trace.calls?.[0].output.actualCents).toBe(
      j.modern?.actualCents,
    );
    go({ choice: "AI-heavy" });
    go();
    expect(j.step).toBe(10);
    expect(j.faultRun?.benchmark.missed).toBe(1);
    go({
      choice: "repair",
      note: "Quarantine the repeated GL-1-C and remove unsupported lending growth.",
    });
    expect(j.finalRun?.execution?.sourceRecordCount).toBe(10001);
    expect(j.finalRun?.execution?.processedRecordCount).toBe(10000);
    expect(j.finalRun?.faults).toContain("duplicate");
    expect(() =>
      go({ checks: ["evidence"], note: "Insufficient review." }),
    ).toThrow();
    go({
      checks: ["reconciliation", "evidence", "commentary"],
      note: "Inspect the normalized adjustment, duplicate quarantine and grounded commentary.",
    });
    expect(j.finalRun?.status).toBe("Approved");
    expect(j.finalRun?.maker).not.toBe(j.finalRun?.review?.actor);
    expect(j.finalRun?.review?.actor).toContain("Simulated");
    go({ hourlyRate: 85, implementationEUR: 5000, recurringEUR: 100 });
    expect(j.step).toBe(13);
    expect(j.receipts).toHaveLength(12);
    expect(j.comparison?.monthlyNetSavingEUR).toBeLessThan(0);
    expect(j.comparison?.paybackMonths).toBeNull();
    expect(verifyAudit(j.events)).toBe(true);
    expect(() => go()).toThrow("changed");
  });
  it("rejects stale transitions and invalid risk activation without changing the engine policy", () => {
    const j = startJourney();
    advanceJourney(j, { step: 1, version: 1, choice: "Missing evidence" });
    expect(() => advanceJourney(j, { step: 2, version: 1 })).toThrow("changed");
    const controls = defaultControls();
    controls.find((c) => c.id === "claims")!.strategy = "Materiality";
    expect(() => validateControls(controls)).toThrow("non-financial");
    expect(
      proposalControls("AI-heavy")
        .filter((c) => c.mandatory)
        .every((c) => c.enabled && c.strategy === "Every run"),
    ).toBe(true);
  });
  it("reopens a previous step and recalculates downstream output", () => {
    const j = startJourney();
    advanceJourney(j, { step: 1, version: 1, choice: "Missing evidence" });
    advanceJourney(j, { step: 2, version: 2 });
    advanceJourney(j, { step: 3, version: 3, amountEUR: 50000 });
    advanceJourney(j, { step: 4, version: 4 });
    advanceJourney(j, { step: 5, version: 5, choice: "1000" });
    const oldEventCount = j.events.length;
    rewindJourney(j, 5);
    expect(j.step).toBe(5);
    expect(j.modern).toBeUndefined();
    expect(j.receipts.map((receipt) => receipt.step)).toEqual([1, 2, 3, 4]);
    expect(j.events.length).toBeGreaterThan(oldEventCount);
    advanceJourney(j, { step: 5, version: j.version, choice: "1" });
    expect(j.step).toBe(5);
    expect(j.modern?.differenceCents).not.toBe(0);
  });
  it("executes restricted financial tools with recorded outputs and denies unknown roles", () => {
    const calls = executeFinancialTools({
      actualCents: 130000000,
      budgetCents: 120000000,
      sourceRefs: ["GL-NOV-2026", "ADJ-001"],
      role: "Auditor",
    });
    expect(calls[1].output.varianceCents).toBe(10000000);
    expect(calls.every((c) => c.durationMs >= 0)).toBe(true);
    expect(() =>
      executeFinancialTools({
        actualCents: 0,
        budgetCents: 1,
        sourceRefs: [],
        role: "intruder" as never,
      }),
    ).toThrow("Forbidden");
  });
});

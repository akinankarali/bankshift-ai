import { describe, it, expect } from "vitest";
import { generateLedger } from "../src/domain/data";
import {
  initialState,
  execute,
  authorize,
  approve,
  audit,
  verifyAudit,
  compare,
  validateControls,
} from "../src/domain/engine";
import { defaultControls, roles } from "../src/domain/model";
describe("Financial integrity", () => {
  it("generates 10,000 reproducible balanced ledger entries", () => {
    const a = generateLedger(42);
    expect(a).toHaveLength(10000);
    expect(a).toEqual(generateLedger(42));
    expect(a).not.toEqual(generateLedger(43));
    expect(a.reduce((s, r) => s + r.amountCents, 0)).toBe(0);
    expect(
      -a
        .filter((r) => r.account === "410001")
        .reduce((s, r) => s + r.amountCents, 0),
    ).toBe(125000000);
    for (let i = 0; i < a.length; i += 2)
      expect(a[i].amountCents + a[i + 1].amountCents).toBe(0);
  });
  it("calculates the clean scenario exactly in integer cents", () => {
    const s = initialState("test");
    s.faults = [];
    const r = execute(s, "maker");
    expect(r.actualCents).toBe(130000000);
    expect(r.varianceCents).toBe(10000000);
    expect(r.variancePct).toBeCloseTo(8.333333);
    expect(r.differenceCents).toBe(0);
    expect(r.status).toBe("Ready for review");
  });
  it("retains the faulty conversion and detects it", () => {
    const r = execute(initialState("test"), "maker");
    expect(r.actualCents).toBe(125005000);
    expect(r.differenceCents).toBe(-4995000);
    expect(r.status).toBe("Blocked");
    expect(r.benchmark.detected).toBe(2);
    expect(r.outcomes.find((o) => o.id === "units")?.status).toBe("Failed");
  });
  it("detects an actual duplicate without silently deduplicating", () => {
    const s = initialState("test");
    s.faults = ["duplicate"];
    const r = execute(s, "maker");
    expect(r.actualCents).toBeGreaterThan(130000000);
    expect(r.outcomes.find((o) => o.id === "duplicates")?.status).toBe(
      "Failed",
    );
  });
  it("blocks missing source evidence", () => {
    const s = initialState("test");
    s.faults = ["missing-evidence"];
    expect(execute(s, "maker").status).toBe("Blocked");
  });
  it("removes unsupported causal claims from report commentary", () => {
    const r = execute(initialState("test"), "maker");
    expect(r.draft).toContain("caused by lending growth");
    expect(r.commentary).not.toContain("caused by lending growth");
    expect(r.trace.provider).toBe("offline-deterministic-v1");
  });
});
describe("Authorization and governance", () => {
  it("enforces role permissions", () => {
    expect(() => authorize("Auditor", "configure")).toThrow("Forbidden");
    expect(() => authorize("Chief Financial Officer", "approve")).toThrow(
      "Forbidden",
    );
    expect(() => authorize("Financial Reporter", "approve")).toThrow(
      "Forbidden",
    );
    expect(() => authorize("Financial Controller", "approve")).not.toThrow();
    for (const role of roles)
      if (role !== "Technology & Data")
        expect(() => authorize(role, "configure")).toThrow();
  });
  it("rejects self-approval and requires submission", () => {
    const s = initialState("test");
    s.faults = [];
    const r = execute(s, "maker");
    expect(() =>
      approve(r, "checker", "Financial Controller", "Reviewed"),
    ).toThrow("submitted");
    r.status = "Submitted";
    expect(() =>
      approve(r, "maker", "Financial Controller", "Reviewed"),
    ).toThrow("own report");
    approve(r, "checker", "Financial Controller", "Reviewed");
    expect(r.status).toBe("Approved");
  });
  it("prevents an undetected financial error from passing approval", () => {
    const s = initialState("test");
    s.faults = ["unit"];
    s.controls = s.controls.map((c) => ({ ...c, enabled: c.mandatory }));
    const r = execute(s, "maker");
    expect(r.benchmark.missed).toBe(1);
    r.status = "Submitted";
    expect(() =>
      approve(r, "checker", "Financial Controller", "Reviewed"),
    ).toThrow("Reconciliation");
  });
  it("cannot disable mandatory controls or substitute implementation", () => {
    const controls = defaultControls();
    controls.find((c) => c.id === "approval")!.enabled = false;
    expect(() => validateControls(controls)).toThrow("Mandatory");
    const other = defaultControls();
    other[0].mechanism = "Human";
    expect(() => validateControls(other)).toThrow("implementation");
  });
  it("records and verifies hash chain tampering", () => {
    const s = initialState("test");
    audit(s, "maker", "run", "started");
    audit(s, "checker", "review", "done");
    expect(verifyAudit(s.events)).toBe(true);
    s.events[0].detail = "tampered";
    expect(verifyAudit(s.events)).toBe(false);
  });
});
describe("Benchmark and isolation", () => {
  it("compares controls without modifying operational state", () => {
    const s = initialState("test");
    const before = JSON.stringify(s);
    const results = compare(s);
    expect(JSON.stringify(s)).toBe(before);
    expect(
      results.find((r) => r.name === "Hybrid")?.run.benchmark.detected,
    ).toBe(2);
    expect(
      results.find((r) => r.name === "AI-heavy")?.run.benchmark.missed,
    ).toBe(1);
    const b = results[0].run.benchmark;
    expect(b.modeledCostEUR).toBe((b.humanMinutes / 60) * 85);
    expect(b.elapsedMs).toBeGreaterThanOrEqual(0);
  });
  it("does not contaminate another scenario", () => {
    const a = initialState("a"),
      b = initialState("b");
    a.faults = [];
    a.controls[0].enabled = false;
    expect(b.faults).toContain("unit");
    expect(b.controls[0].enabled).toBe(true);
  });
  it("honors materiality activation and exposes missed faults", () => {
    const s = initialState("test");
    s.faults = ["unit"];
    s.controls[0].strategy = "Materiality";
    s.controls[0].thresholdCents = 10000000;
    const r = execute(s, "maker");
    expect(r.outcomes[0].status).toBe("Skipped");
    expect(r.benchmark.missed).toBe(1);
  });
  it("clean parallel control runs reconcile without false alarms", () => {
    const s = initialState("test");
    s.faults = [];
    for (const { run } of compare(s)) {
      expect(run.actualCents).toBe(130000000);
      expect(run.benchmark.falseAlarms).toBe(0);
      expect(run.benchmark.detected).toBe(0);
    }
  });
});

describe("Explicit corrective decisions and execution evidence", () => {
  it("keeps injected faults and raw rows while repairs correct the processed report", () => {
    const s = initialState("repair");
    s.faults = ["unit", "duplicate", "missing-evidence", "unsupported-claim"];
    const before = execute(s, "Financial Reporter");
    expect(before.status).toBe("Blocked");
    expect(before.execution?.sourceRecordCount).toBe(10001);
    s.repairs = {
      unitMultiplier: 1000,
      deduplicate: true,
      restoreEvidence: true,
      groundCommentary: true,
    };
    const after = execute(s, "Financial Reporter");
    expect(s.faults).toHaveLength(4);
    expect(after.faults).toHaveLength(4);
    expect(after.execution?.sourceRecordCount).toBe(10001);
    expect(after.execution?.processedRecordCount).toBe(10000);
    expect(after.execution?.quarantinedIds).toEqual(["GL-1-C"]);
    expect(after.actualCents).toBe(130000000);
    expect(after.remainingFaults).toEqual([]);
    expect(after.resolvedFaults).toHaveLength(4);
    expect(after.status).toBe("Ready for review");
    expect(after.benchmark.missed).toBe(0);
    expect(after.execution?.adjustment.sourceRef).toContain("Sheet1!B2");
    expect(after.draft).not.toContain("caused by lending growth");
    expect(before.execution?.processedRecordCount).toBe(10001);
    expect(before.remainingFaults).toHaveLength(4);
  });
  it("a wrong conversion decision remains wrong rather than awarding automatic success", () => {
    const s = initialState("wrong");
    s.repairs = {
      unitMultiplier: 1,
      deduplicate: false,
      restoreEvidence: false,
      groundCommentary: true,
    };
    const r = execute(s, "Financial Reporter");
    expect(r.actualCents).toBe(125005000);
    expect(r.remainingFaults).toEqual(["unit"]);
    expect(r.status).toBe("Blocked");
  });
  it("no change means reproducible amounts and findings but a new execution identity", () => {
    const s = initialState("repeat");
    const a = execute(s, "Financial Reporter"),
      b = execute(s, "Financial Reporter");
    expect(a.id).not.toBe(b.id);
    expect(a.actualCents).toBe(b.actualCents);
    expect(a.outcomes).toEqual(b.outcomes);
    expect(a.execution).toEqual(b.execution);
  });
  it("compares the user-selected configuration and does not change sources or decisions", () => {
    const s = initialState("compare");
    s.controls[0].enabled = false;
    s.controls[3].enabled = false;
    const original = JSON.stringify(s);
    const compared = compare(s);
    expect(compared).toHaveLength(4);
    const custom = compared.find((c) => c.name === "Your configuration")!.run;
    expect(custom.controls).toEqual(s.controls);
    expect(custom.benchmark.missed).toBe(2);
    expect(custom.status).toBe("Blocked");
    expect(
      compared.find((c) => c.name === "Hybrid")?.run.benchmark.detected,
    ).toBe(2);
    expect(JSON.stringify(s)).toBe(original);
  });
});

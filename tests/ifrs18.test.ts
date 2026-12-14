import { describe, it, expect } from "vitest";
import { authorize } from "../src/domain/engine";
import {
  answerIfrs18Question,
  compareIfrs18Approaches,
  defaultIfrs18Assumptions,
  runIfrs18Transformation,
} from "../src/domain/ifrs18/engine";
import { ING_BANK_2025_META } from "../src/domain/ifrs18/data";

describe("IFRS 18 Transition Lab — ING Bank N.V. 2025", () => {
  it("preserves ING Bank N.V. 2025 statutory totals and reconciles with Note 1.2 rounding", () => {
    expect(ING_BANK_2025_META.entity).toBe("ING Bank N.V.");
    const snap = runIfrs18Transformation(
      defaultIfrs18Assumptions(),
      "Financial Reporter",
    );
    expect(snap.resultBeforeTax2025).toBe(9012);
    expect(snap.netResult2025).toBe(6501);
    expect(snap.reconciliation.roundingVarianceExplained).toBe(-1);
    expect(snap.reconciliation.unexplainedDifference).toBe(0);
    expect(snap.reconciliation.passed).toBe(true);
    // Baseline has lease interest (-27m) in Financing and Associates (+200m) in Investing
    expect(snap.investingResult2025).toBe(200);
    expect(snap.financingResult2025).toBe(-27);
    expect(snap.operatingProfit2025).toBe(9012 - 200 - -27); // 8,839m
    // IFRS 18.73-74 bank exception: PBFIT omitted when all Type 1 funding liabilities are in Operating
    expect(snap.presentsProfitBeforeFinancingAndTax).toBe(false);
    expect(snap.profitBeforeFinancingAndTax2025).toBeNull();
  });

  it("applies IFRS 18.65(a)(ii) subordinated debt policy choice and enables PBFIT subtotal", () => {
    const assumptions = defaultIfrs18Assumptions();
    assumptions.nonCustomerFundingPolicy = "subordinated-in-financing";
    assumptions.investingMainBusiness = "investing";
    const snap = runIfrs18Transformation(assumptions, "Financial Reporter");

    // Subordinated loans (-813) + Lease (-27) = -840 in Financing; Associates (+200) + Investment (+129) = 329 in Investing
    expect(snap.financingResult2025).toBe(-840);
    expect(snap.investingResult2025).toBe(329);
    expect(snap.operatingProfit2025).toBe(9012 - 329 - -840); // 9,523m
    expect(snap.presentsProfitBeforeFinancingAndTax).toBe(true);
    expect(snap.profitBeforeFinancingAndTax2025).toBe(9523 + 329);
    expect(snap.approvalStatus).toBe("Ready for accounting review");
  });

  it("detects bank-specific IFRS 18 faults and blocks approval", () => {
    const assumptions = defaultIfrs18Assumptions();
    assumptions.injectedFaults = [
      "generic-corporate-template",
      "inapplicable-subtotal",
      "equity-method-in-operating",
      "unverified-ai-mpm",
    ];
    const snap = runIfrs18Transformation(assumptions, "Technology & Data");
    expect(snap.reconciliation.passed).toBe(false);
    expect(
      snap.controlOutcomes.filter((c) => c.status === "Failed"),
    ).toHaveLength(5);
    expect(snap.approvalStatus).toBe(
      "Illustrative draft — unresolved judgements",
    );
  });

  it("excludes financial ratios and balance-sheet metrics from MPMs", () => {
    const snap = runIfrs18Transformation(
      defaultIfrs18Assumptions(),
      "Financial Reporter",
    );
    const commercialNii = snap.mpms.find((m) => m.id === "mpm-commercial-nii")!;
    const costIncome = snap.mpms.find((m) => m.id === "mpm-cost-income-ratio")!;
    const netCoreLending = snap.mpms.find(
      (m) => m.id === "mpm-net-core-lending",
    )!;
    expect(commercialNii.qualifiesAsMpm).toBe(true);
    expect(costIncome.qualifiesAsMpm).toBe(false);
    expect(netCoreLending.qualifiesAsMpm).toBe(false);
  });

  it("answers IFRS 18 questions deterministically and discloses missing evidence", () => {
    const snap = runIfrs18Transformation(
      defaultIfrs18Assumptions(),
      "Financial Reporter",
    );
    const reply = answerIfrs18Question(
      "Why are associates in Investing?",
      snap,
    );
    expect(reply.answer).toContain("IFRS 18.53(a)");
    expect(reply.references.length).toBeGreaterThan(0);
    expect(reply.limitations.length).toBeGreaterThan(0);

    const bench = compareIfrs18Approaches(defaultIfrs18Assumptions());
    expect(bench).toHaveLength(4);
  });

  it("enforces role permissions across IFRS 18 and governance notes", () => {
    expect(() => authorize("Auditor", "ifrs18-update")).toThrow("Forbidden");
    expect(() => authorize("Financial Reporter", "ifrs18-approve")).toThrow(
      "Forbidden",
    );
    expect(() => authorize("Financial Controller", "ifrs18-approve")).not.toThrow();
    expect(() => authorize("Auditor", "governance-note")).not.toThrow();
    expect(() =>
      authorize("Chief Financial Officer", "governance-note"),
    ).not.toThrow();
    expect(() => authorize("Risk & Compliance", "governance-note")).not.toThrow();
  });
});

import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import { initialState, execute, approve, audit, remediate } from "../engine";
import { generateLedger, adjustment, definition } from "../data";
import { defaultControls, type State } from "../model";
import { journeySteps } from "./steps";
import type { Journey } from "./types";
export type JourneyInput = {
  step: number;
  version: number;
  choice?: string;
  amountEUR?: number;
  note?: string;
  metricRunId?: string;
  checks?: string[];
  hourlyRate?: number;
  implementationEUR?: number;
  recurringEUR?: number;
};
export function startJourney(): Journey {
  const now = new Date().toISOString();
  return {
    id: randomUUID(),
    version: 1,
    step: 1,
    startedAt: now,
    enteredAt: now,
    attempts: [],
    receipts: [],
    events: [],
  };
}
function bank(j: Journey) {
  const s = initialState(j.id, j.sources?.seed ?? 42);
  s.events = j.events;
  s.faults = ["unit"];
  s.repairs = {
    unitMultiplier: 1000,
    deduplicate: false,
    restoreEvidence: false,
    groundCommentary: false,
  };
  return s;
}
function record(j: Journey, actor: string, action: string, detail: string) {
  const s = bank(j);
  audit(s, actor, action, detail);
  j.events = s.events;
}
export function proposalControls(strategy: Journey["strategy"]) {
  return defaultControls().map((c) => ({
    ...c,
    enabled:
      c.mandatory ||
      strategy === "Hybrid" ||
      (strategy === "Rule-based"
        ? c.mechanism === "Rule"
        : c.mechanism === "AI review"),
  }));
}
export function journeyMetric(j: Journey) {
  if (!j.modern || !j.definitionVersion)
    throw new Error("Publish the governed metric before refreshing it");
  return {
    runId: j.modern.id,
    definitionVersion: j.definitionVersion,
    period: definition.period,
    currency: "EUR",
    actualCents: j.modern.actualCents,
    budgetCents: j.modern.budgetCents,
    varianceCents: j.modern.varianceCents,
    variancePct: j.modern.variancePct,
  };
}

export function rewindJourney(j: Journey, targetStep: number): Journey {
  if (
    !Number.isInteger(targetStep) ||
    targetStep < 1 ||
    targetStep >= j.step ||
    j.step > 13
  )
    throw new Error("Choose an earlier completed step to change");
  const now = new Date().toISOString();
  if (targetStep <= 1) {
    delete j.bottleneck;
    delete j.sources;
  }
  if (targetStep <= 3) delete j.manual;
  if (targetStep <= 5) delete j.modern;
  if (targetStep <= 6) delete j.definitionVersion;
  if (targetStep <= 7) delete j.metricReadRunId;
  if (targetStep <= 8) delete j.assisted;
  if (targetStep <= 9) delete j.strategy;
  if (targetStep <= 10) {
    delete j.faultRun;
    delete j.finalRun;
  }
  if (targetStep <= 12) {
    delete j.comparison;
    delete j.completedAt;
  }
  j.receipts = j.receipts.filter((receipt) => receipt.step < targetStep);
  j.step = targetStep;
  j.enteredAt = now;
  j.version++;
  j.lastResult = {
    ok: true,
    title: "Earlier step reopened",
    detail: `Step ${targetStep} is ready for a new decision. Outputs from that step onward will be recalculated. Earlier audit evidence remains retained.`,
  };
  record(
    j,
    "Guided Financial Reporter",
    "Reopen earlier journey step",
    `Reopened step ${targetStep}; downstream outputs were cleared for recalculation.`,
  );
  return j;
}

export function advanceJourney(j: Journey, input: JourneyInput): Journey {
  if (input.version !== j.version || input.step !== j.step || j.step > 12)
    throw new Error("Journey changed. Refresh before continuing.");
  const step = j.step;
  const now = new Date().toISOString();
  let detail = "";
  let actor = "Guided Financial Reporter";
  let done = true;
  if (step === 1) {
    if (
      ![
        "Manual handoffs",
        "Inconsistent definitions",
        "Missing evidence",
      ].includes(input.choice ?? "")
    )
      throw new Error("Choose a current-process bottleneck");
    j.bottleneck = input.choice;
    detail = `Current-state priority: ${j.bottleneck}. This priority is retained in the final implementation record.`;
  }
  if (step === 2) {
    if (!j.bottleneck) throw new Error("Record a process problem first");
    const rows = generateLedger(42);
    j.sources = {
      seed: 42,
      rows: rows.length,
      ledgerCents: -rows
        .filter((r) => r.account === "410001")
        .reduce((s, r) => s + r.amountCents, 0),
      adjustmentAmount: adjustment.amount,
      adjustmentUnit: adjustment.unit,
      budgetCents: 120000000,
    };
    detail = `Collected ${rows.length} balanced ledger entries, approved ADJ-001 (50 EUR thousands), and BUDGET-001. Source owner: Finance Control.`;
  }
  if (step === 3) {
    if (
      !j.sources ||
      input.amountEUR === undefined ||
      !Number.isFinite(input.amountEUR) ||
      input.amountEUR < 0 ||
      input.amountEUR > 1000000
    )
      throw new Error("Enter an adjustment between EUR 0 and EUR 1,000,000");
    const start = performance.now();
    const enteredAdjustmentCents = Math.round(input.amountEUR * 100);
    const actualCents = j.sources.ledgerCents + enteredAdjustmentCents;
    j.manual = {
      enteredAdjustmentCents,
      actualCents,
      varianceCents: actualCents - j.sources.budgetCents,
      elapsedMs: Date.now() - Date.parse(j.enteredAt),
      calculationMs: performance.now() - start,
    };
    detail = `Manual actual EUR ${(actualCents / 100).toFixed(2)}; adjustment entered EUR ${(enteredAdjustmentCents / 100).toFixed(2)}. Task elapsed time includes reading and idle time.`;
  }
  if (step === 4) {
    if (!j.manual) throw new Error("Prepare the manual worksheet first");
    const delta = j.manual.enteredAdjustmentCents - 5000000;
    detail = delta
      ? `The manual adjustment differs from its approved source by EUR ${(delta / 100).toFixed(2)}. The next step moves unit conversion into a repeatable rule.`
      : "Your manual arithmetic reconciles. The modernization still removes repeated copy-and-paste and makes the definition and evidence reusable.";
  }
  if (step === 5) {
    if (!["1", "1000"].includes(input.choice ?? ""))
      throw new Error("Choose a normalization multiplier");
    const s = bank(j);
    s.repairs!.unitMultiplier = Number(input.choice) as 1 | 1000;
    const controls = proposalControls("Rule-based");
    j.modern = execute(s, "Simulated Technology & Data colleague", controls, {
      commentary: false,
    });
    actor = "Simulated Technology & Data colleague";
    done = j.modern.differenceCents === 0;
    detail = `Executed multiplier ${input.choice}: adjustment EUR ${(j.modern.execution!.adjustment.normalizedCents / 100).toFixed(2)}, actual EUR ${(j.modern.actualCents / 100).toFixed(2)}. ${done ? "The same source data now reconciles." : "The financial difference remains. Inspect the source unit and choose again."}`;
  }
  if (step === 6) {
    if (
      !j.modern ||
      j.modern.differenceCents !== 0 ||
      input.choice !== "credit-reversal"
    )
      throw new Error(
        "Select the definition that reverses revenue credits and adds the approved normalized adjustment",
      );
    j.definitionVersion = definition.version;
    detail = `Published ${definition.name} v${definition.version}: grain account / entity / period; owner ${definition.owner}; actual EUR ${(j.modern.actualCents / 100).toFixed(2)}. No additional transactions were created.`;
  }
  if (step === 7) {
    const metric = journeyMetric(j);
    if (input.metricRunId !== metric.runId)
      throw new Error("Refresh the metric API and submit its current run ID");
    j.metricReadRunId = metric.runId;
    detail = `Refreshed /api/journey/metrics, run ${metric.runId.slice(0, 8)}: EUR ${(metric.actualCents / 100).toFixed(2)}. The connected web report agrees with the standardized output. XLSX downloads are static.`;
  }
  if (step === 8) {
    if (!j.metricReadRunId)
      throw new Error("Refresh connected reporting first");
    j.assisted = execute(bank(j), "Guided Financial Reporter");
    detail = `Executed ${j.assisted.trace.calls?.length ?? 0} authorized read-only tool functions and the ${j.assisted.trace.provider} scripted provider. The tools returned the governed metric, variance, sources and definition; the commentary uses their numeric outputs.`;
  }
  if (step === 9) {
    if (
      !j.assisted ||
      !["Rule-based", "AI-heavy", "Hybrid"].includes(input.choice ?? "")
    )
      throw new Error(
        "Choose a control proposal after executing the assistant",
      );
    j.strategy = input.choice as Journey["strategy"];
    const s = bank(j);
    s.faults = ["unit", "duplicate", "unsupported-claim"];
    const test = execute(
      s,
      "Control proposal experiment",
      proposalControls(j.strategy),
    );
    detail = `${j.strategy}: ${test.benchmark.detected} unresolved faults detected, ${test.benchmark.missed} missed by experimental controls; modeled review effort ${test.benchmark.humanMinutes} min. This proposal is isolated and not production-approved.`;
  }
  if (step === 10) {
    if (!j.strategy) throw new Error("Choose controls first");
    const s = bank(j);
    s.controls = proposalControls(j.strategy);
    s.faults = ["unit", "duplicate", "unsupported-claim"];
    if (!j.faultRun) {
      j.faultRun = execute(s, "Guided Financial Reporter");
      done = false;
      detail = `Fault run ${j.faultRun.id.slice(0, 8)} processed ${j.faultRun.execution!.sourceRecordCount} raw rows: actual EUR ${(j.faultRun.actualCents / 100).toFixed(2)}, ${j.faultRun.benchmark.detected} detected and ${j.faultRun.benchmark.missed} missed. Inspect the duplicate ID and unsupported draft, then request the corrective handoff.`;
    } else {
      if (input.choice !== "repair" || (input.note ?? "").trim().length < 10)
        throw new Error(
          "Document why the duplicate should be quarantined and commentary corrected",
        );
      remediate(s, "Technology & Data", "duplicate", "apply");
      record(
        j,
        "Simulated Technology & Data colleague",
        "Quarantine duplicate",
        input.note!,
      );
      remediate(s, "Financial Reporter", "unsupported-claim", "apply");
      j.finalRun = execute(s, "Guided Financial Reporter");
      done = j.finalRun.status === "Ready for review";
      detail = `The simulated data colleague quarantined ${j.finalRun.execution!.quarantinedIds.join(", ")} while retaining ${j.finalRun.execution!.sourceRecordCount} raw rows. The Reporter replaced unsupported commentary. Processed rows: ${j.finalRun.execution!.processedRecordCount}; actual EUR ${(j.finalRun.actualCents / 100).toFixed(2)}; remaining faults ${j.finalRun.remainingFaults!.length}.`;
    }
  }
  if (step === 11) {
    if (!j.finalRun || j.finalRun.status !== "Ready for review")
      throw new Error("A corrected report is required");
    const checks = new Set(input.checks);
    if (
      !["reconciliation", "evidence", "commentary"].every((c) =>
        checks.has(c),
      ) ||
      (input.note ?? "").trim().length < 10
    )
      throw new Error(
        "Inspect all three evidence areas and provide a review request note",
      );
    j.finalRun.status = "Submitted";
    record(
      j,
      "Guided Financial Reporter",
      "Submit to simulated Controller",
      input.note!,
    );
    approve(
      j.finalRun,
      "Simulated Financial Controller colleague",
      "Financial Controller",
      `Simulated policy review: ${input.note}`,
    );
    actor = "Simulated Financial Controller colleague";
    detail =
      "The separate simulated Controller passed the same maker–checker and reconciliation gates. This is a labeled scripted colleague action, not an actual human sign-off or approval of workbench reports.";
  }
  if (step === 12) {
    if (
      j.finalRun?.status !== "Approved" ||
      !j.manual ||
      !j.modern ||
      !j.assisted
    )
      throw new Error("Complete the reviewed evidence chain first");
    const hourlyRate = input.hourlyRate ?? 85,
      implementationEUR = input.implementationEUR ?? 5000,
      recurringEUR = input.recurringEUR ?? 100;
    for (const value of [hourlyRate, implementationEUR, recurringEUR])
      if (!Number.isFinite(value) || value < 0 || value > 1000000)
        throw new Error(
          "Cost assumptions must be between zero and one million",
        );
    const traditionalMinutes = 90,
      modernMinutes = 35 + j.modern.benchmark.humanMinutes,
      assistedMinutes = 25 + j.finalRun.benchmark.humanMinutes;
    const monthlyLaborSavingEUR =
      ((traditionalMinutes - assistedMinutes) / 60) * hourlyRate;
    const monthlyNetSavingEUR = monthlyLaborSavingEUR - recurringEUR;
    j.comparison = {
      hourlyRate,
      implementationEUR,
      recurringEUR,
      traditionalMinutes,
      modernMinutes,
      assistedMinutes,
      monthlyLaborSavingEUR,
      monthlyNetSavingEUR,
      paybackMonths:
        monthlyNetSavingEUR > 0
          ? implementationEUR / monthlyNetSavingEUR
          : null,
    };
    j.completedAt = now;
    detail = `Comparison saved for one monthly close. Modeled net monthly benefit EUR ${monthlyNetSavingEUR.toFixed(2)}. ${monthlyNetSavingEUR > 0 ? "Positive under these assumptions only." : "No positive payback under these assumptions; AI is not automatically the better investment."}`;
  }
  record(j, actor, journeySteps[step - 1].title, detail);
  j.attempts.push({ step, at: now, input: { ...input }, result: detail });
  j.version++;
  j.lastResult = {
    ok: done,
    title: done
      ? "Step completed"
      : step === 10
        ? "Fault test completed — remediation required"
        : "Validation failed — choose again",
    detail,
  };
  if (done) {
    j.receipts.push({
      step,
      title: journeySteps[step - 1].title,
      at: now,
      detail,
    });
    j.step++;
    j.enteredAt = now;
  }
  return j;
}

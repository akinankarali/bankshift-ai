import { executeFinancialTools } from "./financial-tools";
import { performance } from "node:perf_hooks";
import { randomUUID, createHash } from "node:crypto";
import {
  State,
  Run,
  Role,
  Control,
  Fault,
  defaultControls,
  Audit,
  defaultRepairs,
} from "./model";
import { transform } from "./transformation";
import { repairsFor, repairOwners } from "./simulation";
import { offlineProvider } from "./ai";
import { initialIfrs18State, runIfrs18Transformation } from "./ifrs18/engine";
export function initialState(id: string, seed = 42): State {
  const ifrs18 = initialIfrs18State();
  ifrs18.latestRun = runIfrs18Transformation(
    ifrs18.assumptions,
    "System Baseline",
  );
  return {
    id,
    seed,
    repairs: defaultRepairs(),
    ifrs18,
    governanceNotes: [],
    revision: 0,
    faults: ["unit", "unsupported-claim"],
    controls: defaultControls(),
    runs: [],
    events: [],
  };
}
export function authorize(role: Role, action: string) {
  const permissions: Record<string, Role[]> = {
    run: ["Financial Reporter", "Technology & Data"],
    remediate: ["Financial Reporter", "Technology & Data"],
    configure: ["Technology & Data"],
    fault: ["Technology & Data", "Financial Reporter"],
    submit: ["Financial Reporter"],
    approve: ["Financial Controller"],
    reject: ["Financial Controller"],
    reset: ["Technology & Data", "Financial Reporter"],
    "ifrs18-update": ["Financial Reporter", "Technology & Data"],
    "ifrs18-run": ["Financial Reporter", "Technology & Data"],
    "ifrs18-submit": ["Financial Reporter"],
    "ifrs18-approve": ["Financial Controller"],
    "ifrs18-reject": ["Financial Controller"],
    "ifrs18-reset": ["Financial Reporter", "Technology & Data"],
    "governance-note": [
      "Chief Financial Officer",
      "Risk & Compliance",
      "Auditor",
    ],
  };
  if (!permissions[action]?.includes(role))
    throw new Error("Forbidden: this role cannot perform this action");
}
export function execute(
  state: State,
  maker: string,
  controls = state.controls,
  options: { commentary?: boolean } = {},
): Run {
  const start = performance.now();
  const has = (f: Fault) => state.faults.includes(f);
  const { snapshot, repairs } = transform(state);
  const ledger = snapshot.ledgerCents;
  const normalized = snapshot.adjustment.normalizedCents;
  const actual = ledger + normalized;
  const expected = 130000000;
  const variance = actual - 120000000;
  const duplicates = snapshot.duplicateIds.length;
  const sourceRefs = snapshot.adjustment.sourceRef
    ? ["GL-NOV-2026", "ADJ-001", "BUDGET-001"]
    : ["GL-NOV-2026", "BUDGET-001"];
  const calls =
    options.commentary === false
      ? []
      : executeFinancialTools({
          actualCents: actual,
          budgetCents: 120000000,
          sourceRefs,
          role: "Financial Reporter",
        });
  const toolActual = calls.length
    ? Number(calls[0].output.actualCents)
    : actual;
  const toolVariance = calls.length
    ? Number(calls[1].output.varianceCents)
    : variance;
  const originalDraft =
    options.commentary === false
      ? {
          text: "Commentary not requested for this deterministic workflow.",
          evidence: sourceRefs,
        }
      : offlineProvider.generate(
          toolActual,
          toolVariance,
          has("unsupported-claim"),
        );
  const draft =
    options.commentary === false
      ? originalDraft
      : offlineProvider.generate(
          toolActual,
          toolVariance,
          has("unsupported-claim") && !repairs.groundCommentary,
        );
  const unresolved: Fault[] = [];
  if (normalized !== 5000000) unresolved.push("unit");
  if (duplicates) unresolved.push("duplicate");
  if (!snapshot.adjustment.sourceRef) unresolved.push("missing-evidence");
  if (!offlineProvider.review(draft.text)) unresolved.push("unsupported-claim");
  const outcomes = controls.map((c) => {
    let detected: Fault[] = [];
    let evidence = "No exception found";
    if (c.id === "units" && normalized !== 5000000) {
      detected = ["unit"];
      evidence = `ADJ-001: normalized ${normalized} cents; expected 5000000 cents`;
    }
    if (c.id === "duplicates" && duplicates) {
      detected = ["duplicate"];
      evidence = `${duplicates} duplicate source ID(s): ${snapshot.duplicateIds.join(", ")}`;
    }
    if (c.id === "evidence" && !snapshot.adjustment.sourceRef) {
      detected = ["missing-evidence"];
      evidence = "ADJ-001 source evidence unavailable";
    }
    if (c.id === "claims" && !offlineProvider.review(draft.text)) {
      detected = ["unsupported-claim"];
      evidence = "No loan-volume evidence supports the lending-growth claim";
    }
    const skip =
      !c.enabled ||
      (c.strategy === "Materiality" &&
        ["units", "duplicates"].includes(c.id) &&
        Math.abs(actual - expected) < c.thresholdCents);
    return {
      id: c.id,
      name: c.name,
      status: skip
        ? ("Skipped" as const)
        : c.id === "approval"
          ? ("Pending" as const)
          : detected.length
            ? ("Failed" as const)
            : ("Passed" as const),
      evidence: skip
        ? "Control not activated"
        : c.id === "approval"
          ? "Controller must review and approve a submitted report"
          : evidence,
      detected: skip ? [] : detected,
    };
  });
  const detected = new Set(outcomes.flatMap((o) => o.detected));
  const humanMinutes =
    controls.filter((c) => c.enabled).reduce((s, c) => s + c.minutes, 0) +
    outcomes.filter((o) => o.status === "Failed").length * 8;
  // Publication guard is mandatory and separate from the experimental reviewer.
  const commentary =
    options.commentary === false
      ? draft.text
      : offlineProvider.generate(toolActual, toolVariance, false).text;
  return {
    id: randomUUID(),
    seed: state.seed,
    repairs: structuredClone(repairs),
    remainingFaults: unresolved,
    resolvedFaults: state.faults.filter((f) => !unresolved.includes(f)),
    execution: {
      ...snapshot,
      originalDraft: originalDraft.text,
      stages: [
        {
          name: "Collect sources",
          status: "Completed",
          detail: `Read ${snapshot.sourceRecordCount} raw ledger rows and ADJ-001 (50 EUR thousands).`,
        },
        {
          name: "Transform records",
          status:
            duplicates || normalized !== 5000000 ? "Attention" : "Completed",
          detail: `Processed ${snapshot.processedRecordCount} rows; quarantined ${snapshot.quarantinedIds.length}; applied multiplier ${snapshot.adjustment.multiplier}.`,
        },
        {
          name: "Calculate & reconcile",
          status: actual !== expected ? "Attention" : "Completed",
          detail: `Actual EUR ${(actual / 100).toFixed(2)}; difference EUR ${((actual - expected) / 100).toFixed(2)} against the source-approved target.`,
        },
        {
          name: "Produce & validate commentary",
          status: unresolved.includes("unsupported-claim")
            ? "Attention"
            : "Completed",
          detail: unresolved.includes("unsupported-claim")
            ? "Producer draft contains an unsupported cause. Mandatory publication guard removed it from report text."
            : "Draft contains no unsupported injected causal claim.",
        },
        {
          name: "Execute configured controls",
          status: outcomes.some((o) => o.status === "Failed")
            ? "Attention"
            : "Completed",
          detail: `${outcomes.filter((o) => o.status === "Failed").length} failed; ${outcomes.filter((o) => o.status === "Skipped").length} skipped. Final human review remains separate.`,
        },
        {
          name: "Independent approval",
          status: "Waiting",
          detail:
            "A Reporter must submit a reconciled report and a Controller must make a separate approval decision.",
        },
      ],
    },
    at: new Date().toISOString(),
    maker,
    faults: [...state.faults],
    actualCents: actual,
    budgetCents: 120000000,
    varianceCents: variance,
    variancePct: (variance / 120000000) * 100,
    differenceCents: actual - expected,
    outcomes,
    commentary,
    draft: draft.text,
    trace: {
      provider:
        options.commentary === false
          ? "none — deterministic reporting"
          : offlineProvider.id,
      calls,
      promptVersion: "commentary-v1",
      tools: calls.map((call) => call.name),
      evidence: !snapshot.adjustment.sourceRef
        ? ["GL-NOV-2026", "BUDGET-001"]
        : draft.evidence,
      tokens: null,
      costEUR: 0,
    },
    status:
      outcomes.some((o) => o.status === "Failed") ||
      !snapshot.adjustment.sourceRef ||
      actual !== expected
        ? "Blocked"
        : "Ready for review",
    benchmark: {
      elapsedMs: performance.now() - start,
      humanMinutes,
      modeledCostEUR: (humanMinutes / 60) * 85,
      detected: detected.size,
      missed: unresolved.filter((f) => !detected.has(f)).length,
      falseAlarms: outcomes.filter(
        (o) =>
          o.status === "Failed" &&
          !o.detected.some((f) => unresolved.includes(f)),
      ).length,
    },
    controls: structuredClone(controls),
  };
}
export function approve(run: Run, actor: string, role: Role, note: string) {
  authorize(role, "approve");
  if (run.maker === actor)
    throw new Error("Maker cannot approve their own report");
  if (run.status !== "Submitted")
    throw new Error("Report must be submitted before approval");
  if (
    run.differenceCents !== 0 ||
    run.outcomes.some((o) => o.status === "Failed")
  )
    throw new Error("Reconciliation or control exceptions prevent approval");
  run.status = "Approved";
  const stage = run.execution?.stages.find(
    (s) => s.name === "Independent approval",
  );
  if (stage) {
    stage.status = "Completed";
    stage.detail = `Approved by ${actor}: ${note}`;
  }
  const approval = run.outcomes.find((o) => o.id === "approval");
  if (approval) {
    approval.status = "Passed";
    approval.evidence = `Independent review completed by ${actor}: ${note}`;
  }
  run.review = { actor, note, at: new Date().toISOString() };
}
export function audit(
  state: State,
  actor: string,
  action: string,
  detail: string,
) {
  const payload = {
    id: state.events.length + 1,
    at: new Date().toISOString(),
    actor,
    action,
    detail,
    previousHash: state.events.at(-1)?.hash ?? "GENESIS",
  };
  state.events.push({
    ...payload,
    hash: createHash("sha256").update(JSON.stringify(payload)).digest("hex"),
  });
  state.revision++;
}
export function verifyAudit(events: Audit[]) {
  let previous = "GENESIS";
  return events.every((event) => {
    const { hash, ...payload } = event;
    const ok =
      payload.previousHash === previous &&
      createHash("sha256").update(JSON.stringify(payload)).digest("hex") ===
        hash;
    previous = hash;
    return ok;
  });
}
export function compare(state: State) {
  return ["Rule-based", "AI-heavy", "Hybrid", "Your configuration"].map(
    (name) => {
      const controls =
        name === "Your configuration"
          ? structuredClone(state.controls)
          : defaultControls().map((c) => ({
              ...c,
              enabled:
                c.mandatory ||
                name === "Hybrid" ||
                (name === "Rule-based"
                  ? c.mechanism === "Rule"
                  : c.mechanism === "AI review"),
            }));
      return {
        name,
        run: execute(structuredClone(state), "benchmark", controls),
      };
    },
  );
}
export function remediate(
  state: State,
  role: Role,
  fault: Fault,
  choice: string,
) {
  authorize(role, "remediate");
  if (role !== repairOwners[fault])
    throw new Error(
      `Forbidden: ${repairOwners[fault]} must make this decision`,
    );
  const repairs = repairsFor(state);
  if (fault === "unit") {
    if (!["1", "1000", "reset"].includes(choice))
      throw new Error("Invalid conversion decision");
    repairs.unitMultiplier =
      choice === "reset" ? null : (Number(choice) as 1 | 1000);
  } else {
    if (!["apply", "reset"].includes(choice))
      throw new Error("Invalid remediation decision");
    if (fault === "duplicate") repairs.deduplicate = choice === "apply";
    if (fault === "missing-evidence")
      repairs.restoreEvidence = choice === "apply";
    if (fault === "unsupported-claim")
      repairs.groundCommentary = choice === "apply";
  }
  state.repairs = repairs;
}
export function validateControls(controls: Control[]) {
  const defaults = defaultControls();
  if (
    controls.length !== defaults.length ||
    new Set(controls.map((c) => c.id)).size !== defaults.length
  )
    throw new Error("Invalid control set");
  for (const base of defaults) {
    const c = controls.find((c) => c.id === base.id);
    if (
      !c ||
      c.mechanism !== base.mechanism ||
      c.mandatory !== base.mandatory ||
      c.minutes !== base.minutes ||
      c.stage !== base.stage
    )
      throw new Error("Control implementation cannot be changed");
    if (c.strategy === "Materiality" && !["units", "duplicates"].includes(c.id))
      throw new Error(
        "Financial materiality cannot activate a non-financial risk check",
      );
    if (
      base.mandatory &&
      (!c.enabled || c.strategy !== "Every run" || c.thresholdCents !== 0)
    )
      throw new Error("Mandatory controls cannot be bypassed");
  }
}

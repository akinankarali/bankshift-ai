"use client";
import { useState } from "react";
import { ArrowRight, FileSearch, Play } from "lucide-react";
import type { State, Role, Fault, Run } from "@/domain/model";
import {
  faultLabels,
  repairOwners,
  repairsFor,
  remainingFaults,
  pendingChanges,
} from "@/domain/simulation";
type Action = (body: {
  action: string;
  [key: string]: unknown;
}) => Promise<boolean>;
const euro = (c: number) =>
  (c / 100).toLocaleString("en-IE", { style: "currency", currency: "EUR" });
const descriptions: Record<
  Fault,
  { cause: string; decision: string; effect: string }
> = {
  unit: {
    cause:
      "ADJ-001 stores 50 in EUR thousands. Reading it as EUR produces 50 instead of 50,000.",
    decision: "Choose the multiplier used by the normalization rule.",
    effect:
      "A multiplier of 1,000 restores EUR 49,950 of missing income. A multiplier of 1 keeps the error; the next run will still fail.",
  },
  duplicate: {
    cause:
      "The same source revenue ID appears twice. Summing both overstates revenue.",
    decision: "Quarantine repeated source IDs before aggregation.",
    effect:
      "Keep the first occurrence and exclude later occurrences from the processed ledger. Raw source records stay unchanged and excluded IDs are recorded.",
  },
  "missing-evidence": {
    cause:
      "The adjustment amount exists, but its source reference is absent from the execution evidence.",
    decision: "Reattach the approved synthetic adjustment source.",
    effect:
      "Bind ADJ-001 to adjustments-nov-2026.xlsx#Sheet1!B2. The amount does not change; the evidence check can pass. This is a simulated source recovery, not an external file lookup.",
  },
  "unsupported-claim": {
    cause:
      "The producer attributes income growth to lending without loan-volume evidence.",
    decision: "Replace the causal explanation with evidence-only commentary.",
    effect:
      "Regenerate the draft using the calculated income and budget variance, explicitly stating that the cause is unknown. The financial amount does not change.",
  },
};
export function Investigation({
  state,
  role,
  busy,
  onAction,
  onRole,
  onNavigate,
}: {
  state: State;
  role: Role;
  busy: boolean;
  onAction: Action;
  onRole: (r: Role) => void;
  onNavigate: (p: string) => void;
}) {
  const run = state.runs.at(-1);
  const faults = Array.from(
    new Set([
      ...(run?.faults ?? []),
      ...state.faults,
      ...(run ? remainingFaults(run) : []),
    ]),
  );
  return (
    <>
      <section className="panel">
        <span className="eyebrow">INVESTIGATE → DECIDE → EXECUTE → VERIFY</span>
        <h2>Fix the process. Preserve the evidence.</h2>
        <p>
          A fault checkbox defines the experiment. A corrective decision changes
          how that same data is processed. Keep the faults injected, inspect the
          evidence, and apply a justified repair. The next execution proves
          whether it worked.
        </p>
        {pendingChanges(state) && (
          <div className="notice">
            Decisions or settings have changed since the latest run. Current
            findings are historical until you rerun.
          </div>
        )}
        <div className="actions">
          <button
            disabled={
              busy ||
              !["Financial Reporter", "Technology & Data"].includes(role)
            }
            onClick={() => onAction({ action: "run" })}
          >
            <Play size={16} />
            Execute with saved decisions
          </button>
          <button
            className="secondary"
            onClick={() => onNavigate("Run results")}
          >
            Inspect latest execution
            <ArrowRight size={15} />
          </button>
        </div>
      </section>
      {!run ? (
        <section className="panel">
          <h3>Capture a baseline first.</h3>
          <p>
            Execute the scenario to inspect the failed records and commentary
            before applying corrective decisions.
          </p>
        </section>
      ) : faults.length ? (
        faults.map((f) => (
          <Decision
            key={f}
            fault={f}
            state={state}
            run={run}
            role={role}
            busy={busy}
            onAction={onAction}
            onRole={onRole}
          />
        ))
      ) : (
        <section className="panel">
          <h3>No fault or corrective task in this scenario.</h3>
          <p>
            Your clean report can continue to review. To test failures, select
            them in Fault injection and execute another run.
          </p>
          <button onClick={() => onNavigate("Report & approval")}>
            Review the report
          </button>
        </section>
      )}
    </>
  );
}
function Decision({
  fault,
  state,
  run,
  role,
  busy,
  onAction,
  onRole,
}: {
  fault: Fault;
  state: State;
  run: Run;
  role: Role;
  busy: boolean;
  onAction: Action;
  onRole: (r: Role) => void;
}) {
  const [choice, setChoice] = useState("");
  const [note, setNote] = useState("");
  const repairs = repairsFor(state);
  const owner = repairOwners[fault];
  const content = descriptions[fault];
  const execution = run.execution;
  const unresolved = remainingFaults(run).includes(fault);
  const detected = run.outcomes.filter((o) => o.detected.includes(fault));
  const active =
    fault === "unit"
      ? repairs.unitMultiplier !== null
      : fault === "duplicate"
        ? repairs.deduplicate
        : fault === "missing-evidence"
          ? repairs.restoreEvidence
          : repairs.groundCommentary;
  const evidence =
    fault === "unit"
      ? `Source ADJ-001: 50 EUR thousands. Latest multiplier: ${execution?.adjustment.multiplier ?? "unavailable in this historical run"}. Latest normalized amount: ${execution ? euro(execution.adjustment.normalizedCents) : "unavailable"}.`
      : fault === "duplicate"
        ? `Raw rows: ${execution?.sourceRecordCount ?? "unavailable"}. Processed rows: ${execution?.processedRecordCount ?? "unavailable"}. Duplicate IDs remaining: ${execution?.duplicateIds.join(", ") || "none recorded"}. Quarantined IDs: ${execution?.quarantinedIds.join(", ") || "none"}.`
        : fault === "missing-evidence"
          ? `ADJ-001 source reference in latest run: ${execution?.adjustment.sourceRef ?? "MISSING"}. The known synthetic approved source is ${"adjustments-nov-2026.xlsx#Sheet1!B2"}.`
          : run.draft;
  return (
    <section
      className="panel investigation-card"
      aria-label={faultLabels[fault]}
    >
      <div className="panel-title">
        <div>
          <span className="eyebrow">DECISION OWNER · {owner}</span>
          <h3>{faultLabels[fault]}</h3>
        </div>
        <span className={`badge ${unresolved ? "amber" : "green"}`}>
          {unresolved ? "Unresolved in latest run" : "Resolved in latest run"}
        </span>
      </div>
      <p>{content.cause}</p>
      <div className="evidence-box">
        <strong>
          <FileSearch size={16} />
          Evidence from run {run.id.slice(0, 8)}
        </strong>
        <p>{evidence}</p>
        <small>
          {detected.length
            ? `Detected by: ${detected.map((c) => c.name).join(", ")}`
            : unresolved
              ? "Not detected by the configured controls. Shown from scenario ground truth."
              : "No unresolved fault remains in this run."}
        </small>
      </div>
      <h4>{content.decision}</h4>
      <p>{content.effect}</p>
      <p className="saved-decision">
        <strong>Saved decision for next execution:</strong>{" "}
        {active
          ? fault === "unit"
            ? `Use multiplier ${repairs.unitMultiplier}.`
            : "Apply this repair."
          : "No corrective action selected."}
      </p>
      {role !== owner ? (
        <button
          className="secondary"
          disabled={busy}
          onClick={() => onRole(owner)}
        >
          Switch to {owner}
          <ArrowRight size={15} />
        </button>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await onAction({
              action: "remediate",
              fault,
              choice: fault === "unit" ? choice : "apply",
              note,
            });
            if (ok) setNote("");
          }}
        >
          {fault === "unit" && (
            <fieldset className="decision-options">
              <legend>Which multiplier matches “EUR thousands”?</legend>
              {["1", "1000"].map((n) => (
                <label key={n}>
                  <input
                    type="radio"
                    name="unit-multiplier"
                    value={n}
                    checked={choice === n}
                    onChange={() => setChoice(n)}
                    disabled={busy}
                  />
                  <span>
                    <strong>
                      Multiply by {Number(n).toLocaleString("en-IE")}
                    </strong>
                    <small>50 becomes {euro(50 * Number(n) * 100)}</small>
                  </span>
                </label>
              ))}
            </fieldset>
          )}
          <label>
            Decision justification
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Explain the evidence supporting your decision (at least 10 characters)"
              maxLength={2000}
              disabled={busy}
            />
          </label>
          <div className="actions">
            <button
              type="submit"
              disabled={
                busy || note.trim().length < 10 || (fault === "unit" && !choice)
              }
            >
              Save corrective decision
            </button>
            {active && (
              <button
                type="button"
                className="secondary"
                disabled={busy || note.trim().length < 10}
                onClick={() =>
                  onAction({
                    action: "remediate",
                    fault,
                    choice: "reset",
                    note,
                  })
                }
              >
                Remove this correction
              </button>
            )}
          </div>
          <small className="muted">
            Saved decisions are audited and apply to the next execution. They do
            not overwrite source records or past results.
          </small>
        </form>
      )}
    </section>
  );
}

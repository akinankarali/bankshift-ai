"use client";
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Database,
  Play,
  LoaderCircle,
} from "lucide-react";
import type { State } from "@/domain/model";
import {
  sameInputs,
  pendingChanges,
  remainingFaults,
  faultLabels,
} from "@/domain/simulation";
const euro = (c: number) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
  }).format(c / 100);
export function RunResults({
  state,
  running,
  canRun,
  onRun,
  onNavigate,
}: {
  state: State;
  running: boolean;
  canRun: boolean;
  onRun: () => void;
  onNavigate: (page: string) => void;
}) {
  const [selected, setSelected] = useState("");
  if (running)
    return (
      <section className="execution-loading" role="status" aria-live="polite">
        <LoaderCircle className="spin" size={32} />
        <h2>Executing the financial close…</h2>
        <p>
          Reading synthetic sources, applying your decisions, calculating
          income, and evaluating controls. Results will appear here when the
          server finishes.
        </p>
      </section>
    );
  const index = selected
    ? state.runs.findIndex((r) => r.id === selected)
    : state.runs.length - 1;
  const run = state.runs[index] ?? state.runs.at(-1);
  const previous = state.runs[index - 1];
  if (!run)
    return (
      <section className="panel">
        <h2>No run has completed yet.</h2>
        <p>
          Select the conditions in Fault injection, then execute the scenario.
          Each run creates a saved result and evidence snapshot.
        </p>
        <button disabled={!canRun} onClick={onRun}>
          <Play size={16} />
          Execute scenario
        </button>
      </section>
    );
  const same = previous && sameInputs(run, previous);
  const unresolved = remainingFaults(run);
  const execution = run.execution;
  const isLatest = run.id === state.runs.at(-1)?.id;
  return (
    <div className="run-results">
      <section className="panel result-summary" aria-label="Execution result">
        <div className="panel-title">
          <div>
            <span className="eyebrow">
              EXECUTION COMPLETE · RUN {index + 1}
            </span>
            <h2>
              {run.status === "Blocked"
                ? "The close ran. This report is blocked."
                : run.status === "Approved"
                  ? "The report is independently approved."
                  : run.status === "Submitted"
                    ? "The report is waiting for its Controller."
                    : run.status === "Rejected"
                      ? "The Controller requested a correction."
                      : "The close ran. The report is ready for review."}
            </h2>
            <p>
              Completed {new Date(run.at).toLocaleString("en-GB")} · Run ID{" "}
              <code>{run.id.slice(0, 8)}</code> · Prepared by {run.maker}
            </p>
          </div>
          <span
            className={`badge ${run.status === "Blocked" ? "amber" : "green"}`}
          >
            {run.status}
          </span>
        </div>
        <label className="run-history">
          Inspect a saved execution
          <select value={run.id} onChange={(e) => setSelected(e.target.value)}>
            {state.runs.map((r, i) => (
              <option key={r.id} value={r.id}>
                Run {i + 1} · {r.status} · {r.id.slice(0, 8)}
              </option>
            ))}
          </select>
        </label>
        {same ? (
          <div className="notice" role="status">
            <strong>Same inputs, same financial result.</strong> This is a new
            execution with a new run ID. Your seed, faults, corrective
            decisions, and controls did not change, so the deterministic
            financial result is unchanged. Executing a scenario detects
            problems; it does not repair them. Any new report still requires its
            own independent review.
          </div>
        ) : previous ? (
          <div className="notice">
            <strong>Your settings changed.</strong> Compare the actual figures
            and control outcomes below. A control change can improve detection
            without changing the amount in the report.
          </div>
        ) : (
          <div className="notice">
            <strong>This is your baseline run.</strong> Inspect the findings,
            choose corrective actions, then rerun to see what your decisions
            changed.
          </div>
        )}
        {isLatest && pendingChanges(state) && (
          <div className="notice error">
            New settings or decisions have not been executed. This saved result
            still describes the previous inputs.
          </div>
        )}
        <div className="result-metrics">
          <div>
            <span>Calculated interest income</span>
            <strong>{euro(run.actualCents)}</strong>
            <small>Expected {euro(130000000)}</small>
          </div>
          <div className={run.differenceCents ? "has-error" : ""}>
            <span>Reconciliation difference</span>
            <strong>{euro(run.differenceCents)}</strong>
            <small>
              {run.differenceCents
                ? "Must be resolved before submission"
                : "Financial reconciliation passed"}
            </small>
          </div>
          <div>
            <span>Problems after corrections</span>
            <strong>{unresolved.length}</strong>
            <small>
              {run.benchmark.detected} detected · {run.benchmark.missed} missed
              by configured controls
            </small>
          </div>
          <div>
            <span>Measured engine time</span>
            <strong>{run.benchmark.elapsedMs.toFixed(2)} ms</strong>
            <small>
              Human effort separately modeled: {run.benchmark.humanMinutes} min
            </small>
          </div>
        </div>
        <div className="result-next">
          <div>
            <h3>
              {unresolved.length
                ? "Next decision: investigate and correct the causes."
                : run.status === "Approved"
                  ? "Next: inspect or export your evidence."
                  : "Next: inspect the report and complete the handover."}
            </h3>
            <p>
              {unresolved.length
                ? "The failure conditions remain in the source scenario. Apply a documented repair to the processing pipeline; do not erase the experiment to make a result pass."
                : "A reconciled output is not an approval. Review the commentary and evidence, then follow the Reporter → Controller handover."}
            </p>
          </div>
          <button
            onClick={() =>
              onNavigate(
                unresolved.length
                  ? "Investigation"
                  : run.status === "Approved"
                    ? "Audit & evidence"
                    : "Report & approval",
              )
            }
          >
            {unresolved.length
              ? "Investigate & resolve"
              : run.status === "Approved"
                ? "Open audit evidence"
                : "Open report & approval"}
            <ArrowRight size={16} />
          </button>
        </div>
      </section>
      <section className="panel">
        <div className="panel-title">
          <div>
            <h3>What changed from the previous run?</h3>
            <p>
              Saved outputs, not estimates. Financial values are shown to the
              cent.
            </p>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Measure</th>
                <th>Previous run</th>
                <th>This run</th>
                <th>Change</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Actual income", previous?.actualCents, run.actualCents, true],
                [
                  "Reconciliation difference",
                  previous?.differenceCents,
                  run.differenceCents,
                  true,
                ],
                [
                  "Failed controls",
                  previous?.outcomes.filter((o) => o.status === "Failed")
                    .length,
                  run.outcomes.filter((o) => o.status === "Failed").length,
                  false,
                ],
                [
                  "Missed faults",
                  previous?.benchmark.missed,
                  run.benchmark.missed,
                  false,
                ],
                [
                  "Modeled review minutes",
                  previous?.benchmark.humanMinutes,
                  run.benchmark.humanMinutes,
                  false,
                ],
              ].map(([label, before, after, financial]) => (
                <tr key={String(label)}>
                  <td>{label}</td>
                  <td>
                    {before === undefined
                      ? "No previous run"
                      : financial
                        ? euro(Number(before))
                        : before}
                  </td>
                  <td>{financial ? euro(Number(after)) : after}</td>
                  <td>
                    {before === undefined
                      ? "Baseline"
                      : financial
                        ? euro(Number(after) - Number(before))
                        : Number(after) - Number(before)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <h3>Execution evidence: what the engine actually did</h3>
        <p className="muted">
          Diagnostic execution evaluates all checks so you can inspect failures
          together. A completed calculation does not distribute or approve the
          report.
        </p>
        {execution ? (
          <>
            <div className="execution-stages">
              {execution.stages.map((s, i) => (
                <article key={s.name}>
                  <span className={s.status === "Attention" ? "attention" : ""}>
                    {s.status === "Completed" ? (
                      <CheckCircle2 size={18} />
                    ) : s.status === "Attention" ? (
                      <AlertTriangle size={18} />
                    ) : (
                      i + 1
                    )}
                  </span>
                  <div>
                    <strong>{s.name}</strong>
                    <p>{s.detail}</p>
                  </div>
                  <span className="badge">{s.status}</span>
                </article>
              ))}
            </div>
            <details>
              <summary>Inspect the source-to-output calculation</summary>
              <div className="table-wrap">
                <table>
                  <tbody>
                    <tr>
                      <th>Raw ledger rows</th>
                      <td>{execution.sourceRecordCount}</td>
                    </tr>
                    <tr>
                      <th>Processed rows</th>
                      <td>{execution.processedRecordCount}</td>
                    </tr>
                    <tr>
                      <th>Quarantined duplicate IDs</th>
                      <td>{execution.quarantinedIds.join(", ") || "None"}</td>
                    </tr>
                    <tr>
                      <th>Raw ledger revenue</th>
                      <td>{euro(execution.sourceLedgerCents)}</td>
                    </tr>
                    <tr>
                      <th>Processed ledger revenue</th>
                      <td>{euro(execution.ledgerCents)}</td>
                    </tr>
                    <tr>
                      <th>Adjustment normalization</th>
                      <td>
                        {execution.adjustment.amount}{" "}
                        {execution.adjustment.unit} ×{" "}
                        {execution.adjustment.multiplier} ={" "}
                        {euro(execution.adjustment.normalizedCents)}
                      </td>
                    </tr>
                    <tr>
                      <th>Adjustment evidence</th>
                      <td>
                        {execution.adjustment.sourceRef ??
                          "MISSING — approval is blocked"}
                      </td>
                    </tr>
                    <tr>
                      <th>Calculated actual</th>
                      <td>
                        {euro(execution.ledgerCents)} +{" "}
                        {euro(execution.adjustment.normalizedCents)} ={" "}
                        {euro(run.actualCents)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </details>
          </>
        ) : (
          <p>
            This historical run predates detailed execution traces. Execute a
            new run to capture them; the original snapshot is retained.
          </p>
        )}
      </section>
      <section className="panel">
        <h3>Control outcomes and detection limits</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Control</th>
                <th>Previous</th>
                <th>This run</th>
                <th>Evidence</th>
              </tr>
            </thead>
            <tbody>
              {run.outcomes.map((o) => (
                <tr key={o.id}>
                  <td>{o.name}</td>
                  <td>
                    {previous?.outcomes.find((p) => p.id === o.id)?.status ??
                      "—"}
                  </td>
                  <td>
                    <span
                      className={`badge ${o.status === "Failed" ? "amber" : o.status === "Passed" ? "green" : ""}`}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td>{o.evidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {unresolved
          .filter((f) => !run.outcomes.some((o) => o.detected.includes(f)))
          .map((f) => (
            <p className="notice error" key={f}>
              <strong>Missed by the configured controls:</strong>{" "}
              {faultLabels[f]}. This is disclosed by the simulation’s known
              ground truth, not a successful detection. Mandatory financial and
              publication guards still apply.
            </p>
          ))}
        <div className="actions">
          <button className="secondary" onClick={() => onNavigate("Benchmark")}>
            Compare control strategies
            <ArrowRight size={15} />
          </button>
          <button className="secondary" disabled={!canRun} onClick={onRun}>
            <Play size={15} />
            Run again with current settings
          </button>
          <a className="button secondary" href="/api/export?format=json">
            <Database size={15} />
            Export all run evidence
          </a>
        </div>
      </section>
    </div>
  );
}

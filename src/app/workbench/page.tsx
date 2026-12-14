"use client";
import { useEffect, useState, useRef } from "react";
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  BarChart3,
  Blocks,
  BookOpen,
  Check,
  ChevronRight,
  Database,
  FileCheck2,
  FlaskConical,
  Landmark,
  LayoutDashboard,
  Play,
  RotateCcw,
  ShieldCheck,
  Workflow,
  SearchCheck,
  ListChecks,
  Scale,
} from "lucide-react";
import { roles, Role, State, Entry, Control, Fault, Run } from "@/domain/model";
import { adjustment, definition } from "@/domain/data";
import type { IfrsRule } from "@/domain/ifrs18/types";
import type { Ifrs18BenchmarkRow } from "@/domain/ifrs18/engine";
import { ChoiceSelect } from "@/components/choice-select";
import { RunResults } from "@/components/run-results";
import { Investigation } from "@/components/investigation";
import { Ifrs18Lab } from "@/components/ifrs18-lab";
import {
  AiPlacementStrip,
  RoleWorkspacePanel,
} from "@/components/role-workspace";
import {
  repairsFor,
  remainingFaults,
  pendingChanges,
} from "@/domain/simulation";
import { SimulationGuide, DecisionHelp } from "@/components/simulation-guide";
type Payload = {
  state: State;
  role: Role;
  rows: Entry[];
  recordCount: number;
  adjustment: typeof adjustment;
  definition: typeof definition;
  comparison: { name: string; run: Run }[];
  auditValid: boolean;
  ifrs18Rules: IfrsRule[];
  ifrs18Benchmark: Ifrs18BenchmarkRow[];
};
const money = (c: number) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
  }).format(c / 100);
const navGroups = [
  {
    label: "1. MONTHLY CLOSE (MERIDIAN)",
    items: [
      { name: "Command center", icon: LayoutDashboard },
      { name: "Run results", icon: ListChecks },
      { name: "Investigation", icon: SearchCheck },
      { name: "Report & approval", icon: FileCheck2 },
    ],
  },
  {
    label: "2. IFRS 18 LAB (ING 2025)",
    items: [{ name: "IFRS 18 Transition Lab", icon: Scale }],
  },
  {
    label: "3. CONTROLS, AI & TECH",
    items: [
      { name: "Source explorer", icon: Database },
      { name: "Transformation lab", icon: Blocks },
      { name: "Control studio", icon: Workflow },
      { name: "Fault injection", icon: FlaskConical },
      { name: "Benchmark", icon: BarChart3 },
      { name: "Audit & evidence", icon: ShieldCheck },
      { name: "Technical blueprint", icon: BookOpen },
    ],
  },
];
const roleHelp: Record<Role, string> = {
  "Financial Reporter":
    "Investigate the variance, prepare a reconciled report, and submit it for independent review.",
  "Financial Controller":
    "Challenge the evidence and approve or reject the submitted report.",
  "Chief Financial Officer":
    "Compare control strategies and inspect modeled cost, effort, and residual risk.",
  Auditor:
    "Independently inspect lineage, execution evidence, and the audit chain.",
  "Risk & Compliance":
    "Challenge control coverage, missed faults, and unresolved reporting risks.",
  "Technology & Data":
    "Inspect the pipeline, configure controls, and correct the transformation fault.",
};
const faultNames: Record<Fault, string> = {
  unit: "Incorrect unit conversion",
  duplicate: "Duplicate ledger transaction",
  "missing-evidence": "Missing adjustment evidence",
  "unsupported-claim": "Unsupported AI explanation",
};
export default function Home() {
  const [data, setData] = useState<Payload>();
  const [page, setPage] = useState("Command center");
  const [busy, setBusy] = useState(false);
  const [running, setRunning] = useState(false);
  const actionLock = useRef(false);
  const initializing = useRef(false);
  const [reviewChecks, setReviewChecks] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState("Interactive simulation");
  const [note, setNote] = useState("");
  const [search, setSearch] = useState("");
  const [tour, setTour] = useState(0);
  async function refresh() {
    const r = await fetch("/api/state");
    if (!r.ok) throw new Error((await r.json()).error);
    const payload: Payload = await r.json();
    setData(payload);
    return payload;
  }
  async function role(role: Role) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const r = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!r.ok) throw new Error((await r.json()).error);
      await refresh();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (initializing.current) return;
    initializing.current = true;
    const params = new URLSearchParams(window.location.search);
    const requestedRole = params.get("role");
    const requestedPage = params.get("workspace");
    if (
      requestedPage &&
      navGroups.some((group) =>
        group.items.some((item) => item.name === requestedPage),
      )
    )
      setPage(requestedPage);
    fetch("/api/state")
      .then(async (r) => {
        if (r.ok) setData(await r.json());
        else await role("Financial Reporter");
        if (requestedRole && roles.includes(requestedRole as Role))
          await role(requestedRole as Role);
      })
      .catch((e) => setError(String(e)));
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("workspace-title")?.focus({ preventScroll: true });
  }, [page]);
  useEffect(() => {
    setReviewChecks([]);
    setNote("");
  }, [data?.state.runs.at(-1)?.id, data?.role]);
  async function act(body: {
    action: string;
    [key: string]: unknown;
  }): Promise<boolean> {
    if (actionLock.current) return false;
    actionLock.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    if (body.action === "run") {
      setRunning(true);
      setPage("Run results");
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    if (body.action === "configure")
      setData((previous) =>
        previous
          ? {
              ...previous,
              state: {
                ...previous.state,
                controls: body.controls as Control[],
              },
            }
          : previous,
      );
    if (body.action === "fault")
      setData((previous) =>
        previous
          ? {
              ...previous,
              state: { ...previous.state, faults: body.faults as Fault[] },
            }
          : previous,
      );
    try {
      const payload = ["submit", "approve", "reject"].includes(body.action)
        ? { ...body, runId: data?.state.runs.at(-1)?.id, reviewChecks }
        : body;
      const response = await fetch("/api/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error((await response.json()).error);
      const updated = await refresh();
      const latest = updated.state.runs.at(-1);
      const feedback: Record<string, string> = {
        run: `Run ${updated.state.runs.length} completed · ${latest?.status}. Results and evidence are shown below.`,
        fault:
          "Experiment conditions saved. Existing corrective decisions still apply. Execute to measure the result.",
        configure:
          "Control settings saved. Execute to test your configuration, or compare it against the reference strategies in Benchmark.",
        remediate:
          "Corrective decision recorded. Source faults are preserved. Execute with saved decisions to verify its effect.",
        submit:
          "Report submitted. Switch to Financial Controller to inspect the evidence and make an independent decision.",
        approve:
          "Report approved. The review decision and evidence have been recorded.",
        reject:
          "Correction requested. The Reporter must prepare a new run before resubmitting.",
        reset:
          "Scenario reset. Faults, controls and corrective decisions are back to the initial experiment; audit history is retained.",
        "ifrs18-update":
          "IFRS 18 assumptions updated and subtotals recalculated deterministically.",
        "ifrs18-run":
          "IFRS 18 transformation executed and reconciliation checked.",
        "ifrs18-submit":
          "Illustrative IFRS 18 presentation submitted. Switch to Financial Controller to review and sign off.",
        "ifrs18-approve":
          "Illustrative IFRS 18 treatment approved and recorded in the audit chain.",
        "ifrs18-reject":
          "IFRS 18 correction requested. Review feedback and adjust assumptions.",
        "ifrs18-reset":
          "IFRS 18 Transition Lab reset to baseline ING Bank N.V. 2025 state.",
        "governance-note":
          "Governance observation recorded in the tamper-evident audit chain.",
      };
      setMessage(feedback[body.action] ?? "Decision recorded.");
      return true;
    } catch (e) {
      setError(
        (body.action === "run" ? "Execution could not be confirmed. " : "") +
          (e instanceof Error ? e.message : String(e)),
      );
      window.scrollTo({ top: 0, behavior: "instant" });
      try {
        await refresh();
      } catch {}
      return false;
    } finally {
      setBusy(false);
      setRunning(false);
      actionLock.current = false;
    }
  }
  if (!data)
    return (
      <main className="loading">
        <Landmark size={40} />
        <h1>BankShift AI</h1>
        <p>{error || "Preparing your isolated Meridian Bank workspace…"}</p>
        {error && (
          <button onClick={() => role("Financial Reporter")}>Retry</button>
        )}
      </main>
    );
  const { state } = data;
  const run = state.runs.at(-1);
  const repairs = repairsFor(state);
  const nextMultiplier =
    repairs.unitMultiplier ?? (state.faults.includes("unit") ? 1 : 1000);
  const canRun = ["Financial Reporter", "Technology & Data"].includes(
    data.role,
  );
  const canConfigure = data.role === "Technology & Data";
  function config(c: Control, patch: Partial<Control>) {
    act({
      action: "configure",
      controls: state.controls.map((x) =>
        x.id === c.id ? { ...x, ...patch, version: x.version + 1 } : x,
      ),
    });
  }
  const exportLinks = (
    <div className="actions">
      <a className="button secondary" href="/api/export?format=xlsx">
        <ArrowDownToLine size={15} /> Excel workbook
      </a>
      <a className="button secondary" href="/api/export?format=json">
        Evidence JSON
      </a>
      <a className="button secondary" href="/api/export?format=md">
        Blueprint
      </a>
    </div>
  );
  const outcomeTable = run ? (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Control</th>
            <th>Outcome</th>
            <th>Execution evidence</th>
          </tr>
        </thead>
        <tbody>
          {run.outcomes.map((o) => (
            <tr key={o.id}>
              <td>{o.name}</td>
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
  ) : (
    <p className="empty">Run the scenario to inspect control evidence.</p>
  );
  return (
    <div className="app">
      <aside>
        <a className="brand" href="/">
          <span className="brand-icon">
            <Landmark size={23} />
          </span>
          <span>
            BankShift<span className="ai"> AI</span>
            <small>TRANSFORMATION LAB</small>
          </span>
        </a>
        <div className="bank">
          <span className="bank-avatar">M</span>
          <div>
            Meridian Bank<small>Amsterdam, Netherlands</small>
          </div>
          <span className="dot" />
        </div>
        <nav>
          {navGroups.map((group) => (
            <div key={group.label} className="nav-group">
              <div className="nav-label">{group.label}</div>
              {group.items.map((n) => (
                <button
                  key={n.name}
                  className={page === n.name ? "active" : ""}
                  onClick={() => setPage(n.name)}
                >
                  <n.icon size={18} />
                  {n.name}
                  {page === n.name && <ChevronRight size={15} />}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="badge dark">
            <span className="dot" /> LOCAL SANDBOX
          </span>
          <p>
            Build the future.
            <br />
            Control the risk.
            <br />
            Prove the value.
          </p>
          <small>Fictional bank · Synthetic data only</small>
        </div>
      </aside>
      <div className="main">
        <header>
          <div className="breadcrumb">
            Workspace <ChevronRight size={13} /> <strong>{page}</strong>
          </div>
          <div className="header-right">
            <span className="offline">
              <span className="dot" /> Offline AI simulation
            </span>
            <ChoiceSelect
              label="Workspace role"
              value={data.role}
              options={roles.map((r) => ({
                value: r,
                description: roleHelp[r],
              }))}
              onChange={(value) => role(value as Role)}
              disabled={busy}
              hint="Choose whose decision to make. Your scenario and results stay the same."
            />
            <span className="avatar">
              {data.role
                .split(" ")
                .map((w) => w[0])
                .slice(0, 2)
                .join("")}
            </span>
          </div>
        </header>
        <main>
          <div className="page-top">
            <div>
              <div className="eyebrow">
                {page === "IFRS 18 Transition Lab"
                  ? "ING BANK N.V. / ANNUAL REPORT 2025 · IFRS 18 CASE STUDY"
                  : "MERIDIAN BANK / NOVEMBER 2026 CLOSE"}
              </div>
              <h1 id="workspace-title" tabIndex={-1}>
                {page}
              </h1>
              <p className="subtitle">{roleHelp[data.role]}</p>
            </div>
            <ChoiceSelect
              label="Experience mode"
              value={mode}
              hint="Choose how you want to explore. This changes guidance, not your scenario."
              options={[
                {
                  value: "Interactive simulation",
                  description:
                    "Recommended first visit. Run the close, investigate faults, make decisions, and approve a report.",
                },
                {
                  value: "Executive demo",
                  description:
                    "A five-stop presentation tour of the scenario, controls, business impact, and evidence.",
                },
                {
                  value: "Technical implementation",
                  description:
                    "Inspect the implemented architecture, financial definitions, and API details.",
                },
              ]}
              onChange={(value) => {
                setMode(value);
                setTour(value === "Executive demo" ? 1 : 0);
                setPage(
                  value === "Technical implementation"
                    ? "Technical blueprint"
                    : "Command center",
                );
              }}
            />
          </div>
          {error && (
            <div role="alert" className="notice error">
              {error}
            </div>
          )}
          {message && (
            <div role="status" className="notice success">
              {message}
            </div>
          )}
          {page !== "Run results" && page !== "IFRS 18 Transition Lab" && (
            <>
              <SimulationGuide
                state={state}
                role={data.role}
                page={page}
                busy={busy}
                onNavigate={setPage}
                onRun={() => act({ action: "run" })}
                onRole={role}
              />
              <DecisionHelp
                page={page}
                role={data.role}
                busy={busy}
                onNavigate={setPage}
                onRole={role}
              />
            </>
          )}
          {page === "IFRS 18 Transition Lab" && state.ifrs18 && (
            <Ifrs18Lab
              ifrs18={state.ifrs18}
              rules={data.ifrs18Rules}
              benchmark={data.ifrs18Benchmark}
              role={data.role}
              busy={busy}
              onAction={act}
              onRole={role}
            />
          )}
          {page === "Run results" && (
            <RunResults
              key={run?.id ?? "empty"}
              state={state}
              running={running}
              canRun={canRun && !busy}
              onRun={() => act({ action: "run" })}
              onNavigate={setPage}
            />
          )}
          {page === "Investigation" && (
            <Investigation
              state={state}
              role={data.role}
              busy={busy}
              onAction={act}
              onRole={role}
              onNavigate={setPage}
            />
          )}
          {tour > 0 && (
            <div className="tour">
              <BookOpen size={22} />
              <div>
                <strong>Executive walkthrough · {tour} / 5</strong>
                <p>
                  {
                    [
                      "",
                      "Execute the faulty close and inspect the new Run results screen.",
                      "Trace EUR 50 thousands through the transformation.",
                      "Compare which controls detect the errors.",
                      "Save corrective decisions in Investigation, rerun as Reporter, and submit for Controller approval.",
                      "Export the evidence and discuss unresolved production requirements.",
                    ][tour]
                  }
                </p>
              </div>
              <button
                onClick={() => {
                  const next = tour === 5 ? 0 : tour + 1;
                  setTour(next);
                  if (next)
                    setPage(
                      [
                        "",
                        "Command center",
                        "Transformation lab",
                        "Benchmark",
                        "Report & approval",
                        "Audit & evidence",
                      ][next],
                    );
                }}
              >
                {tour === 5 ? "Finish" : "Next"} <ArrowRight size={14} />
              </button>
            </div>
          )}
          {page === "Command center" && (
            <>
              <RoleWorkspacePanel
                role={data.role}
                state={state}
                busy={busy}
                onAction={act}
                onNavigate={setPage}
              />
              <AiPlacementStrip onNavigate={setPage} />
              <section className="hero">
                <div className="hero-content">
                  <span className="hero-label">
                    REFERENCE SCENARIO <span>01</span>
                  </span>
                  <h2>
                    The missing
                    <br />
                    <em>EUR 50,000.</em>
                  </h2>
                  <p>
                    One spreadsheet. One unit conversion.
                    <br />A material difference in the monthly close.
                  </p>
                  <div className="actions">
                    <button
                      className="primary"
                      disabled={busy || !canRun}
                      onClick={() => act({ action: "run" })}
                    >
                      <Play size={16} /> Run financial close
                    </button>
                    <button
                      className="hero-link"
                      onClick={() => setPage("Transformation lab")}
                    >
                      Explore the scenario <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
                <div className="hero-visual">
                  <div className="orbit o1" />
                  <div className="orbit o2" />
                  <div className="float-card source">
                    <Database size={22} />
                    <div>
                      General ledger<strong>EUR 1,250,000</strong>
                    </div>
                    <Check size={16} />
                  </div>
                  <div className="connector" />
                  <div className="float-card adjust">
                    <FileCheck2 size={22} />
                    <div>
                      Approved adjustment<strong>50 EUR thousands</strong>
                    </div>
                    <span className="warn">!</span>
                  </div>
                  <div className="result-card">
                    <span>EXPECTED INTEREST INCOME</span>
                    <strong>EUR 1,300,000</strong>
                    <small>Source-grounded. Reconciled. Governed.</small>
                  </div>
                </div>
              </section>
              <div className="metric-grid">
                <Metric
                  label="Actual interest income"
                  value={run ? money(run.actualCents) : "Awaiting run"}
                  detail={
                    run
                      ? `${run.status} · latest execution`
                      : "Execute the scenario to calculate"
                  }
                  icon={<Activity size={17} />}
                />
                <Metric
                  label="Budget variance"
                  value={run ? money(run.varianceCents) : "—"}
                  detail={
                    run
                      ? `${run.variancePct.toFixed(4)}% vs EUR 1.2m budget`
                      : "Derived from the financial engine"
                  }
                  icon={<BarChart3 size={17} />}
                />
                <Metric
                  label="Reconciliation difference"
                  value={run ? money(Math.abs(run.differenceCents)) : "—"}
                  detail={
                    run?.differenceCents
                      ? "Investigation required"
                      : "Expected actual: EUR 1,300,000"
                  }
                  alert={!!run?.differenceCents}
                  icon={<ShieldCheck size={17} />}
                />
                <Metric
                  label="Source records"
                  value={data.recordCount.toLocaleString()}
                  detail={`Reproducible dataset · seed ${state.seed}`}
                  icon={<Database size={17} />}
                />
              </div>
              <div className="two-col">
                <section className="panel">
                  <div className="panel-title">
                    <div>
                      <h3>Your financial close</h3>
                      <p>One connected workflow. Evidence at every step.</p>
                    </div>
                    <span className="badge">
                      {run ? run.status : "Not started"}
                    </span>
                  </div>
                  <div className="steps">
                    {[
                      "Collect sources",
                      "Transform & reconcile",
                      "Analyze & validate",
                      "Independent approval",
                    ].map((s, i) => (
                      <div className="step" key={s}>
                        <span
                          className={
                            run &&
                            (i === 0 ||
                              (i === 1 && !run.differenceCents) ||
                              (i === 2 && run.status !== "Blocked") ||
                              (i === 3 && run.status === "Approved"))
                              ? "done"
                              : ""
                          }
                        >
                          {i + 1}
                        </span>
                        <div>
                          <strong>{s}</strong>
                          <small>
                            {
                              [
                                "10,000 balanced entries + approved adjustment",
                                "Normalize units and verify source integrity",
                                "Offline commentary with evidence validation",
                                "Maker–checker enforced on the server",
                              ][i]
                            }
                          </small>
                        </div>
                        <ChevronRight size={16} />
                      </div>
                    ))}
                  </div>
                </section>
                <section className="panel context">
                  <span className="eyebrow">BANK PROFILE · FICTIONAL</span>
                  <h3>
                    A realistic environment.
                    <br />A controlled experiment.
                  </h3>
                  <div className="bank-stats">
                    <div>
                      <strong>€48bn</strong>
                      <small>Total assets · profile</small>
                    </div>
                    <div>
                      <strong>4,200</strong>
                      <small>Employees · profile</small>
                    </div>
                    <div>
                      <strong>120</strong>
                      <small>Finance professionals</small>
                    </div>
                  </div>
                  <p>
                    Explore how legacy reporting evolves into a governed
                    AI-assisted close. Every role works with the same scenario
                    and evidence.
                  </p>
                  <button
                    className="text-button"
                    onClick={() => {
                      setTour(1);
                      setMode("Executive demo");
                    }}
                  >
                    Start the guided walkthrough <ArrowRight size={16} />
                  </button>
                </section>
              </div>
              <section className="panel">
                <div className="panel-title">
                  <div>
                    <h3>Control execution</h3>
                    <p>Actual outcomes from the latest scenario run.</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setPage("Control studio")}
                  >
                    Open control studio <ArrowRight size={16} />
                  </button>
                </div>
                {outcomeTable}
              </section>
            </>
          )}
          {page === "Source explorer" && (
            <>
              <section className="panel">
                <div className="panel-title">
                  <div>
                    <h3>Simulated SAP-like general ledger</h3>
                    <p>
                      First 40 raw rows of {data.recordCount.toLocaleString()} ·
                      MER-NL · EUR · November 2026
                    </p>
                  </div>
                  <a className="button secondary" href="/api/export?format=csv">
                    Export all CSV
                  </a>
                </div>
                <p>
                  Revenue credits use negative ledger signs. Each baseline
                  journal balances to zero. The intentional duplicate is
                  retained in raw sources. Explicit quarantine decisions only
                  change the processed ledger; inspect Run results for that
                  snapshot.
                </p>
                <DataTable rows={data.rows} />
              </section>
              <section className="panel">
                <h3>Manual Excel adjustment · ADJ-001</h3>
                <p className="notice">
                  Known synthetic archive: the adjustment below is the original
                  approved record. Its link can be missing from an executed
                  report. Latest run attachment:{" "}
                  {run?.execution?.adjustment.sourceRef ??
                    "No attached evidence in a detailed run yet"}
                  .
                </p>
                <p>
                  50 EUR thousands · interest income · approved by
                  controller-source · {adjustment.source}
                </p>
                <p className="muted">
                  Synthetic source approval is separate from the final report
                  approval.
                </p>
                {exportLinks}
              </section>
            </>
          )}
          {page === "Transformation lab" && (
            <>
              <section className="panel">
                <span className="eyebrow">
                  SOURCE → NORMALIZATION → SEMANTIC METRIC
                </span>
                <h2>Small unit. Material impact.</h2>
                <p>
                  A spreadsheet stores 50 in thousands of euros. Treating it as
                  euros understates income by EUR 49,950.
                </p>
                <div className="flow">
                  <div>
                    <small>SOURCE ADJUSTMENT</small>
                    <strong>50</strong>
                    <span>EUR thousands</span>
                  </div>
                  <ArrowRight />
                  <div>
                    <small>NEXT RUN MULTIPLIER</small>
                    <strong>× {nextMultiplier.toLocaleString("en-IE")}</strong>
                    <span>
                      {nextMultiplier === 1
                        ? "Incorrect normalization selected"
                        : "Correct normalization selected"}
                    </span>
                  </div>
                  <ArrowRight />
                  <div>
                    <small>NORMALIZED ADJUSTMENT</small>
                    <strong>{money(50 * nextMultiplier * 100)}</strong>
                    <span>Expected EUR 50,000</span>
                  </div>
                </div>
                <pre>{`// Executed in src/domain/transformation.ts\nconst multiplier = repairs.unitMultiplier\n  ?? (state.faults.includes("unit") ? 1 : 1000);\nconst normalizedCents = adjustment.amount * multiplier * 100;`}</pre>
                <div className="actions">
                  <button onClick={() => setPage("Investigation")}>
                    Inspect evidence & choose a correction
                  </button>
                  <button
                    className="secondary"
                    disabled={busy || !canRun}
                    onClick={() => act({ action: "run" })}
                  >
                    Execute transformation
                  </button>
                </div>
                <p className="muted">
                  Changing the rule affects the next execution. Historical run
                  snapshots remain unchanged.
                </p>
              </section>
              <section className="panel">
                <h3>Governed financial definition</h3>
                <dl>
                  {Object.entries(data.definition).map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{Array.isArray(v) ? v.join(", ") : v}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </>
          )}
          {page === "Control studio" && (
            <>
              <div className="notice">
                Experimental sandbox configuration · only Technology & Data can
                edit. Mandatory evidence and approval controls remain enabled.
              </div>
              <section className="panel">
                <h3>Financial reporting control architecture</h3>
                <div className="pipeline">
                  {[
                    "Ingestion",
                    "Transformation",
                    "Reconciliation",
                    "AI analysis",
                    "Approval",
                  ].map((s) => (
                    <div key={s}>
                      <Workflow size={19} />
                      <strong>{s}</strong>
                      <small>
                        {
                          state.controls.filter(
                            (c) => c.stage === s && c.enabled,
                          ).length
                        }{" "}
                        active control
                      </small>
                    </div>
                  ))}
                </div>
              </section>
              <div className="control-grid">
                {state.controls.map((c) => (
                  <section className="panel control" key={c.id}>
                    <div className="panel-title">
                      <span className="badge">{c.stage}</span>
                      <label className="toggle">
                        <input
                          aria-label={`Enable ${c.name}`}
                          type="checkbox"
                          checked={c.enabled}
                          disabled={busy || !canConfigure || c.mandatory}
                          onChange={(e) =>
                            config(c, { enabled: e.target.checked })
                          }
                        />
                        {c.mandatory ? "Mandatory" : "Enabled"}
                      </label>
                    </div>
                    <h3>{c.name}</h3>
                    <p>
                      {c.mechanism} · version {c.version} · block on failure
                    </p>
                    <ChoiceSelect
                      label="Activation strategy"
                      value={c.strategy}
                      disabled={busy || !canConfigure || c.mandatory}
                      options={[
                        {
                          value: "Every run",
                          description:
                            "Run this check on every execution, regardless of the size of the financial difference.",
                        },
                        {
                          value: "Materiality",
                          description:
                            "Run only when the absolute reconciliation difference reaches the EUR threshold. Smaller errors may be missed.",
                        },
                      ].filter(
                        (option) =>
                          option.value !== "Materiality" ||
                          ["units", "duplicates"].includes(c.id),
                      )}
                      onChange={(value) =>
                        config(c, { strategy: value as Control["strategy"] })
                      }
                    />
                    <p className="strategy-explanation">
                      {c.mandatory
                        ? "Required by policy. This check always runs."
                        : !c.enabled
                          ? "This check is disabled and will be skipped."
                          : c.strategy === "Every run"
                            ? "This check runs whenever you execute the close."
                            : "A financial discrepancy below the threshold skips this financial check. Non-financial checks use every-run activation."}
                    </p>
                    {c.strategy === "Materiality" && (
                      <label>
                        Difference threshold (EUR)
                        <input
                          key={`${c.id}-${c.version}-${c.thresholdCents}`}
                          type="number"
                          min="0"
                          defaultValue={c.thresholdCents / 100}
                          disabled={busy || !canConfigure}
                          onBlur={(e) =>
                            config(c, {
                              thresholdCents: Math.round(
                                Number(e.target.value) * 100,
                              ),
                            })
                          }
                        />
                      </label>
                    )}
                    <small>
                      Owner: Finance Control · Reviewer: Financial Controller
                      <br />
                      Evidence: run snapshot and source references
                    </small>
                  </section>
                ))}
              </div>
            </>
          )}
          {page === "Fault injection" && (
            <>
              <section className="panel">
                <span className="eyebrow">ISOLATED SCENARIO · SEED 42</span>
                <h2>Choose the experiment conditions.</h2>
                <p>
                  These checkboxes inject source and producer failures. They do
                  not execute or repair the workflow. Execute the scenario to
                  open its results, then use Investigation to make corrective
                  decisions while preserving the original faults.
                </p>
                <div className="fault-list">
                  {(Object.keys(faultNames) as Fault[]).map((f) => (
                    <label key={f}>
                      <input
                        type="checkbox"
                        checked={state.faults.includes(f)}
                        disabled={busy || !canRun}
                        onChange={(e) =>
                          act({
                            action: "fault",
                            faults: e.target.checked
                              ? [...state.faults, f]
                              : state.faults.filter((x) => x !== f),
                          })
                        }
                      />
                      <div>
                        <strong>{faultNames[f]}</strong>
                        <small>
                          {
                            {
                              unit: "50 EUR thousands is incorrectly read as EUR 50.",
                              duplicate:
                                "A source revenue row is duplicated before aggregation.",
                              "missing-evidence":
                                "The approved adjustment loses its supporting source reference.",
                              "unsupported-claim":
                                "The offline producer invents a lending-growth explanation.",
                            }[f]
                          }
                        </small>
                      </div>
                      <span
                        className={`badge ${state.faults.includes(f) ? "amber" : ""}`}
                      >
                        {state.faults.includes(f)
                          ? "Active next run"
                          : "Off next run"}
                      </span>
                    </label>
                  ))}
                </div>
                <div className="actions">
                  <button
                    disabled={busy || !canRun}
                    onClick={() => act({ action: "run" })}
                  >
                    <Play size={16} /> Execute scenario
                  </button>
                  <button
                    className="secondary"
                    disabled={busy || !canRun}
                    onClick={() => act({ action: "fault", faults: [] })}
                  >
                    Use clean source conditions
                  </button>
                  <button
                    className="secondary"
                    disabled={busy || !canRun}
                    onClick={() => act({ action: "reset" })}
                  >
                    <RotateCcw size={15} /> Reset scenario
                  </button>
                </div>
                <p className="muted">
                  Reset clears runs, controls and corrective decisions. It
                  restores the initial injected faults and retains the audit
                  history.
                </p>
              </section>
              <section className="panel" id="fault-outcomes">
                <h3>Latest run: control evidence</h3>
                <p className="muted">
                  These results update when you execute the scenario.
                </p>
                {outcomeTable}
              </section>
            </>
          )}
          {page === "Report & approval" && (
            <>
              <section className="panel">
                <div className="panel-title">
                  <div>
                    <span className="eyebrow">
                      MANAGEMENT REPORT / NOVEMBER 2026
                    </span>
                    <h2>Interest income & variance</h2>
                  </div>
                  <span className="badge">{run?.status || "No report"}</span>
                </div>
                {run ? (
                  <>
                    <div className="metric-grid report-metrics">
                      <Metric
                        label="Actual"
                        value={money(run.actualCents)}
                        detail="GL + approved adjustment"
                      />
                      <Metric
                        label="Budget"
                        value={money(run.budgetCents)}
                        detail="BUDGET-001"
                      />
                      <Metric
                        label="Variance"
                        value={money(run.varianceCents)}
                        detail={`${run.variancePct.toFixed(4)}%`}
                      />
                    </div>
                    <h3>Validated commentary</h3>
                    <blockquote>{run.commentary}</blockquote>
                    <p className="muted">
                      Offline scripted AI simulation. A mandatory publication
                      guard removes unsupported causal claims. A blocked report
                      remains a draft.
                    </p>
                    <details>
                      <summary>
                        Inspect producer draft & execution trace
                      </summary>
                      <p>{run.draft}</p>
                      <pre>{JSON.stringify(run.trace, null, 2)}</pre>
                    </details>
                    <div className="approval" id="review-decision">
                      <h3>Independent review</h3>
                      <div className="review-instructions">
                        <strong>
                          {run.status === "Submitted"
                            ? "Controller decision: approve or request a correction."
                            : run.status === "Approved"
                              ? "The independent review is complete."
                              : "Reporter decision: is this report ready for review?"}
                        </strong>
                        <p>
                          {run.status === "Submitted"
                            ? "Check the actual and budget figures, read the commentary, and inspect the control evidence below. Record your assessment in the note. Approve only if you are satisfied, or explain what must be corrected."
                            : run.status === "Approved"
                              ? "The approval and review note are saved in Audit & evidence. Export the workbook or evidence package below."
                              : run.status === "Blocked"
                                ? "Resolve the failed controls and rerun before submitting. Use the simulation guide above to continue."
                                : "Check that the difference is zero and the commentary is supported. Add your note, then submit. Final approval belongs to a different role."}
                        </p>
                      </div>
                      <p>
                        Prepared by {run.maker}. Final approval requires zero
                        reconciliation difference and no failed controls.
                      </p>
                      <label>
                        Review / submission note
                        <textarea
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                        />
                      </label>
                      {data.role === "Financial Controller" &&
                        run.status === "Submitted" && (
                          <fieldset className="review-checklist">
                            <legend>Record the evidence you reviewed</legend>
                            {[
                              {
                                id: "reconciliation",
                                text: "I checked the actual income and zero reconciliation difference.",
                              },
                              {
                                id: "evidence",
                                text: "I checked the adjustment source and control outcomes.",
                              },
                              {
                                id: "commentary",
                                text: "I checked that the commentary has no unsupported causal claim.",
                              },
                            ].map((item) => (
                              <label key={item.id}>
                                <input
                                  type="checkbox"
                                  checked={reviewChecks.includes(item.id)}
                                  onChange={(e) =>
                                    setReviewChecks(
                                      e.target.checked
                                        ? [...reviewChecks, item.id]
                                        : reviewChecks.filter(
                                            (id) => id !== item.id,
                                          ),
                                    )
                                  }
                                />
                                {item.text}
                              </label>
                            ))}
                          </fieldset>
                        )}
                      <div className="actions">
                        <button
                          disabled={
                            busy ||
                            data.role !== "Financial Reporter" ||
                            run.status !== "Ready for review" ||
                            pendingChanges(state) ||
                            note.trim().length < 5
                          }
                          onClick={() => act({ action: "submit", note })}
                        >
                          Submit for approval
                        </button>
                        <button
                          disabled={
                            busy ||
                            reviewChecks.length !== 3 ||
                            data.role !== "Financial Controller" ||
                            run.status !== "Submitted" ||
                            pendingChanges(state) ||
                            note.trim().length < 5
                          }
                          onClick={() => act({ action: "approve", note })}
                        >
                          Approve report
                        </button>
                        <button
                          className="secondary"
                          disabled={
                            busy ||
                            data.role !== "Financial Controller" ||
                            run.status !== "Submitted" ||
                            pendingChanges(state) ||
                            note.trim().length < 5
                          }
                          onClick={() => act({ action: "reject", note })}
                        >
                          Request correction
                        </button>
                      </div>
                      {run.review && (
                        <p>
                          Decision by {run.review.actor}: {run.review.note}
                        </p>
                      )}
                    </div>
                    {exportLinks}
                  </>
                ) : (
                  <p>
                    Run a financial close as Financial Reporter to prepare a
                    report.
                  </p>
                )}
              </section>
              {outcomeTable}
            </>
          )}
          {page === "Benchmark" && (
            <>
              <section className="panel">
                <span className="eyebrow">
                  SAME DATASET · SAME FAULTS · DIFFERENT CONTROLS
                </span>
                <h2>Measure the trade-off.</h2>
                <p>
                  Each strategy executes the same current source conditions and
                  saved corrective decisions. “Your configuration” uses the
                  controls you selected; the other three are reference
                  configurations. Comparisons do not alter operational runs or
                  approvals. If all faults are repaired, remove a corrective
                  decision before testing detection limits.
                </p>
                <div className="comparison">
                  {data.comparison.map(({ name, run: r }) => (
                    <div key={name}>
                      <span className="badge">{name}</span>
                      <h3>
                        {r.benchmark.detected} / {remainingFaults(r).length}{" "}
                        unresolved faults detected
                      </h3>
                      <div className="bar">
                        <i
                          style={{
                            width: `${remainingFaults(r).length ? (r.benchmark.detected / remainingFaults(r).length) * 100 : 0}%`,
                          }}
                        />
                      </div>
                      <dl>
                        <div>
                          <dt>Missed faults</dt>
                          <dd>{r.benchmark.missed}</dd>
                        </div>
                        <div>
                          <dt>Modeled human effort</dt>
                          <dd>{r.benchmark.humanMinutes} min</dd>
                        </div>
                        <div>
                          <dt>Modeled human cost</dt>
                          <dd>€{r.benchmark.modeledCostEUR.toFixed(2)}</dd>
                        </div>
                        <div>
                          <dt>Measured engine time</dt>
                          <dd>{r.benchmark.elapsedMs.toFixed(2)} ms</dd>
                        </div>
                        <div>
                          <dt>Financial difference</dt>
                          <dd>{money(r.differenceCents)}</dd>
                        </div>
                      </dl>
                    </div>
                  ))}
                </div>
                <div className="notice">
                  Assumptions: 12 minutes for final review + 8 minutes per
                  failed control; EUR 85/hour. This is modeled workload, not
                  measured human performance. Detection is measured against the
                  injected fault labels. No model superiority or
                  production-readiness claim.
                </div>
              </section>
            </>
          )}
          {page === "Audit & evidence" && (
            <>
              <section className="panel">
                <div className="panel-title">
                  <div>
                    <h3>Evidence chain</h3>
                    <p>
                      Source → transformation → metric → AI trace → control
                      result → approval
                    </p>
                  </div>
                  <span className="badge green">
                    Hash chain {data.auditValid ? "verified" : "INVALID"}
                  </span>
                </div>
                {exportLinks}
                <p className="muted">
                  Application-level tamper evidence only. Local files are not
                  independently secured audit storage.
                </p>
                <input
                  aria-label="Search audit history"
                  placeholder="Search actor, action, or evidence…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <div className="timeline">
                  {state.events
                    .filter((e) =>
                      JSON.stringify(e)
                        .toLowerCase()
                        .includes(search.toLowerCase()),
                    )
                    .slice()
                    .reverse()
                    .map((e) => (
                      <article key={e.id}>
                        <span className="timeline-dot" />
                        <div>
                          <small>
                            {new Date(e.at).toLocaleString("en-GB")} · event{" "}
                            {e.id}
                          </small>
                          <h3>
                            {e.action} <span>by {e.actor}</span>
                          </h3>
                          <details>
                            <summary>Inspect recorded evidence</summary>
                            <pre>{e.detail}</pre>
                            <code>{e.hash}</code>
                          </details>
                        </div>
                      </article>
                    ))}
                  {!state.events.length && (
                    <p>
                      No events yet. Execute a scenario to begin the evidence
                      chain.
                    </p>
                  )}
                </div>
              </section>
              <section className="panel">
                <h3>Execution history</h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Execution</th>
                        <th>Actual</th>
                        <th>Status</th>
                        <th>Maker</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.runs
                        .slice()
                        .reverse()
                        .map((r) => (
                          <tr key={r.id}>
                            <td>{r.id.slice(0, 8)}</td>
                            <td>{money(r.actualCents)}</td>
                            <td>{r.status}</td>
                            <td>{r.maker}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
          {page === "Technical blueprint" && (
            <>
              <section className="panel">
                <span className="eyebrow">IMPLEMENTED ARCHITECTURE</span>
                <h2>Inspectable by design.</h2>
                <p>
                  Next.js + TypeScript modular monolith. Deterministic financial
                  calculations run on the server. Session-isolated local JSON
                  snapshots persist runs and audit events.
                </p>
                <div className="pipeline">
                  {[
                    "Synthetic sources",
                    "Transformation engine",
                    "Financial semantics",
                    "Control engine",
                    "Evidence & approval",
                  ].map((s) => (
                    <div key={s}>
                      <Database size={20} />
                      <strong>{s}</strong>
                    </div>
                  ))}
                </div>
                <h3>Financial metric API</h3>
                <pre>{`GET /api/metrics\nCookie: bankshift=<HttpOnly session cookie>\n\n// Returns actualEUR, budgetEUR, varianceEUR, variancePct,\n// definition, runId and approval status.\n\n// Power Query (authenticated local session required)\nJson.Document(Web.Contents("http://localhost:3000/api/metrics"))`}</pre>
                <p>
                  The endpoint requires the browser's session cookie. Desktop
                  Power Query does not automatically share it; use an
                  authenticated local proxy or import the static XLSX export.
                  Enterprise OAuth integration is planned.
                </p>
                <h3>Data grain and lineage</h3>
                <p>
                  One ledger row per journal account leg; unique source ID. One
                  adjustment per approved source item. Revenue is
                  credit-negative. The metric reverses the revenue sign and adds
                  the normalized approved adjustment.
                </p>
                <h3>Implementation boundaries</h3>
                <p>
                  This milestone supports one entity, one period, EUR, five
                  fixed control implementations, and four fault types. Live AI,
                  a graph editor, arbitrary SQL, enterprise identity, and
                  regulatory certification are not implemented.
                </p>
                <p>
                  The role selector demonstrates authorization policies; it is
                  not production authentication. All bank information is
                  fictional.
                </p>
                {exportLinks}
              </section>
            </>
          )}
          <footer>
            <span>
              <span className="dot" /> All data is fictional and synthetic.
            </span>
            <span>
              BankShift AI · European Banking Transformation & Governance Lab
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
function Metric({
  label,
  value,
  detail,
  icon,
  alert = false,
}: {
  label: string;
  value: string;
  detail: string;
  icon?: React.ReactNode;
  alert?: boolean;
}) {
  return (
    <div className={`metric ${alert ? "metric-alert" : ""}`}>
      <div>
        <span>{label}</span>
        {icon}
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}
function DataTable({ rows }: { rows: Entry[] }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {[
              "Source ID",
              "Journal",
              "Account",
              "Amount (EUR)",
              "Period",
              "Entity",
            ].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>
                <code>{r.id}</code>
              </td>
              <td>{r.journal}</td>
              <td>{r.account}</td>
              <td>
                {(r.amountCents / 100).toLocaleString("en-IE", {
                  minimumFractionDigits: 2,
                })}
              </td>
              <td>{r.period}</td>
              <td>{r.entity}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

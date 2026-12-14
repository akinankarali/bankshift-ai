"use client";

import { useState } from "react";
import {
  ArrowRight,
  Bot,
  Calculator,
  FileSpreadsheet,
  Scale,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import type { GovernanceNote, Role, State } from "@/domain/model";

type ActionFn = (body: {
  action: string;
  [key: string]: unknown;
}) => Promise<boolean>;

const stageMap = [
  {
    stage: "1. Source & Ledger Ingestion",
    owner: "Technology & Data",
    mechanism: "Deterministic Rule",
    placement: "No AI used",
    control: "Unique source ID check & completeness gate",
    why: "Duplicate rows or missing source links must be caught deterministically at ingestion before any aggregation.",
    icon: FileSpreadsheet,
  },
  {
    stage: "2. Financial Normalization & Mapping",
    owner: "Technology & Data / Reporter",
    mechanism: "Deterministic Arithmetic",
    placement: "No AI in math",
    control: "Unit conversion rule & IFRS 18 category mapping",
    why: "Integer cents (or EUR millions) and statutory subtotals never rely on probabilistic LLM guesses.",
    icon: Calculator,
  },
  {
    stage: "3. Commentary & Accounting Proposals",
    owner: "Financial Reporter",
    mechanism: "AI + Mandatory Guard",
    placement: "AI Assistive Layer",
    control: "AI Evidence Reviewer + Publication Guard",
    why: "AI accelerates variance commentary and IFRS 18 candidate flagging, but hallucinations/unsupported claims are blocked automatically.",
    icon: Bot,
  },
  {
    stage: "4. Independent Review & Sign-Off",
    owner: "Controller / CFO / Risk / Auditor",
    mechanism: "Human Accountability",
    placement: "Human-in-the-loop Gate",
    control: "Maker–Checker separation + 3-point checklist + Audit hash chain",
    why: "Accountability for materiality, accounting judgements, and external reporting cannot be delegated to an AI model.",
    icon: UserCheck,
  },
];

export function AiPlacementStrip({
  onNavigate,
}: {
  onNavigate: (page: string) => void;
}) {
  return (
    <section className="panel" aria-label="Where AI and controls sit">
      <div className="panel-title">
        <div>
          <span className="eyebrow">
            BANKING TRANSFORMATION ARCHITECTURE · WHERE AI BELONGS
          </span>
          <h3>Where AI is integrated, where controls sit, and how value is proven</h3>
        </div>
        <button
          type="button"
          className="text-button"
          onClick={() => onNavigate("Benchmark")}
        >
          Measure AI efficiency <ArrowRight size={15} />
        </button>
      </div>
      <div className="placement-grid">
        {stageMap.map((item) => (
          <article key={item.stage} className="placement-card">
            <div className="placement-head">
              <item.icon size={18} />
              <span className="badge">{item.placement}</span>
            </div>
            <strong>{item.stage}</strong>
            <small className="placement-owner">
              {item.mechanism} · {item.owner}
            </small>
            <p>{item.why}</p>
            <div className="placement-control">
              <ShieldCheck size={14} />
              <span>{item.control}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function RoleWorkspacePanel({
  role,
  state,
  busy,
  onAction,
  onNavigate,
}: {
  role: Role;
  state: State;
  busy: boolean;
  onAction: ActionFn;
  onNavigate: (page: string) => void;
}) {
  const [scope, setScope] = useState<GovernanceNote["scope"]>(
    "AI & Control Governance",
  );
  const [summary, setSummary] = useState("");
  const [recommendation, setRecommendation] = useState("");

  const latestRun = state.runs.at(-1);
  const ifrs18Run = state.ifrs18?.latestRun;
  const notes = state.governanceNotes ?? [];
  const isGovernanceRole = [
    "Chief Financial Officer",
    "Risk & Compliance",
    "Auditor",
  ].includes(role);

  const roleCards: Record<
    Role,
    {
      badge: string;
      title: string;
      monthlyTask: string;
      annualTask: string;
      primaryTarget: string;
      primaryCta: string;
      secondaryTarget: string;
      secondaryCta: string;
    }
  > = {
    "Financial Reporter": {
      badge: "OPERATIONAL PREPARER",
      title: "Prepare reconciled monthly close & IFRS 18 disclosures",
      monthlyTask: latestRun
        ? `Latest close run is ${latestRun.status} (diff EUR ${(latestRun.differenceCents / 100).toLocaleString("en-IE")}).`
        : "Execute the November 2026 close to capture a baseline.",
      annualTask: ifrs18Run
        ? `ING 2025 IFRS 18 baseline: ${ifrs18Run.unresolvedItems.length} unresolved disclosure/judgement gaps.`
        : "Open IFRS 18 Transition Lab to review ING Bank N.V. 2025.",
      primaryTarget: latestRun?.status === "Ready for review" ? "Report & approval" : "Investigation",
      primaryCta:
        latestRun?.status === "Ready for review"
          ? "Open Report & approval"
          : "Open Investigation",
      secondaryTarget: "IFRS 18 Transition Lab",
      secondaryCta: "Open IFRS 18 Lab",
    },
    "Financial Controller": {
      badge: "INDEPENDENT CHECKER",
      title: "Challenge evidence, judgements, and approve or reject",
      monthlyTask:
        latestRun?.status === "Submitted"
          ? "A monthly close report is waiting for your independent 3-point review."
          : `Current monthly run status: ${latestRun?.status ?? "Not yet run"}.`,
      annualTask:
        ifrs18Run?.approvalStatus === "Submitted for Controller review"
          ? "An illustrative IFRS 18 restatement is waiting for Controller sign-off."
          : `IFRS 18 status: ${ifrs18Run?.approvalStatus ?? "Draft"}.`,
      primaryTarget: "Report & approval",
      primaryCta: "Review Monthly Report",
      secondaryTarget: "IFRS 18 Transition Lab",
      secondaryCta: "Review IFRS 18 Judgements",
    },
    "Chief Financial Officer": {
      badge: "EXECUTIVE SPONSOR",
      title: "Evaluate AI ROI, review workload, and IFRS 18 Operating Profit impact",
      monthlyTask: latestRun
        ? `Modeled close review effort: ${latestRun.benchmark.humanMinutes} min (EUR ${latestRun.benchmark.modeledCostEUR.toFixed(2)}).`
        : "Run or benchmark the monthly close to compare Rule-based vs AI-heavy vs Hybrid oversight.",
      annualTask: ifrs18Run
        ? `Illustrative ING 2025 Operating profit: EUR ${ifrs18Run.operatingProfit2025?.toLocaleString("en-IE")}m (Net result preserved at EUR 6,501m).`
        : "Inspect IFRS 18 Operating profit & MPM impacts.",
      primaryTarget: "Benchmark",
      primaryCta: "Compare AI Efficiency",
      secondaryTarget: "IFRS 18 Transition Lab",
      secondaryCta: "Inspect IFRS 18 Impact",
    },
    Auditor: {
      badge: "THIRD LINE · READ-ONLY ON OPERATIONS",
      title: "Independently verify lineage, hash chain, and accounting judgements",
      monthlyTask: `${state.events.length} hash-chained audit events recorded; ${state.runs.length} execution snapshot(s) preserved.`,
      annualTask: ifrs18Run
        ? `IFRS 18 reconciliation: ${ifrs18Run.reconciliation.passed ? "Passed" : "Exceptions present"} (unexplained diff EUR ${ifrs18Run.reconciliation.unexplainedDifference}m).`
        : "Inspect ING Bank N.V. 2025 source-to-target lineage.",
      primaryTarget: "Audit & evidence",
      primaryCta: "Inspect Audit Chain",
      secondaryTarget: "IFRS 18 Transition Lab",
      secondaryCta: "Audit IFRS 18 Lineage",
    },
    "Risk & Compliance": {
      badge: "SECOND LINE · CONTROL OVERSIGHT",
      title: "Challenge missed faults, materiality thresholds, and AI governance",
      monthlyTask: latestRun
        ? `Latest close missed ${latestRun.benchmark.missed} fault(s); ${state.controls.filter((c) => !c.enabled).length} optional control(s) disabled.`
        : "Check whether Materiality or disabled controls expose the close to undetected errors.",
      annualTask: ifrs18Run
        ? `${ifrs18Run.controlOutcomes.filter((c) => c.status === "Failed").length} failed IFRS 18 check(s); ${ifrs18Run.unresolvedItems.length} missing-evidence item(s).`
        : "Review IFRS 18 control gates and EU AI / BCBS 239 alignment.",
      primaryTarget: "Control studio",
      primaryCta: "Inspect Control Coverage",
      secondaryTarget: "Benchmark",
      secondaryCta: "Compare Residual Risk",
    },
    "Technology & Data": {
      badge: "DATA & CONTROL ENGINEERING",
      title: "Configure controls, fix pipeline rules, and inspect schemas",
      monthlyTask:
        "Manage unit normalization, duplicate quarantine, and control activation strategies.",
      annualTask:
        "Inspect source-to-target SQL rules, IFRS 18 schema extensions, and workbook exports.",
      primaryTarget: "Control studio",
      primaryCta: "Configure Controls",
      secondaryTarget: "Technical blueprint",
      secondaryCta: "Inspect Data & APIs",
    },
  };

  const card = roleCards[role];

  return (
    <section className="panel role-workspace" aria-label="Role mission and governance">
      <div className="panel-title">
        <div>
          <span className="eyebrow">{card.badge} · {role.toUpperCase()}</span>
          <h3>{card.title}</h3>
        </div>
        <div className="actions">
          <button type="button" onClick={() => onNavigate(card.primaryTarget)}>
            {card.primaryCta} <ArrowRight size={15} />
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => onNavigate(card.secondaryTarget)}
          >
            {card.secondaryCta}
          </button>
        </div>
      </div>

      <div className="two-col">
        <div className="role-brief-box">
          <strong>Monthly Close Task (Meridian Bank)</strong>
          <p>{card.monthlyTask}</p>
        </div>
        <div className="role-brief-box">
          <strong>Annual Transition Task (ING Bank N.V. · IFRS 18)</strong>
          <p>{card.annualTask}</p>
        </div>
      </div>

      {isGovernanceRole && (
        <form
          className="governance-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await onAction({
              action: "governance-note",
              scope,
              summary,
              recommendation,
            });
            if (ok) {
              setSummary("");
              setRecommendation("");
            }
          }}
        >
          <div className="governance-head">
            {role === "Risk & Compliance" ? (
              <ShieldAlert size={17} />
            ) : (
              <Scale size={17} />
            )}
            <strong>
              {role === "Chief Financial Officer"
                ? "Record an Executive Directive (persisted to audit trail)"
                : role === "Risk & Compliance"
                  ? "Log a Risk & Control Challenge (without modifying accounting data)"
                  : "Record an Independent Audit Observation (read-only on financials)"}
            </strong>
          </div>
          <div className="governance-fields">
            <label>
              Scope
              <select
                value={scope}
                disabled={busy}
                onChange={(e) =>
                  setScope(e.target.value as GovernanceNote["scope"])
                }
              >
                <option value="AI & Control Governance">
                  AI & Control Governance
                </option>
                <option value="Monthly Close">Monthly Close</option>
                <option value="IFRS 18 Transition">IFRS 18 Transition</option>
              </select>
            </label>
            <label>
              Summary / Finding title
              <input
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="e.g. Require Every-run AI commentary check or resolve Note 24 SMBA"
                minLength={8}
                maxLength={500}
                disabled={busy}
              />
            </label>
          </div>
          <label>
            Challenge, directive, or evidence observation
            <textarea
              value={recommendation}
              onChange={(e) => setRecommendation(e.target.value)}
              placeholder="Document what the bank must change, verify, or escalate (at least 8 characters)"
              minLength={8}
              maxLength={1500}
              disabled={busy}
            />
          </label>
          <button
            type="submit"
            disabled={
              busy ||
              summary.trim().length < 8 ||
              recommendation.trim().length < 8
            }
          >
            Record {role} note
          </button>
        </form>
      )}

      {notes.length > 0 && (
        <div className="governance-log">
          <h4>Recorded Executive, Risk & Audit Notes ({notes.length})</h4>
          <div className="governance-items">
            {notes
              .slice()
              .reverse()
              .map((n) => (
                <article key={n.id} className="governance-item">
                  <div className="panel-title">
                    <span className="badge">{n.category}</span>
                    <small>
                      {n.actor} · {n.scope} ·{" "}
                      {new Date(n.at).toLocaleString("en-GB")}
                    </small>
                  </div>
                  <strong>{n.summary}</strong>
                  <p>{n.recommendation}</p>
                </article>
              ))}
          </div>
        </div>
      )}
    </section>
  );
}

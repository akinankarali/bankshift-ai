"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  HelpCircle,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { Role } from "@/domain/model";
import type {
  Ifrs18Assumptions,
  Ifrs18Fault,
  Ifrs18LineExplanation,
  Ifrs18Snapshot,
  Ifrs18State,
  IfrsRule,
  SourceLineItem,
} from "@/domain/ifrs18/types";
import type { Ifrs18BenchmarkRow } from "@/domain/ifrs18/engine";
import {
  ING_2025_OTHER_STATEMENTS,
  ING_2025_PL_LINES,
  ING_BANK_2025_META,
  MANDATORY_DISCLOSURES,
} from "@/domain/ifrs18/data";

type ActionFn = (body: {
  action: string;
  [key: string]: unknown;
}) => Promise<boolean>;

const eurM = (m: number) =>
  `${m < 0 ? "-" : ""}EUR ${Math.abs(m).toLocaleString("en-IE")}m`;

const faultMeta: Record<
  Ifrs18Fault,
  { label: string; detail: string; rule: string }
> = {
  "generic-corporate-template": {
    label: "Generic corporate template (lending interest moved to Investing)",
    detail:
      "Moves EUR 30,683m of customer loan interest into Investing, violating IFRS 18.49 bank main-business rules.",
    rule: "IFRS 18.49, 18.53–56",
  },
  "inapplicable-subtotal": {
    label: "Present prohibited 'Profit before financing and tax' subtotal",
    detail:
      "Displays the subtotal even when all Type 1 funding expenses sit in Operating (violates IFRS 18.73–74).",
    rule: "IFRS 18.73–74",
  },
  "equity-method-in-operating": {
    label: "Leave equity-accounted associates & JVs in Operating",
    detail:
      "Fails to reclassify Share of result (EUR 209m) and impairment (EUR -9m) into Investing.",
    rule: "IFRS 18.53(a)",
  },
  "unverified-ai-mpm": {
    label: "AI classifies Cost/Income ratio (54.9%) as an MPM",
    detail:
      "Tests whether AI governance catches a ratio mislabeled as an income/expense subtotal without tax/NCI disclosures.",
    rule: "IFRS 18.117–125",
  },
};

export function Ifrs18Lab({
  ifrs18,
  rules,
  benchmark,
  role,
  busy,
  onAction,
  onRole,
}: {
  ifrs18: Ifrs18State;
  rules: IfrsRule[];
  benchmark: Ifrs18BenchmarkRow[];
  role: Role;
  busy: boolean;
  onAction: ActionFn;
  onRole: (r: Role) => void;
}) {
  const [tab, setTab] = useState<
    "overview" | "compare" | "judgements" | "controls"
  >("compare");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<
    "all" | "changes" | "mandatory" | "policy" | "judgement" | "insufficient"
  >("all");
  const [selectedLineId, setSelectedLineId] = useState("ing-associates-share");
  const [detailTab, setDetailTab] = useState<
    "rationale" | "alternatives" | "impact" | "technical"
  >("rationale");
  const [question, setQuestion] = useState(
    "Why are equity-method associates moved to Investing while customer loan interest stays in Operating?",
  );
  const [aiReply, setAiReply] = useState<{
    answer: string;
    references: string[];
    limitations: string[];
    mode: string;
  } | null>(null);
  const [askingAi, setAskingAi] = useState(false);
  const [reviewNote, setReviewNote] = useState("");
  const [reviewChecks, setReviewChecks] = useState<string[]>([]);

  const snap: Ifrs18Snapshot = ifrs18.latestRun!;
  const a: Ifrs18Assumptions = ifrs18.assumptions;
  const canEdit = ["Financial Reporter", "Technology & Data"].includes(role);

  const filteredLines = useMemo(() => {
    return snap.transformedLines.filter((line) => {
      if (filter === "changes") return line.changeType !== "Unchanged";
      if (filter === "mandatory")
        return line.decisionStatus === "Mandatory requirement";
      if (filter === "policy")
        return line.decisionStatus === "Permitted accounting policy choice";
      if (filter === "judgement")
        return (
          line.decisionStatus === "Professional judgement required" ||
          line.decisionStatus === "Fact-dependent classification" ||
          line.decisionStatus === "Illustrative assumption"
        );
      if (filter === "insufficient")
        return line.decisionStatus === "Insufficient evidence";
      return true;
    });
  }, [snap.transformedLines, filter]);

  const activeLine: Ifrs18LineExplanation =
    snap.transformedLines.find((l) => l.lineId === selectedLineId) ??
    snap.transformedLines[0];

  const filteredSourceLines = useMemo(() => {
    const q = search.trim().toLowerCase();
    const all: SourceLineItem[] = [
      ...ING_2025_PL_LINES,
      ...ING_2025_OTHER_STATEMENTS,
    ];
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.noteRef.toLowerCase().includes(q) ||
        item.disclosures.toLowerCase().includes(q),
    );
  }, [search]);

  async function askAssistant(promptText: string) {
    setAskingAi(true);
    try {
      const res = await fetch("/api/ifrs18/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: promptText }),
      });
      if (res.ok) setAiReply(await res.json());
    } finally {
      setAskingAi(false);
    }
  }

  return (
    <div className="ifrs18-lab">
      {/* Persistent Disclaimer & Entity Verification Banner */}
      <section
        className="panel ifrs18-disclaimer"
        aria-label="IFRS 18 Mandatory Disclosure"
      >
        <div className="panel-title">
          <div>
            <span className="eyebrow">
              {MANDATORY_DISCLOSURES.persistentLabel.toUpperCase()}
            </span>
            <h2>
              From IAS 1 to IFRS 18: ING Bank N.V. Annual Report 2025 Case Study
            </h2>
          </div>
          <span
            className={`badge ${snap.approvalStatus === "Illustrative Treatment Approved" ? "green" : snap.reconciliation.passed ? "" : "amber"}`}
          >
            {snap.approvalStatus}
          </span>
        </div>
        <p>{MANDATORY_DISCLOSURES.banner}</p>
        <p className="muted">
          <strong>Not an official ING or IFRS compliance determination:</strong>{" "}
          {MANDATORY_DISCLOSURES.notOfficial}{" "}
          {MANDATORY_DISCLOSURES.independenceNotice}
        </p>
        <div className="ifrs18-kpis">
          <div>
            <span>Original Result Before Tax</span>
            <strong>{eurM(9012)}</strong>
            <small>ING Bank N.V. p. 109 (preserved)</small>
          </div>
          <div>
            <span>Illustrative Operating Profit</span>
            <strong>
              {snap.operatingProfit2025 !== null
                ? eurM(snap.operatingProfit2025)
                : "N/A"}
            </strong>
            <small>New IFRS 18.69 subtotal</small>
          </div>
          <div>
            <span>Investing / Financing</span>
            <strong>
              {eurM(snap.investingResult2025)} /{" "}
              {eurM(snap.financingResult2025)}
            </strong>
            <small>
              {snap.presentsProfitBeforeFinancingAndTax
                ? `PBT before fin & tax: ${eurM(snap.profitBeforeFinancingAndTax2025 ?? 0)}`
                : "PBT before fin & tax omitted (IFRS 18.73–74)"}
            </small>
          </div>
          <div>
            <span>Net Result (Preserved)</span>
            <strong>{eurM(snap.netResult2025)}</strong>
            <small>
              {snap.unresolvedItems.length} evidence/judgement gap(s) open
            </small>
          </div>
        </div>

        {/* Sub-navigation inside IFRS 18 Transition Lab */}
        <div
          className="ifrs18-tabs"
          role="tablist"
          aria-label="IFRS 18 sections"
        >
          {[
            {
              id: "overview" as const,
              label: "1. Annual Report & Rules Explorer",
              icon: BookOpen,
            },
            {
              id: "compare" as const,
              label: "2. Before & After + Explanations",
              icon: Scale,
            },
            {
              id: "judgements" as const,
              label: "3. Judgements, MPMs & AI Assistant",
              icon: Bot,
            },
            {
              id: "controls" as const,
              label: "4. Controls, Reconciliation & Export",
              icon: ShieldCheck,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={tab === t.id ? "tab-btn active" : "tab-btn"}
              onClick={() => setTab(t.id)}
            >
              <t.icon size={15} />
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* TAB 1: OVERVIEW & ANNUAL REPORT EXPLORER */}
      {tab === "overview" && (
        <>
          <div className="two-col">
            <section className="panel">
              <span className="eyebrow">VERIFIED SOURCE ENTITY</span>
              <h3>{ING_BANK_2025_META.entity}</h3>
              <dl className="compact-dl">
                <div>
                  <dt>Scope</dt>
                  <dd>{ING_BANK_2025_META.parentNote}</dd>
                </div>
                <div>
                  <dt>Registration</dt>
                  <dd>{ING_BANK_2025_META.registration}</dd>
                </div>
                <div>
                  <dt>Period & Units</dt>
                  <dd>
                    {ING_BANK_2025_META.reportingPeriod} ·{" "}
                    {ING_BANK_2025_META.unit}
                  </dd>
                </div>
                <div>
                  <dt>Publication</dt>
                  <dd>
                    Authorised {ING_BANK_2025_META.authorisedDate}; published{" "}
                    {ING_BANK_2025_META.publishedDate}
                  </dd>
                </div>
                <div>
                  <dt>Note 1.2 Rounding</dt>
                  <dd>{ING_BANK_2025_META.roundingNote}</dd>
                </div>
              </dl>
              <a
                className="text-button"
                href={ING_BANK_2025_META.sourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                Official ING 2025 Annual Reports <ArrowRight size={14} />
              </a>
            </section>

            <section className="panel">
              <span className="eyebrow">
                TRANSITION TIMELINE & ING NOTE 1.3.2 (P. 118)
              </span>
              <h3>From 2025 baseline to 2027 mandatory adoption</h3>
              <div className="timeline-cards">
                {ING_BANK_2025_META.transitionTimeline.map((step) => (
                  <div key={step.period} className="timeline-chip">
                    <strong>
                      {step.period} · {step.role}
                    </strong>
                    <p>{step.detail}</p>
                  </div>
                ))}
              </div>
              <h4>ING Bank N.V.’s own disclosed assessment (p. 118)</h4>
              <ul className="clean-list">
                {ING_BANK_2025_META.ingDisclosedAssessment.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </section>
          </div>

          <section className="panel">
            <div className="panel-title">
              <div>
                <h3>Annual Report Explorer — Extracted Line Items</h3>
                <p>
                  Actual reported amounts from Consolidated financial statements
                  (pages 108–116 & Notes 21–28). Strictly separate from Meridian
                  Bank synthetic data.
                </p>
              </div>
              <div className="search-box">
                <Search size={15} />
                <input
                  aria-label="Search ING 2025 line items"
                  placeholder="Search line item, note, or disclosure…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Statement</th>
                    <th>Line Item</th>
                    <th>2025 (EURm)</th>
                    <th>2024 (EURm)</th>
                    <th>Source Page & Note</th>
                    <th>Disclosures & Verification</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSourceLines.map((item) => (
                    <tr key={item.id}>
                      <td>{item.statement}</td>
                      <td>
                        <strong>{item.label}</strong>
                      </td>
                      <td>{item.amount2025.toLocaleString("en-IE")}</td>
                      <td>{item.amount2024.toLocaleString("en-IE")}</td>
                      <td>
                        p. {item.page} · {item.noteRef}
                      </td>
                      <td>
                        <div>{item.disclosures}</div>
                        <small className="muted">{item.extractionStatus}</small>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <h3>Verified IFRS 18 & EU Endorsement Requirements Registry</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Rule ID</th>
                    <th>Standard & Paragraph</th>
                    <th>Kind</th>
                    <th>Summary & Conditions</th>
                    <th>Status / Version</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((r) => (
                    <tr key={r.ruleId}>
                      <td>
                        <code>{r.ruleId}</code>
                      </td>
                      <td>
                        <strong>{r.standard}</strong>
                        <br />
                        <small>{r.paragraph}</small>
                      </td>
                      <td>
                        <span className="badge">{r.kind}</span>
                      </td>
                      <td>
                        <div>{r.summary}</div>
                        <small className="muted">
                          Conditions: {r.conditions} Exceptions: {r.exceptions}
                        </small>
                      </td>
                      <td>
                        {r.verificationStatus} · v{r.version}
                        <br />
                        <a
                          href={r.officialUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Official source
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* TAB 2: BEFORE AND AFTER COMPARISON + A-I EXPLANATION PANEL */}
      {tab === "compare" && (
        <>
          <section className="panel">
            <div className="panel-title">
              <div>
                <h3>Before & After Statement of Profit or Loss (2025)</h3>
                <p>
                  Click any line item to inspect what changed, why, verified
                  IFRS 18 paragraphs, alternatives considered, and technical
                  mapping SQL.
                </p>
              </div>
              <div
                className="filter-pills"
                role="group"
                aria-label="Filter lines"
              >
                {[
                  ["all", "Show all"],
                  ["changes", "Changes only"],
                  ["mandatory", "Mandatory"],
                  ["policy", "Policy choice"],
                  ["judgement", "Judgement-dependent"],
                  ["insufficient", "Missing evidence"],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={filter === key ? "pill active" : "pill"}
                    onClick={() => setFilter(key as typeof filter)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="ifrs18-three-panel">
              {/* Left: Original IAS 1 */}
              <div className="statement-col">
                <span className="eyebrow">
                  ORIGINAL PRESENTATION · ING BANK N.V. 2025 (IAS 1, P. 109)
                </span>
                <div className="statement-list">
                  {ING_2025_PL_LINES.map((orig) => (
                    <div
                      key={orig.id}
                      className={`statement-row ${orig.isSubtotal ? "is-subtotal" : ""}`}
                    >
                      <div>
                        <strong>{orig.label}</strong>
                        <small>
                          p. {orig.page} · {orig.noteRef}
                        </small>
                      </div>
                      <span>{orig.amount2025.toLocaleString("en-IE")}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Center: Illustrative IFRS 18 */}
              <div className="statement-col">
                <span className="eyebrow">
                  {MANDATORY_DISCLOSURES.persistentLabel.toUpperCase()}
                </span>
                <div className="statement-list">
                  {filteredLines.map((line) => (
                    <button
                      key={line.lineId}
                      type="button"
                      className={`statement-row interactive ${selectedLineId === line.lineId ? "selected" : ""}`}
                      onClick={() => setSelectedLineId(line.lineId)}
                    >
                      <div>
                        <div className="row-badges">
                          <span
                            className={`badge ${line.proposedCategory === "Investing" ? "amber" : line.proposedCategory === "Financing" ? "dark-pill" : ""}`}
                          >
                            {line.proposedCategory}
                          </span>
                          <span className="badge">{line.changeType}</span>
                          {line.warnings.some(
                            (w) =>
                              w.code === "Insufficient Source Data" ||
                              w.code === "Accounting Judgement Required",
                          ) && (
                            <span className="badge amber">
                              Review / Evidence
                            </span>
                          )}
                        </div>
                        <strong>{line.proposedLabel}</strong>
                        <small>{line.decisionStatus}</small>
                      </div>
                      <span>
                        {line.proposedAmount2025.toLocaleString("en-IE")}
                      </span>
                    </button>
                  ))}

                  {/* Subtotals */}
                  <div className="statement-row is-subtotal">
                    <div>
                      <strong>
                        Operating profit (IFRS 18.69, incl. -1m Note 1.2
                        rounding)
                      </strong>
                      <small>New mandatory IFRS 18 subtotal</small>
                    </div>
                    <span>
                      {snap.operatingProfit2025?.toLocaleString("en-IE")}
                    </span>
                  </div>
                  <div className="statement-row is-subtotal">
                    <div>
                      <strong>Investing category total</strong>
                      <small>
                        Associates/JVs (mandatory) + Investment judgement
                      </small>
                    </div>
                    <span>
                      {snap.investingResult2025.toLocaleString("en-IE")}
                    </span>
                  </div>
                  <div className="statement-row is-subtotal">
                    <div>
                      <strong>
                        Profit or loss before financing and income taxes (IFRS
                        18.73–74)
                      </strong>
                      <small>
                        {snap.presentsProfitBeforeFinancingAndTax
                          ? "Applicable because Financing contains policy/Type-2 items"
                          : "Omitted under bank exception (all Type 1 debt in Operating)"}
                      </small>
                    </div>
                    <span>
                      {snap.presentsProfitBeforeFinancingAndTax
                        ? snap.profitBeforeFinancingAndTax2025?.toLocaleString(
                            "en-IE",
                          )
                        : "Omitted"}
                    </span>
                  </div>
                  <div className="statement-row is-subtotal">
                    <div>
                      <strong>Financing category total</strong>
                      <small>
                        Subordinated debt policy choice + Lease interest
                      </small>
                    </div>
                    <span>
                      {snap.financingResult2025.toLocaleString("en-IE")}
                    </span>
                  </div>
                  <div className="statement-row is-subtotal">
                    <div>
                      <strong>Result before tax (preserved)</strong>
                      <small>
                        Reconciles to ING Bank N.V. p. 109 (EUR 9,012m)
                      </small>
                    </div>
                    <span>
                      {snap.resultBeforeTax2025.toLocaleString("en-IE")}
                    </span>
                  </div>
                  <div className="statement-row is-subtotal">
                    <div>
                      <strong>Net result (preserved)</strong>
                      <small>
                        Reconciles to ING Bank N.V. p. 109 (EUR 6,501m)
                      </small>
                    </div>
                    <span>{snap.netResult2025.toLocaleString("en-IE")}</span>
                  </div>
                </div>
              </div>

              {/* Right: Detailed A-I Explanation Panel */}
              <div
                className="explanation-col"
                aria-label="Line explanation panel"
              >
                <span className="eyebrow">
                  EXPLANATION PANEL · {activeLine.lineId}
                </span>
                <h3>{activeLine.proposedLabel}</h3>
                <div className="exp-meta">
                  <span className="badge">{activeLine.proposedCategory}</span>
                  <span className="badge">{activeLine.decisionStatus}</span>
                </div>

                {activeLine.warnings.map((w, idx) => (
                  <div key={idx} className="notice amber-box">
                    <strong>{w.code}:</strong> {w.detail}
                  </div>
                ))}

                <div className="mini-tabs">
                  {[
                    ["rationale", "What & Why"],
                    [
                      "alternatives",
                      `Alternatives (${activeLine.alternatives.length})`,
                    ],
                    ["impact", "Financial Impact"],
                    ["technical", "SQL & Mapping"],
                  ].map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      className={detailTab === k ? "pill active" : "pill"}
                      onClick={() => setDetailTab(k as typeof detailTab)}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                {detailTab === "rationale" && (
                  <div className="exp-body">
                    <p>
                      <strong>A. Original presentation:</strong>{" "}
                      {activeLine.originalLabel} (
                      {eurM(activeLine.originalAmount2025)}, p.{" "}
                      {activeLine.sourcePage}, {activeLine.sourceNote}).
                    </p>
                    <p>
                      <strong>B. Proposed IFRS 18:</strong>{" "}
                      {activeLine.proposedCategory} →{" "}
                      {activeLine.subtotalBucket} (
                      {eurM(activeLine.proposedAmount2025)}).
                    </p>
                    <p>
                      <strong>C. What changed?</strong> {activeLine.whatChanged}
                    </p>
                    <p>
                      <strong>D. Why did it change?</strong>{" "}
                      {activeLine.whyChanged}
                    </p>
                    <p>
                      <strong>E. Accounting references:</strong>{" "}
                      {activeLine.ruleIds
                        .map((id) => {
                          const r = rules.find((x) => x.ruleId === id);
                          return r ? `${r.standard} ${r.paragraph}` : id;
                        })
                        .join(" · ")}
                    </p>
                  </div>
                )}

                {detailTab === "alternatives" && (
                  <div className="exp-body">
                    {activeLine.alternatives.length === 0 ? (
                      <p className="muted">
                        No permitted alternative treatment applies to this line
                        item under IFRS 18.
                      </p>
                    ) : (
                      activeLine.alternatives.map((alt) => (
                        <article key={alt.title} className="alt-card">
                          <strong>{alt.title}</strong>
                          <span className="badge">{alt.kind}</span>
                          <p>
                            <em>Target:</em> {alt.targetCategory} ·{" "}
                            <em>Conditions:</em> {alt.eligibilityConditions}
                          </p>
                          <p>
                            <em>Why not selected:</em> {alt.whyNotSelected}
                          </p>
                          <p>
                            <em>Evidence required:</em> {alt.evidenceRequired}
                          </p>
                          <p>
                            <em>Financial effect:</em> {alt.financialEffect}
                          </p>
                        </article>
                      ))
                    )}
                  </div>
                )}

                {detailTab === "impact" && (
                  <dl className="compact-dl">
                    <div>
                      <dt>Operating profit</dt>
                      <dd>{activeLine.financialImpact.operatingProfit}</dd>
                    </div>
                    <div>
                      <dt>Other subtotals</dt>
                      <dd>{activeLine.financialImpact.otherSubtotals}</dd>
                    </div>
                    <div>
                      <dt>Result before tax</dt>
                      <dd>{activeLine.financialImpact.resultBeforeTax}</dd>
                    </div>
                    <div>
                      <dt>Net result</dt>
                      <dd>{activeLine.financialImpact.netResult}</dd>
                    </div>
                    <div>
                      <dt>Cash flow (IAS 7)</dt>
                      <dd>{activeLine.financialImpact.cashFlow}</dd>
                    </div>
                    <div>
                      <dt>Controls</dt>
                      <dd>{activeLine.financialImpact.controls}</dd>
                    </div>
                  </dl>
                )}

                {detailTab === "technical" && (
                  <div className="exp-body">
                    <p>
                      <strong>Rule ID:</strong>{" "}
                      <code>
                        {activeLine.technicalImplementation.mappingRuleId}
                      </code>{" "}
                      (v{activeLine.technicalImplementation.ruleVersion})
                    </p>
                    <p>
                      <strong>Source → Target:</strong>{" "}
                      <code>
                        {activeLine.technicalImplementation.sourceRecord}
                      </code>{" "}
                      →{" "}
                      <code>
                        {activeLine.technicalImplementation.targetField}
                      </code>
                    </p>
                    <pre>{activeLine.technicalImplementation.sqlExample}</pre>
                    <p>
                      <strong>Validation rule:</strong>{" "}
                      <code>
                        {activeLine.technicalImplementation.validationRule}
                      </code>
                    </p>
                    <p className="muted">
                      Evidence dependencies:{" "}
                      {activeLine.technicalImplementation.evidenceDependencies.join(
                        ", ",
                      )}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>
        </>
      )}

      {/* TAB 3: ACCOUNTING JUDGEMENTS, MPMs, CASH FLOW & AI ASSISTANT */}
      {tab === "judgements" && (
        <>
          <section className="panel">
            <div className="panel-title">
              <div>
                <span className="eyebrow">
                  INTERACTIVE ACCOUNTING JUDGEMENTS & POLICY CHOICES
                </span>
                <h3>
                  Explore legitimate IFRS 18 alternatives without inventing ING
                  internal data
                </h3>
              </div>
              {!canEdit && (
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() => onRole("Financial Reporter")}
                >
                  Switch to Financial Reporter to edit <ArrowRight size={14} />
                </button>
              )}
            </div>

            <div className="judgement-grid">
              <article className="judgement-card">
                <span className="badge">
                  Fact-dependent assessment · IFRS 18.49
                </span>
                <h4>
                  1. Customer financing as specified main business activity
                </h4>
                <p>
                  ING Bank N.V. holds EUR 721,779m customer loans (p. 108) and
                  earns EUR 30,683m loan interest (Note 21). Changing this tests
                  what happens if a generic corporate rule is applied to a bank.
                </p>
                <div className="actions">
                  <button
                    type="button"
                    className={a.financingMainBusiness ? "" : "secondary"}
                    disabled={busy || !canEdit}
                    onClick={() =>
                      onAction({
                        action: "ifrs18-update",
                        financingMainBusiness: true,
                        rationale:
                          "Confirmed providing financing to customers is ING Bank N.V.'s main business activity.",
                      })
                    }
                  >
                    Yes — Bank main activity
                  </button>
                  <button
                    type="button"
                    className={!a.financingMainBusiness ? "" : "secondary"}
                    disabled={busy || !canEdit}
                    onClick={() =>
                      onAction({
                        action: "ifrs18-update",
                        financingMainBusiness: false,
                        rationale:
                          "Hypothetical non-bank test: disables customer-financing SMBA.",
                      })
                    }
                  >
                    Hypothetical non-bank test
                  </button>
                </div>
              </article>

              <article className="judgement-card">
                <span className="badge amber">
                  Insufficient Source Data · Note 24 (EUR 129m)
                </span>
                <h4>
                  2. Investment income (EUR 129m) & Treasury securities SMBA
                </h4>
                <p>
                  Note 24 combines Bank of Beijing dividends (EUR 116m in
                  Corporate Line) with FVOCI debt disposal gains (EUR 28m) and
                  other (EUR -15m). Public report does not settle ING’s internal
                  policy.
                </p>
                <div className="actions">
                  {[
                    ["unresolved", "Leave Unresolved (honest gap)"],
                    [
                      "treasury-operating",
                      "Split: FVOCI in Operating, Dividends in Investing",
                    ],
                    ["investing", "All EUR 129m in Investing"],
                  ].map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      className={
                        a.investingMainBusiness === val ? "" : "secondary"
                      }
                      disabled={busy || !canEdit}
                      onClick={() =>
                        onAction({
                          action: "ifrs18-update",
                          investingMainBusiness: val,
                          rationale: `Set Note 24 Investment income treatment to ${val}`,
                        })
                      }
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </article>

              <article className="judgement-card">
                <span className="badge">
                  Permitted Policy Choice · IFRS 18.65(a)(ii) & 18.73–74
                </span>
                <h4>3. Subordinated loans interest (EUR -813m, Note 21)</h4>
                <p>
                  IFRS 18.65(a)(ii) grants an explicit policy choice for Type 1
                  funding liabilities not directly tied to customer lending.
                  Notice how this controls whether{" "}
                  <em>Profit before financing and income taxes</em> is
                  presented.
                </p>
                <div className="actions">
                  <button
                    type="button"
                    className={
                      a.nonCustomerFundingPolicy === "all-operating"
                        ? ""
                        : "secondary"
                    }
                    disabled={busy || !canEdit}
                    onClick={() =>
                      onAction({
                        action: "ifrs18-update",
                        nonCustomerFundingPolicy: "all-operating",
                        rationale:
                          "Elected IFRS 18.65(a)(ii) all-operating policy; omit PBFIT subtotal per 18.73–74.",
                      })
                    }
                  >
                    Keep in Operating (omit PBFIT subtotal)
                  </button>
                  <button
                    type="button"
                    className={
                      a.nonCustomerFundingPolicy === "subordinated-in-financing"
                        ? ""
                        : "secondary"
                    }
                    disabled={busy || !canEdit}
                    onClick={() =>
                      onAction({
                        action: "ifrs18-update",
                        nonCustomerFundingPolicy: "subordinated-in-financing",
                        rationale:
                          "Elected IFRS 18.65(a)(ii) Financing classification for EUR -813m subordinated loans.",
                      })
                    }
                  >
                    Move EUR -813m to Financing (enable subtotal)
                  </button>
                </div>
              </article>

              <article className="judgement-card">
                <span className="badge">
                  Type 2 Liability · IFRS 18.61(b) (EUR -27m)
                </span>
                <h4>4. Lease liabilities interest (Note 21, p. 150)</h4>
                <p>
                  Note 21 embeds EUR -27m lease interest inside Other interest
                  expense (EUR -6,652m). Type 2 lease liabilities belong in
                  Financing unless quantitatively immaterial.
                </p>
                <div className="actions">
                  <button
                    type="button"
                    className={
                      a.leaseInterestTreatment === "financing-disaggregated"
                        ? ""
                        : "secondary"
                    }
                    disabled={busy || !canEdit}
                    onClick={() =>
                      onAction({
                        action: "ifrs18-update",
                        leaseInterestTreatment: "financing-disaggregated",
                        rationale:
                          "Disaggregated EUR -27m lease interest into Financing.",
                      })
                    }
                  >
                    Disaggregate EUR -27m to Financing
                  </button>
                  <button
                    type="button"
                    className={
                      a.leaseInterestTreatment ===
                      "aggregated-in-other-interest"
                        ? ""
                        : "secondary"
                    }
                    disabled={busy || !canEdit}
                    onClick={() =>
                      onAction({
                        action: "ifrs18-update",
                        leaseInterestTreatment: "aggregated-in-other-interest",
                        rationale:
                          "Retained EUR -27m lease interest aggregated in Other interest.",
                      })
                    }
                  >
                    Aggregate in Other interest (materiality test)
                  </button>
                </div>
              </article>
            </div>
          </section>

          <div className="two-col">
            <section className="panel">
              <span className="eyebrow">
                MANAGEMENT-DEFINED PERFORMANCE MEASURES (IFRS 18.117–125)
              </span>
              <h3>Evaluating ING 2025 performance measures (p. 16 & p. 239)</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Measure</th>
                      <th>Classification</th>
                      <th>Reconciliation & Missing Disclosures</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snap.mpms.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <strong>{m.name}</strong>
                          <br />
                          <small>{m.reportedValue}</small>
                        </td>
                        <td>
                          <span
                            className={`badge ${m.qualifiesAsMpm ? "amber" : ""}`}
                          >
                            {m.classification}
                          </span>
                        </td>
                        <td>
                          <div>{m.reconciliationSummary}</div>
                          <small className="muted">{m.taxAndNciStatus}</small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="panel">
              <span className="eyebrow">
                CASH FLOW TRANSFORMATION (IAS 7.18 & 33A–34D, P. 114 & P. 118)
              </span>
              <h3>Operating cash flow bridge from IAS 1 to IFRS 18</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Cash Flow Item</th>
                      <th>IAS 1 (EURm)</th>
                      <th>IFRS 18 (EURm)</th>
                      <th>Rule & Explanation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snap.cashFlowBridge.map((cf) => (
                      <tr key={cf.id}>
                        <td>
                          <strong>{cf.label}</strong>
                        </td>
                        <td>{cf.ias1Amount2025.toLocaleString("en-IE")}</td>
                        <td>{cf.ifrs18Amount2025.toLocaleString("en-IE")}</td>
                        <td>
                          <span className="badge">{cf.ruleRef}</span>{" "}
                          <small>{cf.changeNote}</small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section className="panel">
            <div className="panel-title">
              <div>
                <span className="eyebrow">
                  AI ACCOUNTING ASSISTANT · GROUNDED MODE
                </span>
                <h3>Ask about classifications, judgements, or data changes</h3>
              </div>
              <span className="badge">
                Scope-gated · Source-grounded · Human review required
              </span>
            </div>
            <div className="filter-pills">
              {[
                "Why are equity-method associates moved to Investing?",
                "When is Profit before financing and income taxes omitted?",
                "Does Cost/income ratio qualify as an MPM?",
                "How does IFRS 18 affect ING's Statement of cash flows?",
                "What internal data is missing for our data team?",
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="pill"
                  onClick={() => {
                    setQuestion(preset);
                    askAssistant(preset);
                  }}
                >
                  <HelpCircle size={13} />
                  {preset}
                </button>
              ))}
            </div>
            <form
              className="assistant-form"
              onSubmit={(e) => {
                e.preventDefault();
                askAssistant(question);
              }}
            >
              <input
                aria-label="Ask the IFRS 18 accounting assistant"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                minLength={3}
                maxLength={500}
              />
              <button
                type="submit"
                disabled={askingAi || question.trim().length < 3}
              >
                <Bot size={15} />
                {askingAi ? "Checking…" : "Ask assistant"}
              </button>
            </form>
            {aiReply && (
              <div className="assistant-reply">
                <p>{aiReply.answer}</p>
                <div className="exp-meta">
                  <span className="badge">{aiReply.mode}</span>
                </div>
                <small className="muted">
                  <strong>References:</strong> {aiReply.references.join(" · ")}
                  <br />
                  <strong>Limitations:</strong>{" "}
                  {aiReply.limitations.join(" · ")}
                </small>
              </div>
            )}
          </section>
        </>
      )}

      {/* TAB 4: CONTROLS, FAULT INJECTION, RECONCILIATION, APPROVAL & EXPORT */}
      {tab === "controls" && (
        <>
          <section className="panel">
            <div className="panel-title">
              <div>
                <span className="eyebrow">
                  IFRS 18 FAULT INJECTION & CONTROL EXECUTION
                </span>
                <h3>
                  Test accounting errors against deterministic & AI controls
                </h3>
              </div>
              <div className="actions">
                <button
                  type="button"
                  disabled={busy || !canEdit}
                  onClick={() => onAction({ action: "ifrs18-run" })}
                >
                  Re-run IFRS 18 checks
                </button>
                <button
                  type="button"
                  className="secondary"
                  disabled={busy || !canEdit}
                  onClick={() => onAction({ action: "ifrs18-reset" })}
                >
                  Reset IFRS 18 baseline
                </button>
              </div>
            </div>
            <div className="fault-list">
              {(Object.keys(faultMeta) as Ifrs18Fault[]).map((f) => {
                const active = a.injectedFaults.includes(f);
                return (
                  <label key={f}>
                    <input
                      type="checkbox"
                      checked={active}
                      disabled={busy || !canEdit}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...a.injectedFaults, f]
                          : a.injectedFaults.filter((x) => x !== f);
                        onAction({
                          action: "ifrs18-update",
                          injectedFaults: next,
                          rationale: `${e.target.checked ? "Injected" : "Cleared"} IFRS 18 test error: ${f}`,
                        });
                      }}
                    />
                    <div>
                      <strong>
                        {faultMeta[f].label} ({faultMeta[f].rule})
                      </strong>
                      <small>{faultMeta[f].detail}</small>
                    </div>
                    <span className={`badge ${active ? "amber" : ""}`}>
                      {active ? "Fault active" : "Clean"}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          <div className="two-col">
            <section className="panel">
              <h3>Deterministic Reconciliation Bridge</h3>
              <p>{snap.reconciliation.summary}</p>
              <dl className="compact-dl">
                <div>
                  <dt>Original Result before tax</dt>
                  <dd>{eurM(snap.reconciliation.originalResultBeforeTax)}</dd>
                </div>
                <div>
                  <dt>Transformed Result before tax</dt>
                  <dd>
                    {eurM(snap.reconciliation.transformedResultBeforeTax)}
                  </dd>
                </div>
                <div>
                  <dt>Note 1.2 published rounding</dt>
                  <dd>{eurM(snap.reconciliation.roundingVarianceExplained)}</dd>
                </div>
                <div>
                  <dt>Unexplained difference</dt>
                  <dd>
                    <strong>
                      {eurM(snap.reconciliation.unexplainedDifference)}
                    </strong>
                  </dd>
                </div>
                <div>
                  <dt>Reconciliation status</dt>
                  <dd>
                    <span
                      className={`badge ${snap.reconciliation.passed ? "green" : "amber"}`}
                    >
                      {snap.reconciliation.passed
                        ? "Reconciliation Passed"
                        : "Accounting Review Required"}
                    </span>
                  </dd>
                </div>
              </dl>
            </section>

            <section className="panel">
              <h3>Control Outcomes</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Control</th>
                      <th>Status</th>
                      <th>Evidence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snap.controlOutcomes.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <strong>{c.name}</strong>
                          <br />
                          <small>{c.mechanism}</small>
                        </td>
                        <td>
                          <span
                            className={`badge ${c.status === "Passed" ? "green" : "amber"}`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td>{c.evidence}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section className="panel">
            <h3>IFRS 18 Transformation Efficiency Benchmark</h3>
            <p className="muted">
              Compares measured execution latency vs modeled human review effort
              (EUR 85/hour assumption) across manual, rule-based, and AI-hybrid
              IFRS 18 approaches on your active faults.
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Approach</th>
                    <th>Measured Engine</th>
                    <th>Modeled Human Effort</th>
                    <th>Modeled Cost</th>
                    <th>Detected / Missed Faults</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {benchmark.map((b) => (
                    <tr key={b.approach}>
                      <td>
                        <strong>{b.approach}</strong>
                      </td>
                      <td>{b.measuredEngineMs} ms</td>
                      <td>{b.modeledHumanMinutes} min</td>
                      <td>EUR {b.modeledCostEUR.toFixed(2)}</td>
                      <td>
                        {b.detectedFaults} / {b.injectedFaultCount} detected (
                        {b.missedFaults} missed)
                      </td>
                      <td>
                        <small>{b.notes}</small>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <div className="panel-title">
              <div>
                <h3>Independent Review & Illustrative Sign-Off</h3>
                <p>
                  Prepared by {snap.actor}. Financial Controller cannot approve
                  while any control fails or Note 24 Investment income remains
                  unresolved.
                </p>
              </div>
              <span className="badge">{snap.approvalStatus}</span>
            </div>

            {snap.unresolvedItems.length > 0 && (
              <div className="notice amber-box">
                <AlertTriangle size={15} /> <strong>Open gaps:</strong>{" "}
                {snap.unresolvedItems.join(" · ")}
              </div>
            )}

            <label>
              IFRS 18 submission / Controller review note
              <textarea
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Document accounting judgement rationale, reconciliation verification, and disclosure caveats (min 5 chars)"
                disabled={busy}
              />
            </label>

            {role === "Financial Controller" &&
              snap.approvalStatus === "Submitted for Controller review" && (
                <fieldset className="review-checklist">
                  <legend>Controller verification checklist</legend>
                  {[
                    [
                      "reconciliation",
                      "I verified Result before tax (EUR 9,012m) and Net result (EUR 6,501m) reconcile with zero unexplained difference.",
                    ],
                    [
                      "judgements",
                      "I reviewed the SMBA, Note 24 Investment income, and IFRS 18.65(a)(ii) policy decisions.",
                    ],
                    [
                      "disclosures",
                      "I verified MPM gaps and mandatory non-official disclaimers are included.",
                    ],
                  ].map(([id, text]) => (
                    <label key={id}>
                      <input
                        type="checkbox"
                        checked={reviewChecks.includes(id)}
                        onChange={(e) =>
                          setReviewChecks(
                            e.target.checked
                              ? [...reviewChecks, id]
                              : reviewChecks.filter((x) => x !== id),
                          )
                        }
                      />
                      {text}
                    </label>
                  ))}
                </fieldset>
              )}

            <div className="actions">
              <button
                type="button"
                disabled={
                  busy ||
                  role !== "Financial Reporter" ||
                  !snap.reconciliation.passed ||
                  a.investingMainBusiness === "unresolved" ||
                  snap.approvalStatus === "Submitted for Controller review" ||
                  snap.approvalStatus === "Illustrative Treatment Approved" ||
                  reviewNote.trim().length < 5
                }
                onClick={() =>
                  onAction({
                    action: "ifrs18-submit",
                    runId: snap.id,
                    note: reviewNote,
                  })
                }
              >
                <CheckCircle2 size={15} />
                Submit illustrative IFRS 18 treatment
              </button>
              <button
                type="button"
                disabled={
                  busy ||
                  role !== "Financial Controller" ||
                  snap.approvalStatus !== "Submitted for Controller review" ||
                  reviewChecks.length !== 3 ||
                  reviewNote.trim().length < 5
                }
                onClick={() =>
                  onAction({
                    action: "ifrs18-approve",
                    runId: snap.id,
                    reviewChecks,
                    note: reviewNote,
                  })
                }
              >
                <ShieldCheck size={15} />
                Approve illustrative treatment
              </button>
              <button
                type="button"
                className="secondary"
                disabled={
                  busy ||
                  role !== "Financial Controller" ||
                  snap.approvalStatus !== "Submitted for Controller review" ||
                  reviewNote.trim().length < 5
                }
                onClick={() =>
                  onAction({
                    action: "ifrs18-reject",
                    runId: snap.id,
                    note: reviewNote,
                  })
                }
              >
                <ShieldAlert size={15} />
                Request correction
              </button>
            </div>

            {snap.review && (
              <p className="muted">
                Review decision by {snap.review.actor}: {snap.review.note}
              </p>
            )}

            <div className="actions" style={{ marginTop: 16 }}>
              <a
                className="button secondary"
                href="/api/export?scope=ifrs18&format=xlsx"
              >
                <FileSpreadsheet size={15} /> Export IFRS 18 XLSX
              </a>
              <a
                className="button secondary"
                href="/api/export?scope=ifrs18&format=csv"
              >
                <ArrowDownToLine size={15} /> Mapping CSV
              </a>
              <a
                className="button secondary"
                href="/api/export?scope=ifrs18&format=json"
              >
                <Database size={15} /> Evidence JSON
              </a>
              <a
                className="button secondary"
                href="/api/export?scope=ifrs18&format=md"
              >
                <BookOpen size={15} /> IFRS 18 Blueprint MD
              </a>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

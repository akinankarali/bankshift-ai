"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Landmark,
  FileCheck2,
  LoaderCircle,
  Download,
  Info,
} from "lucide-react";
import type { Journey } from "@/domain/journey/types";
import { journeySteps } from "@/domain/journey/steps";
import { definition } from "@/domain/data";
const money = (c: number) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
  }).format(c / 100);
export default function TransformationJourney() {
  const [journey, setJourney] = useState<Journey | null>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [choice, setChoice] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [checks, setChecks] = useState<string[]>([]);
  const [rate, setRate] = useState("85");
  const [setup, setSetup] = useState("5000");
  const [recurring, setRecurring] = useState("100");
  const [showHistory, setShowHistory] = useState(false);
  const init = useRef(false);
  const lock = useRef(false);
  const openJourney = useCallback(async () => {
    setError("");
    try {
      let response = await fetch("/api/journey");
      if (response.status === 401) {
        const opened = await fetch("/api/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: "Financial Reporter" }),
        });
        if (!opened.ok) {
          const failure = await opened.json();
          throw new Error(
            failure.error || "Unable to open the learning session",
          );
        }
        response = await fetch("/api/journey");
      }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setJourney(result.journey);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to open the learning session",
      );
    }
  }, []);
  useEffect(() => {
    if (init.current) return;
    init.current = true;
    void openJourney();
  }, [openJourney]);
  useEffect(() => {
    setChoice("");
    setNote("");
    setChecks([]);
    window.scrollTo({ top: 0, behavior: "instant" });
    if (window.matchMedia("(max-width: 800px)").matches) {
      const item = document.querySelector<HTMLElement>(
        '.journey-rail [aria-current="step"]',
      );
      if (item?.parentElement)
        item.parentElement.scrollLeft =
          item.offsetLeft - item.parentElement.offsetLeft - 10;
    }
    document.getElementById("journey-title")?.focus({ preventScroll: true });
  }, [journey?.step]);
  async function send(
    operation: "start" | "advance" | "rewind",
    argument: boolean | number = false,
  ) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      let metricRunId: string | undefined;
      if (operation === "advance" && journey?.step === 7) {
        const response = await fetch("/api/journey/metrics");
        const metric = await response.json();
        if (!response.ok) throw new Error(metric.error);
        metricRunId = metric.runId;
      }
      const body =
        operation === "start"
          ? { operation, restart: argument === true }
          : operation === "rewind"
            ? {
                operation,
                targetStep: argument as number,
                version: journey!.version,
              }
            : {
                operation,
                step: journey!.step,
                version: journey!.version,
                choice:
                  journey!.step === 10 && journey!.faultRun ? "repair" : choice,
                amountEUR: amount === "" ? undefined : Number(amount),
                note,
                checks,
                metricRunId,
                hourlyRate: Number(rate),
                implementationEUR: Number(setup),
                recurringEUR: Number(recurring),
              };
      const response = await fetch("/api/journey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setJourney(result.journey);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      window.scrollTo({ top: 0, behavior: "instant" });
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  function restartExperiment() {
    if (
      window.confirm(
        "Start a new isolated experiment? The active journey and its evidence will be replaced. Export evidence first if you need a copy.",
      )
    )
      void send("start", true);
  }
  function reopenPreviousStep() {
    if (journey && journey.step > 1 && journey.step <= 13)
      void send("rewind", journey.step - 1);
  }
  const step = journey?.step ?? 0;
  const spec = journeySteps[step - 1];
  const complete = step === 13;
  const options = (
    label: string,
    values: { value: string; title: string; description: string }[],
  ) => (
    <fieldset className="journey-options">
      <legend>{label}</legend>
      {values.map((v) => (
        <label key={v.value} className={choice === v.value ? "selected" : ""}>
          <input
            type="radio"
            name="choice"
            checked={choice === v.value}
            onChange={() => setChoice(v.value)}
            disabled={busy}
          />
          <span>
            <strong>{v.title}</strong>
            <small>{v.description}</small>
          </span>
        </label>
      ))}
    </fieldset>
  );
  const exportLinks = (
    <div className="journey-exports">
      <a href="/api/journey/export?format=xlsx">
        <Download size={14} />
        Static Excel workbook
      </a>
      <a href="/api/journey/export?format=json">Full evidence JSON</a>
      <a href="/api/journey/export?format=md">Implementation record</a>
    </div>
  );
  return (
    <div className="journey-app">
      <header className="welcome-header">
        <Link className="welcome-brand" href="/">
          <Landmark size={24} />
          <span>
            BankShift <em>AI</em>
          </span>
        </Link>
        <span>FROM EXCEL TO AI</span>
        <Link href="/">
          <ArrowLeft size={14} />
          All journeys
        </Link>
      </header>
      <div className="journey-layout">
        <div className="journey-rail">
          <div className="eyebrow">YOUR TRANSFORMATION PATH</div>
          <h2>
            One bank.
            <br />
            One connected journey.
          </h2>
          <p>Every step uses the evidence from the one before it.</p>
          <ol>
            {journeySteps.map((s, i) => (
              <li
                key={s.title}
                className={
                  step > i + 1 ? "done" : step === i + 1 ? "current" : ""
                }
                aria-current={step === i + 1 ? "step" : undefined}
              >
                <span>{step > i + 1 ? <Check size={12} /> : i + 1}</span>
                <div>
                  {s.title}
                  <small>
                    {step > i + 1
                      ? "Evidence saved"
                      : step === i + 1
                        ? "You are here"
                        : "Builds on the previous step"}
                  </small>
                </div>
              </li>
            ))}
          </ol>
          <p className="journey-boundary">
            Fictional Meridian Bank · isolated learning experiment. Your
            advanced workbench and IFRS 18 records stay unchanged.
          </p>
        </div>
        <main className="journey-content">
          {error && (
            <div className="notice error" role="alert">
              {error}
            </div>
          )}
          {journey === undefined ? (
            <section className="journey-sheet">
              {error ? (
                <>
                  <h1>Learning session unavailable</h1>
                  <p>
                    Your journey could not be loaded. Retry after the connection
                    or server configuration has been restored.
                  </p>
                  <button
                    className="button primary"
                    onClick={() => void openJourney()}
                  >
                    Retry opening session
                  </button>
                </>
              ) : (
                <>
                  <LoaderCircle size={25} />
                  <h1>Opening your learning session…</h1>
                </>
              )}
            </section>
          ) : !journey ? (
            <section className="journey-sheet journey-start">
              <span className="eyebrow">
                12 CONNECTED STEPS · SAVED PROGRESS
              </span>
              <h1 id="journey-title">
                Move the work forward.
                <br />
                See what changes.
              </h1>
              <p>
                You are helping Meridian Bank modernize its monthly close. First
                you will prepare a small manual worksheet. Then you will use the
                same source records to build a repeatable, governed workflow
                with AI assistance.
              </p>
              <div className="journey-contract">
                <h3>What you will actually do</h3>
                <ul>
                  <li>
                    Enter a manual financial figure and inspect its
                    reconciliation.
                  </li>
                  <li>Choose a data rule and test its real calculation.</li>
                  <li>
                    Refresh a financial API and inspect executed tool calls.
                  </li>
                  <li>
                    Compare control strategies and recover from injected
                    failures.
                  </li>
                  <li>
                    Request a separate simulated Controller review and evaluate
                    the value.
                  </li>
                </ul>
              </div>
              <p className="notice">
                The AI provider is a deterministic scripted demonstration, not a
                live language model. Colleague actions are labeled simulations
                with distinct audit actors; you do not need to keep changing
                roles. Human effort and costs are assumptions, not measured bank
                performance.
              </p>
              <button disabled={busy} onClick={() => send("start")}>
                Begin the guided transformation
                <ArrowRight size={17} />
              </button>
            </section>
          ) : (
            <>
              {journey.lastResult && (
                <section
                  className={`journey-receipt ${journey.lastResult.ok ? "" : "attention"}`}
                  aria-label="Last step result"
                  role="status"
                >
                  <FileCheck2 size={21} />
                  <div>
                    <strong>{journey.lastResult.title}</strong>
                    <p>{journey.lastResult.detail}</p>
                  </div>
                </section>
              )}
              {complete ? (
                <section className="journey-sheet">
                  <span className="eyebrow">
                    JOURNEY COMPLETE · EVIDENCE RETAINED
                  </span>
                  <h1 id="journey-title" tabIndex={-1}>
                    Your transformation experiment is complete.
                  </h1>
                  <p>
                    Your manual worksheet, normalized metric, connected refresh,
                    scripted assistant, fault test, corrections and simulated
                    independent approval are linked in one evidence package.
                  </p>
                  <Comparison journey={journey} />
                  <p className="notice">
                    This is a completed learning experiment, not production
                    readiness. Enterprise identity, live AI evaluation, a
                    general workflow graph, connected desktop Excel
                    authentication and full bank-wide reporting remain outside
                    this milestone.
                  </p>
                  {exportLinks}
                  <div className="journey-finish">
                    <Link className="button" href="/">
                      Choose your next journey
                      <ArrowRight size={15} />
                    </Link>
                    <details>
                      <summary>Start another isolated experiment</summary>
                      <p>
                        This replaces only this guided journey. Export its
                        evidence first if you want to keep a copy.
                      </p>
                      <button
                        className="secondary"
                        disabled={busy}
                        onClick={() => send("start", true)}
                      >
                        Start a new guided experiment
                      </button>
                    </details>
                  </div>
                </section>
              ) : (
                <section className="journey-sheet">
                  <div className="journey-step-meta">
                    <span className="eyebrow">STEP {step} OF 12</span>
                    <span>
                      {step < 5
                        ? "UNDERSTAND THE CURRENT STATE"
                        : step < 9
                          ? "BUILD THE TARGET PROCESS"
                          : "TEST, GOVERN & PROVE VALUE"}
                    </span>
                    <button
                      className="text-button journey-reopen"
                      type="button"
                      disabled={busy || step <= 1}
                      onClick={reopenPreviousStep}
                    >
                      Change previous step
                    </button>
                  </div>
                  <h1 id="journey-title" tabIndex={-1}>
                    {spec.title}
                  </h1>
                  <p className="journey-problem">{spec.problem}</p>
                  <div className="journey-why">
                    <Info size={16} />
                    <p>
                      <strong>Why this matters.</strong> {spec.why}
                    </p>
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      send("advance");
                    }}
                  >
                    {step === 1 && (
                      <>
                        <div className="process-chain">
                          <span>Request source files</span>
                          <ArrowRight />
                          <span>Copy into Excel</span>
                          <ArrowRight />
                          <span>Prepare commentary</span>
                          <ArrowRight />
                          <span>Email for review</span>
                        </div>
                        {options(
                          "Which problem should the transformation address first?",
                          [
                            {
                              value: "Manual handoffs",
                              title: "Too much manual coordination",
                              description:
                                "Source collection and copying depend on individual people.",
                            },
                            {
                              value: "Inconsistent definitions",
                              title: "Different versions of the same number",
                              description:
                                "Teams interpret account signs and units differently.",
                            },
                            {
                              value: "Missing evidence",
                              title:
                                "A report without a reliable evidence trail",
                              description:
                                "Reviewers must reconstruct where a figure came from.",
                            },
                          ],
                        )}
                      </>
                    )}
                    {step === 2 && (
                      <>
                        <div className="source-pack">
                          <article>
                            <strong>SAP-like ledger</strong>
                            <span>GL-NOV-2026</span>
                            <p>
                              10,000 seeded account legs · EUR · MER-NL ·
                              November 2026.
                            </p>
                          </article>
                          <article>
                            <strong>Approved Excel adjustment</strong>
                            <span>ADJ-001</span>
                            <p>
                              Interest income: <b>50 EUR thousands</b>. Original
                              approval belongs to the source Controller.
                            </p>
                          </article>
                          <article>
                            <strong>Budget application</strong>
                            <span>BUDGET-001</span>
                            <p>
                              Interest income budget: EUR 1,200,000. Same
                              entity, period and currency.
                            </p>
                          </article>
                        </div>
                        <p className="muted">
                          The next action reads the actual generator and stores
                          the source totals. All three are local synthetic
                          sources, not connections to SAP or a real bank.
                        </p>
                      </>
                    )}
                    {step === 3 && (
                      <>
                        <div className="worksheet">
                          <div>
                            <span>Ledger income collected</span>
                            <strong>
                              {money(journey.sources!.ledgerCents)}
                            </strong>
                          </div>
                          <div>
                            <span>Spreadsheet adjustment</span>
                            <strong>50 EUR thousands</strong>
                          </div>
                          <div>
                            <span>Budget</span>
                            <strong>
                              {money(journey.sources!.budgetCents)}
                            </strong>
                          </div>
                        </div>
                        <label className="journey-input">
                          What adjustment would you enter in a EUR reporting
                          workbook?
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max="1000000"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="Enter the adjustment in EUR"
                            required
                          />
                          <small>
                            Work from the source unit above. Your entered amount
                            is preserved, even if it is wrong.
                          </small>
                        </label>
                        <p className="muted">
                          The time from entering this step to submitting is
                          recorded as observed task elapsed time. It includes
                          reading, pauses and idle time.
                        </p>
                        {exportLinks}
                      </>
                    )}
                    {step === 4 && (
                      <>
                        <div className="worksheet">
                          <div>
                            <span>Your manual adjustment</span>
                            <strong>
                              {money(journey.manual!.enteredAdjustmentCents)}
                            </strong>
                          </div>
                          <div>
                            <span>Source-supported adjustment</span>
                            <strong>{money(5000000)}</strong>
                          </div>
                          <div>
                            <span>Manual reporting difference</span>
                            <strong>
                              {money(journey.manual!.actualCents - 130000000)}
                            </strong>
                          </div>
                        </div>
                        <p>
                          Your worksheet produces{" "}
                          <strong>{money(journey.manual!.actualCents)}</strong>{" "}
                          actual income. The approved source supports 50 × 1,000
                          = EUR 50,000.{" "}
                          {journey.manual!.enteredAdjustmentCents === 5000000
                            ? "Your arithmetic is correct; now make it reusable and traceable."
                            : "The copied number needs a normalization rule, not a more persuasive explanation."}
                        </p>
                        <p className="notice">
                          Process findings: three manual handoffs, repeated unit
                          interpretation, and no refreshable metric contract.
                          These are scenario design assumptions, not findings
                          about a real bank.
                        </p>
                      </>
                    )}
                    {step === 5 && (
                      <>
                        {options(
                          "Choose the rule to apply to the collected adjustment",
                          [
                            {
                              value: "1",
                              title: "Read the source as EUR · multiply by 1",
                              description:
                                "50 becomes EUR 50. Use this to test the consequence of ignoring units.",
                            },
                            {
                              value: "1000",
                              title:
                                "Respect EUR thousands · multiply by 1,000",
                              description:
                                "50 becomes EUR 50,000. Store the normalized result as 5,000,000 cents.",
                            },
                          ],
                        )}
                        <p className="muted">
                          You request a simulated Technology & Data colleague to
                          execute this rule. The same source records are
                          retained; incorrect normalization cannot advance the
                          journey.
                        </p>
                      </>
                    )}
                    {step === 6 && (
                      <>
                        <dl className="semantic-definition">
                          <div>
                            <dt>Grain</dt>
                            <dd>
                              One metric per account group, entity, period and
                              currency.
                            </dd>
                          </div>
                          <div>
                            <dt>Source signs</dt>
                            <dd>
                              Ledger revenue credits are negative; report income
                              is positive.
                            </dd>
                          </div>
                          <div>
                            <dt>Owner / version</dt>
                            <dd>
                              {definition.owner} · {definition.version}
                            </dd>
                          </div>
                          <div>
                            <dt>Validated actual</dt>
                            <dd>{money(journey.modern!.actualCents)}</dd>
                          </div>
                        </dl>
                        {options(
                          "Which financial definition should Excel and AI share?",
                          [
                            {
                              value: "raw-sum",
                              title: "Sum raw signed ledger rows",
                              description:
                                "This loses the reporting sign convention and approved adjustment.",
                            },
                            {
                              value: "credit-reversal",
                              title:
                                "Reverse revenue credits, then add the normalized approved adjustment",
                              description:
                                "One deterministic, source-linked definition used by reporting and AI tools.",
                            },
                          ],
                        )}
                      </>
                    )}
                    {step === 7 && (
                      <>
                        <div className="connection-contract">
                          <span className="badge green">
                            WORKING LOCAL HTTP ENDPOINT
                          </span>
                          <code>GET /api/journey/metrics</code>
                          <p>
                            The next button makes an actual authenticated HTTP
                            request from this page, verifies the returned run
                            ID, and records the refreshed metric. Your browser
                            session supplies authorization.
                          </p>
                          <strong>
                            Expected from step 6:{" "}
                            {money(journey.modern!.actualCents)}
                          </strong>
                        </div>
                        <p className="notice">
                          This demonstrates connected web reporting. The Excel
                          download is a static snapshot. Desktop Power Query
                          does not automatically share this browser cookie;
                          enterprise OAuth or an authenticated connector is
                          still required.
                        </p>
                        {exportLinks}
                      </>
                    )}
                    {step === 8 && (
                      <>
                        <div className="source-pack">
                          <article>
                            <strong>1. Controlled tools</strong>
                            <p>
                              Retrieve the approved metric, budget variance,
                              source references and financial definition.
                            </p>
                          </article>
                          <article>
                            <strong>2. Scripted producer</strong>
                            <p>
                              Generate commentary from the returned numeric
                              outputs. No external model request.
                            </p>
                          </article>
                          <article>
                            <strong>3. Output validation</strong>
                            <p>
                              Check the implemented unsupported-claim example
                              and keep deterministic math authoritative.
                            </p>
                          </article>
                        </div>
                        <p className="notice">
                          Offline provider: deterministic template, not a
                          language model. A live external provider is not
                          implemented in this guided milestone. Actual executed
                          tool requests and results will be saved; a list of
                          tool names alone is not proof of execution.
                        </p>
                      </>
                    )}
                    {step === 9 && (
                      <>
                        {options(
                          "Which optional controls would you propose for the pilot?",
                          [
                            {
                              value: "Rule-based",
                              title: "Rule-based checks",
                              description:
                                "Check units, duplicates and source evidence. No optional AI reviewer; mandatory publication guard remains.",
                            },
                            {
                              value: "AI-heavy",
                              title: "AI-heavy experimental review",
                              description:
                                "Scripted commentary reviewer plus mandatory evidence/approval. Financial record errors may be missed by optional checks.",
                            },
                            {
                              value: "Hybrid",
                              title: "Hybrid coverage",
                              description:
                                "Deterministic unit/duplicate checks and scripted commentary review, plus separate human approval.",
                            },
                          ],
                        )}
                        <p className="notice">
                          Each risk uses its own implemented check. This
                          exercise runs checks on every execution; it does not
                          apply a financial discrepancy threshold to commentary
                          or missing authorization evidence. Human approval is
                          always separate.
                        </p>
                      </>
                    )}
                    {step === 10 &&
                      (!journey.faultRun ? (
                        <>
                          <p>
                            Keep the standardization from step 5. Inject one
                            extra occurrence of GL-1-C and a producer claim that
                            lending growth caused the variance. Test them using
                            your <strong>{journey.strategy}</strong> proposal.
                          </p>
                          <p>
                            The first execution preserves both faults and
                            discloses detections and misses. It does not repair
                            them automatically.
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="worksheet">
                            <div>
                              <span>Fault-run actual</span>
                              <strong>
                                {money(journey.faultRun.actualCents)}
                              </strong>
                            </div>
                            <div>
                              <span>Detected / missed</span>
                              <strong>
                                {journey.faultRun.benchmark.detected} /{" "}
                                {journey.faultRun.benchmark.missed}
                              </strong>
                            </div>
                            <div>
                              <span>Duplicate source ID</span>
                              <strong>
                                {journey.faultRun.execution!.duplicateIds.join(
                                  ", ",
                                )}
                              </strong>
                            </div>
                          </div>
                          <details open>
                            <summary>
                              Inspect the injected producer draft
                            </summary>
                            <blockquote>{journey.faultRun.draft}</blockquote>
                            <p className="muted">
                              The causal sentence is deliberately unsupported.
                              It is not a verified business explanation.
                            </p>
                          </details>
                          <div className="journey-handoff">
                            <strong>
                              Explicit simulated colleague handoff
                            </strong>
                            <p>
                              Request Technology & Data to quarantine the
                              repeated source ID. The Reporter will replace the
                              unsupported claim with evidence-only commentary.
                              Raw records and the failed execution remain saved.
                            </p>
                          </div>
                          <label className="journey-input">
                            Why should these corrections be made?
                            <textarea
                              value={note}
                              onChange={(e) => setNote(e.target.value)}
                              minLength={10}
                              required
                              placeholder="Refer to the repeated source ID and the missing lending-growth evidence."
                            />
                          </label>
                        </>
                      ))}
                    {step === 11 && (
                      <>
                        <div className="worksheet">
                          <div>
                            <span>Corrected actual</span>
                            <strong>
                              {money(journey.finalRun!.actualCents)}
                            </strong>
                          </div>
                          <div>
                            <span>Reconciliation</span>
                            <strong>
                              {money(journey.finalRun!.differenceCents)}
                            </strong>
                          </div>
                          <div>
                            <span>Processed / raw rows</span>
                            <strong>
                              {
                                journey.finalRun!.execution!
                                  .processedRecordCount
                              }{" "}
                              / {journey.finalRun!.execution!.sourceRecordCount}
                            </strong>
                          </div>
                        </div>
                        <blockquote>{journey.finalRun!.commentary}</blockquote>
                        <p>
                          <b>Attached evidence:</b>{" "}
                          {journey.finalRun!.execution!.adjustment.sourceRef}
                        </p>
                        <fieldset className="review-checklist">
                          <legend>
                            Inspect the evidence before requesting review
                          </legend>
                          {[
                            {
                              id: "reconciliation",
                              text: "I inspected the actual income and zero reconciliation difference.",
                            },
                            {
                              id: "evidence",
                              text: "I inspected the source attachment and quarantined duplicate ID.",
                            },
                            {
                              id: "commentary",
                              text: "I inspected the final commentary and its evidence limitation.",
                            },
                          ].map((c) => (
                            <label key={c.id}>
                              <input
                                type="checkbox"
                                checked={checks.includes(c.id)}
                                onChange={(e) =>
                                  setChecks(
                                    e.target.checked
                                      ? [...checks, c.id]
                                      : checks.filter((x) => x !== c.id),
                                  )
                                }
                              />
                              {c.text}
                            </label>
                          ))}
                        </fieldset>
                        <label className="journey-input">
                          Review request note
                          <textarea
                            required
                            minLength={10}
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Summarize what the independent Controller should verify."
                          />
                        </label>
                        <p className="notice">
                          The next action submits under “Guided Financial
                          Reporter” and invokes “Simulated Financial Controller
                          colleague” using the real approval policy. It never
                          gives you operational Controller permissions. This
                          scripted check does not represent a human’s judgement.
                        </p>
                      </>
                    )}
                    {step === 12 && (
                      <>
                        <Comparison journey={journey} />
                        <div className="journey-costs">
                          <label>
                            Modeled labor rate (EUR/hour)
                            <input
                              type="number"
                              min="0"
                              max="1000000"
                              step="0.01"
                              required
                              value={rate}
                              onChange={(e) => setRate(e.target.value)}
                            />
                          </label>
                          <label>
                            One-time implementation (EUR)
                            <input
                              type="number"
                              min="0"
                              max="1000000"
                              step="0.01"
                              required
                              value={setup}
                              onChange={(e) => setSetup(e.target.value)}
                            />
                          </label>
                          <label>
                            Recurring cost (EUR/month)
                            <input
                              type="number"
                              min="0"
                              max="1000000"
                              step="0.01"
                              required
                              value={recurring}
                              onChange={(e) => setRecurring(e.target.value)}
                            />
                          </label>
                        </div>
                        <p className="muted">
                          Editable assumptions for one close per month.
                          Traditional work: 90 minutes; modern preparation: 35
                          minutes + control review; assisted preparation: 25
                          minutes + control review. These are illustrative
                          estimates, not measured employee performance. The
                          result can be negative.
                        </p>
                      </>
                    )}
                    <div className="journey-primary">
                      <button
                        type="submit"
                        disabled={
                          busy ||
                          ([1, 5, 6, 9].includes(step) && !choice) ||
                          (step === 3 && amount === "") ||
                          (step === 10 &&
                            !!journey.faultRun &&
                            note.trim().length < 10) ||
                          (step === 11 &&
                            (checks.length !== 3 || note.trim().length < 10))
                        }
                      >
                        {busy ? (
                          <>
                            <LoaderCircle size={16} className="spin" />
                            Executing…
                          </>
                        ) : (
                          <>
                            {step === 10 && journey.faultRun
                              ? "Request corrections & rerun"
                              : spec.action}
                            <ArrowRight size={16} />
                          </>
                        )}
                      </button>
                      <small>
                        {step === 10 && journey.faultRun
                          ? "Creates a new execution; retains the failed run."
                          : "Saves the output and unlocks the next step only when its requirements pass."}
                      </small>
                    </div>
                  </form>
                  <details className="journey-implementation">
                    <summary>How this would work in a real bank</summary>
                    <p>{spec.implementation}</p>
                  </details>
                </section>
              )}
              {journey.assisted && (
                <details className="journey-artifact">
                  <summary>
                    Inspect actual financial tool executions and commentary
                  </summary>
                  <span className="badge">
                    {journey.assisted.trace.provider}
                  </span>
                  <p>{journey.assisted.commentary}</p>
                  {journey.assisted.trace.calls?.map((c) => (
                    <details key={c.name}>
                      <summary>
                        {c.name} · {c.durationMs.toFixed(3)} ms
                      </summary>
                      <pre>
                        {JSON.stringify(
                          {
                            input: c.input,
                            output: c.output,
                            authorizedRole: c.authorizedRole,
                          },
                          null,
                          2,
                        )}
                      </pre>
                    </details>
                  ))}
                </details>
              )}
              <section className="journey-history">
                <button
                  className="secondary journey-restart"
                  type="button"
                  disabled={busy}
                  onClick={restartExperiment}
                >
                  Restart experiment
                </button>
                <button
                  className="text-button"
                  onClick={() => setShowHistory(!showHistory)}
                >
                  {showHistory ? "Hide" : "Inspect"} saved journey evidence (
                  {journey.receipts.length} completed steps)
                </button>
                {showHistory && (
                  <>
                    {journey.receipts.map((r) => (
                      <article key={r.step}>
                        <strong>
                          {r.step}. {r.title}
                        </strong>
                        <p>{r.detail}</p>
                      </article>
                    ))}
                    <p className="muted">
                      Earlier outputs are historical and read-only. Replaying a
                      different set of choices requires starting a new guided
                      experiment after exporting evidence.
                    </p>
                  </>
                )}
              </section>
            </>
          )}
          <footer>
            <span>
              Fictional bank · source-linked calculations · scripted offline AI
            </span>
            <Link href="/workbench">Open advanced workbench</Link>
          </footer>
        </main>
      </div>
    </div>
  );
}
function Comparison({ journey: j }: { journey: Journey }) {
  if (!j.manual || !j.modern || !j.finalRun) return null;
  return (
    <div className="journey-comparison">
      <h3>Same economic source. Different ways of working.</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Measure</th>
              <th>Traditional manual</th>
              <th>Modernized reporting</th>
              <th>Governed AI-assisted</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Actual income</td>
              <td>{money(j.manual.actualCents)}</td>
              <td>{money(j.modern.actualCents)}</td>
              <td>{money(j.finalRun.actualCents)}</td>
            </tr>
            <tr>
              <td>Financial difference</td>
              <td>{money(j.manual.actualCents - 130000000)}</td>
              <td>{money(j.modern.differenceCents)}</td>
              <td>{money(j.finalRun.differenceCents)}</td>
            </tr>
            <tr>
              <td>Processing</td>
              <td>Your entered worksheet value</td>
              <td>Versioned unit rule + shared metric</td>
              <td>Same metric + tools + reviewed commentary</td>
            </tr>
            <tr>
              <td>Observed task elapsed time</td>
              <td>
                {(j.manual.elapsedMs / 1000).toFixed(1)} seconds, including idle
              </td>
              <td>Not measured</td>
              <td>Not measured</td>
            </tr>
            <tr>
              <td>Measured software time</td>
              <td>{j.manual.calculationMs.toFixed(3)} ms calculation only</td>
              <td>
                {j.modern.benchmark.elapsedMs.toFixed(3)} ms engine execution
              </td>
              <td>
                {j.finalRun.benchmark.elapsedMs.toFixed(3)} ms engine execution
              </td>
            </tr>
            <tr>
              <td>Modeled human work</td>
              <td>90 min per close</td>
              <td>{35 + j.modern.benchmark.humanMinutes} min per close</td>
              <td>{25 + j.finalRun.benchmark.humanMinutes} min per close</td>
            </tr>
            <tr>
              <td>Evidence</td>
              <td>Source pack + manual entry</td>
              <td>Source pack + normalization + definition</td>
              <td>
                All prior artifacts + fault test + corrections + simulated
                approval
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="muted">
        The assisted fault test deliberately adds a duplicate occurrence of an
        existing source row. Recovery excludes it from aggregation while
        retaining the raw record. All final workflows report the same underlying
        economic source, with no unrelated financial dataset. Software timings
        cover different task scopes and must not be interpreted as a
        banking-process speedup.
      </p>
      {j.comparison && (
        <div className="journey-value">
          <h3>Estimated operating value under your assumptions</h3>
          <div className="worksheet">
            <div>
              <span>Modeled labor saving / month</span>
              <strong>€{j.comparison.monthlyLaborSavingEUR.toFixed(2)}</strong>
            </div>
            <div>
              <span>After recurring cost / month</span>
              <strong>€{j.comparison.monthlyNetSavingEUR.toFixed(2)}</strong>
            </div>
            <div>
              <span>Modeled payback</span>
              <strong>
                {j.comparison.paybackMonths === null
                  ? "No positive payback"
                  : `${j.comparison.paybackMonths.toFixed(1)} months`}
              </strong>
            </div>
          </div>
          <p>
            One-time setup: €{j.comparison.implementationEUR.toFixed(2)}.
            Recurring: €{j.comparison.recurringEUR.toFixed(2)}/month. Labor: €
            {j.comparison.hourlyRate.toFixed(2)}/hour. Validate these estimates
            in a pilot; engine milliseconds do not prove banking efficiency.
          </p>
        </div>
      )}
    </div>
  );
}

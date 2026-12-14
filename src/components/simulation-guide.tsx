"use client";
import { ArrowRight, Check, Compass, Info, Play } from "lucide-react";
import type { Role, State } from "@/domain/model";
import { pendingChanges } from "@/domain/simulation";
type Props = {
  state: State;
  role: Role;
  page: string;
  busy: boolean;
  onNavigate: (page: string) => void;
  onRun: () => void;
  onRole: (role: Role) => void;
};
const phases = [
  "Run the close",
  "Investigate",
  "Correct & rerun",
  "Submit for review",
  "Independent approval",
];
export function SimulationGuide({
  state,
  role,
  page,
  busy,
  onNavigate,
  onRun,
  onRole,
}: Props) {
  const run = state.runs.at(-1);
  const pending = pendingChanges(state);
  const blocked =
    !!run && (run.status === "Blocked" || run.differenceCents !== 0);
  const reporter = role === "Financial Reporter";
  let step = 0,
    title = "Your mission: close the month with a report you can trust.",
    body =
      "Start as the Financial Reporter. The first run deliberately contains two problems: a spreadsheet unit error and an unsupported AI explanation. Your task is to find them, correct them, and obtain independent approval.",
    cta = "Start simulation",
    action = onRun;
  let roleNeeded: Role | undefined = reporter
    ? undefined
    : "Financial Reporter";
  if (
    !run &&
    !(
      state.faults.length === 2 &&
      state.faults.includes("unit") &&
      state.faults.includes("unsupported-claim")
    )
  ) {
    body = `Start as the Financial Reporter. Your next run has ${state.faults.length} active fault${state.faults.length === 1 ? "" : "s"}. Run the close to inspect the result, resolve any failures, and obtain independent approval. You can change the selected problems in Fault injection.`;
  }
  if (run) {
    if (pending) {
      step = 2;
      title = "Your changes are saved. Now test their effect.";
      body =
        "The figures and control results still belong to the previous run. Run the close again to calculate with your new fault and control settings. Previous evidence stays in the audit history.";
      cta = "Run with updated settings";
    } else if (run.status === "Approved") {
      step = 5;
      title = "Mission complete: the report has independent approval.";
      body =
        "You have completed the financial close. Export the report and its evidence, or compare control strategies to explore the balance between detection and review effort.";
      cta = "Explore the evidence";
      action = () => onNavigate("Audit & evidence");
      roleNeeded = undefined;
    } else if (run.status === "Submitted") {
      step = 4;
      title = "Hand over to an independent Financial Controller.";
      body =
        "The report has been submitted. The Controller must inspect the figures, supporting evidence, and commentary, then approve it or request a correction. The Reporter cannot approve their own work.";
      cta =
        page === "Report & approval"
          ? "Review the report below"
          : "Open the submitted report";
      action = () => {
        onNavigate("Report & approval");
        document
          .getElementById("review-decision")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      };
      roleNeeded =
        role === "Financial Controller" ? undefined : "Financial Controller";
    } else if (run.status === "Rejected") {
      step = 2;
      title = "A correction has been requested.";
      body = `Controller feedback: ${run.review?.note || "Review the evidence before preparing a new report."} Inspect the findings, make any needed changes, and execute a new run before resubmitting.`;
      cta =
        page === "Fault injection"
          ? "Prepare a new run"
          : "Review scenario settings";
      action =
        page === "Fault injection"
          ? onRun
          : () => onNavigate("Fault injection");
    } else if (blocked) {
      step = page === "Fault injection" ? 2 : 1;
      title = "The close found problems. Decide how to resolve them.";
      body =
        run.differenceCents !== 0
          ? `The report differs from the expected income by EUR ${(Math.abs(run.differenceCents) / 100).toLocaleString("en-IE")}. Inspect the source evidence, choose a documented corrective action in Investigation, and rerun the same fault conditions. Disabling a control does not fix a financial error.`
          : "A control blocked the draft. Inspect its failure evidence, then apply a corrective decision and rerun the same experiment. A blocked draft cannot be submitted for approval.";
      cta = "Investigate & resolve";
      action = () => onNavigate("Investigation");
      if (page === "Investigation") {
        cta = "Inspect findings below";
        action = () =>
          document
            .querySelector(".investigation-card")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        roleNeeded = undefined;
      }
      if (page !== "Investigation") roleNeeded = undefined;
    } else {
      step = 3;
      title = "The numbers reconcile. Prepare your handover.";
      body =
        run.maker === "Financial Reporter"
          ? "Review the financial figures and validated commentary, write a submission note, then submit the report. You will switch to the Controller for the final decision."
          : "This is a Technology & Data test run. Switch to Financial Reporter and prepare a new run under that role before submitting it for independent approval.";
      cta =
        run.maker === "Financial Reporter"
          ? "Review & submit the report"
          : "Prepare a Reporter run";
      action =
        run.maker === "Financial Reporter"
          ? () => {
              onNavigate("Report & approval");
              document
                .getElementById("review-decision")
                ?.scrollIntoView({ behavior: "smooth", block: "center" });
            }
          : onRun;
    }
  }
  const finalAction = roleNeeded ? () => onRole(roleNeeded) : action;
  return (
    <section
      className={`simulation-guide ${step === 5 ? "complete" : ""}`}
      aria-label="Simulation guide"
    >
      <div className="guide-top">
        <span className="eyebrow">
          <Compass size={15} /> YOUR SIMULATION GUIDE
        </span>
        <span className="guide-state">
          {step === 5 ? "Completed" : `Step ${Math.min(step + 1, 5)} of 5`}
          {run &&
            ` · ${state.runs.length} run${state.runs.length === 1 ? "" : "s"}`}
        </span>
      </div>
      <div className="guide-main">
        <div>
          <h2>{title}</h2>
          <p>{body}</p>
        </div>
        <div className="guide-action">
          <button disabled={busy} onClick={finalAction}>
            {!run && !roleNeeded ? <Play size={16} /> : null}
            {busy ? "Updating…" : roleNeeded ? `Switch to ${roleNeeded}` : cta}
            <ArrowRight size={16} />
          </button>
          <small>
            {roleNeeded
              ? "Switching roles keeps your scenario and results."
              : !run
                ? "Runs the data, calculations, and controls."
                : pending
                  ? "Results update only after execution."
                  : step === 5
                    ? "Approval and evidence are saved."
                    : "You make the decision; the controls check it."}
          </small>
        </div>
      </div>
      <ol className="guide-progress" aria-label="Simulation stages">
        {phases.map((name, i) => (
          <li
            key={name}
            className={
              step === 5
                ? "done"
                : i === step
                  ? "current"
                  : i < step
                    ? "done"
                    : ""
            }
            aria-current={i === step ? "step" : undefined}
          >
            <span>{i < step ? <Check size={12} /> : i + 1}</span>
            {name}
          </li>
        ))}
      </ol>
      <details className="guide-how">
        <summary>
          <Info size={14} /> How does this simulation work?
        </summary>
        <div className="guide-explainer">
          <div>
            <strong>1. Run, then inspect</strong>
            <p>
              Nothing runs automatically. “Start simulation” processes the
              synthetic sources and shows the financial result and failed
              controls. The initial blocked report is intentional.
            </p>
          </div>
          <div>
            <strong>2. Make a decision</strong>
            <p>
              In Investigation, inspect source evidence and save corrective
              decisions. Source faults remain injected, so the next run proves
              whether your repair worked. Technology & Data can also change
              optional controls; Benchmark compares your configuration with
              three reference strategies.
            </p>
          </div>
          <div>
            <strong>3. Complete the handover</strong>
            <p>
              Reporter prepares and submits. Controller approves or requests
              correction. CFO, Risk, and Auditor inspect and challenge. Changing
              roles never resets the bank.
            </p>
          </div>
        </div>
        <p className="guide-goal">
          <strong>Success:</strong> EUR 1,300,000 actual income, EUR 100,000
          budget variance, zero reconciliation difference, passed controls, and
          independent approval.
        </p>
      </details>
    </section>
  );
}
const decisions: Record<
  string,
  { title: string; body: string; role: Role; target?: string; action?: string }
> = {
  "Control studio": {
    title: "Your decision: which checks should run?",
    body: "Keep a check active to detect its fault, or disable an optional check to see what gets missed. “Every run” always checks; “Materiality” checks only when the financial difference reaches your threshold. Change settings, then rerun the close or open Benchmark to compare strategies.",
    role: "Technology & Data",
  },
  "Fault injection": {
    title: "Your decision: which problems should the next run contain?",
    body: "Checked means a failure is injected into the source or producer. Execute scenario opens a new results screen. Keep the conditions unchanged and use Investigation to repair the process; unchecking a fault changes the experiment instead. Saved corrections continue to apply until removed or reset.",
    role: "Financial Reporter",
  },
  "Transformation lab": {
    title: "Your decision: correct the unit conversion.",
    body: "Compare the source unit with the selected multiplier. Open Investigation to choose and justify a normalization rule as Technology & Data. Your decision changes the processing pipeline without removing the original fault. Then rerun and compare the resulting amount.",
    role: "Financial Reporter",
  },
  Benchmark: {
    title: "Your decision: how much oversight is appropriate?",
    body: "Compare faults detected and missed alongside modeled review effort. These comparisons use your currently selected faults and do not approve or alter your report. To test your own configuration, open Control studio as Technology & Data.",
    role: "Technology & Data",
    target: "Control studio",
    action: "Configure your own controls",
  },
};
export function DecisionHelp({
  page,
  role,
  busy,
  onRole,
  onNavigate,
}: {
  page: string;
  role: Role;
  busy: boolean;
  onRole: (role: Role) => void;
  onNavigate: (page: string) => void;
}) {
  const help = decisions[page];
  if (!help) return null;
  const allowed =
    page === "Benchmark" ||
    role === help.role ||
    (["Fault injection", "Transformation lab"].includes(page) &&
      role === "Technology & Data");
  return (
    <section className="decision-help" aria-label="Decision guidance">
      <div className="decision-icon">
        <Compass size={20} />
      </div>
      <div>
        <h3>{help.title}</h3>
        <p>{help.body}</p>
        {!allowed && (
          <button
            className="text-button"
            disabled={busy}
            onClick={() => onRole(help.role)}
          >
            Switch to {help.role} to make changes <ArrowRight size={14} />
          </button>
        )}
        {help.target && (
          <button
            className="text-button"
            onClick={() => onNavigate(help.target!)}
          >
            {help.action} <ArrowRight size={14} />
          </button>
        )}
      </div>
    </section>
  );
}

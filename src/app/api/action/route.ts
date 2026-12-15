import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  session,
  read,
  save,
  originGuard,
  errorResponse,
} from "@/server/store";
import {
  authorize,
  execute,
  approve,
  audit,
  initialState,
  validateControls,
  remediate,
} from "@/domain/engine";
import { pendingChanges } from "@/domain/simulation";
import { faults } from "@/domain/model";
import {
  ensureIfrs18State,
  initialIfrs18State,
  runIfrs18Transformation,
} from "@/domain/ifrs18/engine";

const control = z.object({
  id: z.string(),
  name: z.string().max(100),
  stage: z.string(),
  mechanism: z.enum(["Rule", "AI review", "Human"]),
  strategy: z.enum(["Every run", "Materiality"]),
  thresholdCents: z.number().int().min(0).max(1000000000),
  enabled: z.boolean(),
  mandatory: z.boolean(),
  minutes: z.number().min(0),
  version: z.number().int().positive(),
});

const ifrs18FaultEnum = z.enum([
  "generic-corporate-template",
  "inapplicable-subtotal",
  "equity-method-in-operating",
  "unverified-ai-mpm",
]);

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("run") }),
  z.object({
    action: z.literal("remediate"),
    fault: z.enum(faults),
    choice: z.enum(["1", "1000", "apply", "reset"]),
    note: z.string().trim().min(10).max(2000),
  }),
  z.object({
    action: z.literal("fault"),
    faults: z.array(z.enum(faults)).max(4),
  }),
  z.object({
    action: z.literal("configure"),
    controls: z.array(control).max(10),
  }),
  z.object({ action: z.literal("reset") }),
  z.object({
    action: z.enum(["submit", "approve", "reject"]),
    runId: z.string().uuid(),
    reviewChecks: z
      .array(z.enum(["reconciliation", "evidence", "commentary"]))
      .optional(),
    note: z.string().trim().min(5).max(2000),
  }),
  z.object({
    action: z.literal("ifrs18-update"),
    financingMainBusiness: z.boolean().optional(),
    investingMainBusiness: z
      .enum(["unresolved", "treasury-operating", "investing"])
      .optional(),
    nonCustomerFundingPolicy: z
      .enum(["all-operating", "subordinated-in-financing"])
      .optional(),
    leaseInterestTreatment: z
      .enum(["financing-disaggregated", "aggregated-in-other-interest"])
      .optional(),
    injectedFaults: z.array(ifrs18FaultEnum).max(4).optional(),
    rationale: z.string().trim().max(1000).optional(),
  }),
  z.object({ action: z.literal("ifrs18-run") }),
  z.object({ action: z.literal("ifrs18-reset") }),
  z.object({
    action: z.enum(["ifrs18-submit", "ifrs18-approve", "ifrs18-reject"]),
    runId: z.string().uuid(),
    reviewChecks: z
      .array(z.enum(["reconciliation", "judgements", "disclosures"]))
      .optional(),
    note: z.string().trim().min(5).max(2000),
  }),
  z.object({
    action: z.literal("governance-note"),
    scope: z.enum([
      "Monthly Close",
      "IFRS 18 Transition",
      "AI & Control Governance",
    ]),
    summary: z.string().trim().min(8).max(500),
    recommendation: z.string().trim().min(8).max(1500),
  }),
]);

export async function POST(request: Request) {
  try {
    originGuard(request);
    const input = schema.parse(await request.json());
    const s = await session();
    authorize(s.role, input.action);
    const snapshot = await read(s.id);
    let state = snapshot.state;
    const actor = s.role;
    const run = state.runs.at(-1);

    if (input.action === "run") state.runs.push(execute(state, actor));
    if (input.action === "remediate")
      remediate(state, s.role, input.fault, input.choice);
    if (["submit", "approve", "reject"].includes(input.action)) {
      if (!("runId" in input) || !run || input.runId !== run.id)
        throw new Error(
          "The report changed. Refresh and review the latest run.",
        );
      if (pendingChanges(state))
        throw new Error(
          "Settings changed since this run. Execute and review a new run before making a report decision.",
        );
    }
    if (input.action === "fault") {
      state.faults = [...new Set(input.faults)];
    }
    if (input.action === "configure") {
      validateControls(input.controls);
      state.controls = input.controls;
    }
    if (input.action === "reset") {
      const events = state.events;
      const revision = state.revision;
      const ifrs18 = state.ifrs18;
      const governanceNotes = state.governanceNotes;
      const journey = state.journey;
      state = initialState(s.id);
      state.events = events;
      state.revision = revision;
      if (ifrs18) state.ifrs18 = ifrs18;
      if (governanceNotes) state.governanceNotes = governanceNotes;
      if (journey) state.journey = journey;
    }
    if (input.action === "submit") {
      if (!run || run.status !== "Ready for review")
        throw new Error("Execute a clean report before submission");
      if (run.maker !== actor)
        throw new Error("Only the report maker can submit");
      if (run.differenceCents !== 0)
        throw new Error("Financial difference must be resolved");
      run.status = "Submitted";
    }
    if (input.action === "approve") {
      if (new Set(input.reviewChecks).size !== 3)
        throw new Error(
          "Review the reconciliation, evidence and commentary before approval",
        );
      if (!run) throw new Error("No report to approve");
      approve(run, actor, s.role, input.note);
    }
    if (input.action === "reject") {
      if (!run || run.status !== "Submitted")
        throw new Error("No submitted report to reject");
      run.status = "Rejected";
      run.review = { actor, note: input.note, at: new Date().toISOString() };
    }

    // IFRS 18 Transition Lab handlers
    if (
      [
        "ifrs18-update",
        "ifrs18-run",
        "ifrs18-reset",
        "ifrs18-submit",
        "ifrs18-approve",
        "ifrs18-reject",
      ].includes(input.action)
    ) {
      const ifrs18 = ensureIfrs18State(state.ifrs18);
      if (input.action === "ifrs18-update") {
        if (input.financingMainBusiness !== undefined)
          ifrs18.assumptions.financingMainBusiness =
            input.financingMainBusiness;
        if (input.investingMainBusiness !== undefined)
          ifrs18.assumptions.investingMainBusiness =
            input.investingMainBusiness;
        if (input.nonCustomerFundingPolicy !== undefined)
          ifrs18.assumptions.nonCustomerFundingPolicy =
            input.nonCustomerFundingPolicy;
        if (input.leaseInterestTreatment !== undefined)
          ifrs18.assumptions.leaseInterestTreatment =
            input.leaseInterestTreatment;
        if (input.injectedFaults !== undefined)
          ifrs18.assumptions.injectedFaults = [
            ...new Set(input.injectedFaults),
          ];
        ifrs18.latestRun = runIfrs18Transformation(ifrs18.assumptions, actor);
        ifrs18.history.push({
          at: new Date().toISOString(),
          actor,
          action: "Updated IFRS 18 assumptions",
          detail:
            input.rationale ||
            `Investing SMBA=${ifrs18.assumptions.investingMainBusiness}, Funding=${ifrs18.assumptions.nonCustomerFundingPolicy}, Faults=${ifrs18.assumptions.injectedFaults.join(",") || "none"}`,
        });
      }
      if (input.action === "ifrs18-run") {
        ifrs18.latestRun = runIfrs18Transformation(ifrs18.assumptions, actor);
        ifrs18.history.push({
          at: new Date().toISOString(),
          actor,
          action: "Executed IFRS 18 transformation",
          detail: `Run ${ifrs18.latestRun.id.slice(0, 8)} · Operating profit EUR ${ifrs18.latestRun.operatingProfit2025}m`,
        });
      }
      if (input.action === "ifrs18-reset") {
        const fresh = initialIfrs18State();
        fresh.latestRun = runIfrs18Transformation(fresh.assumptions, actor);
        fresh.history = [
          ...ifrs18.history,
          {
            at: new Date().toISOString(),
            actor,
            action: "Reset IFRS 18 scenario",
            detail: "Restored baseline ING Bank N.V. 2025 assumptions.",
          },
        ];
        state.ifrs18 = fresh;
      } else {
        const snap = ifrs18.latestRun;
        if (input.action === "ifrs18-submit") {
          if (!snap || input.runId !== snap.id)
            throw new Error("IFRS 18 snapshot changed. Refresh and review.");
          if (!snap.reconciliation.passed)
            throw new Error(
              "Resolve all failed IFRS 18 controls and reconciliation checks before submitting.",
            );
          if (snap.assumptions.investingMainBusiness === "unresolved")
            throw new Error(
              "Resolve the Investing SMBA judgement in Accounting Judgements before submitting.",
            );
          snap.approvalStatus = "Submitted for Controller review";
          ifrs18.history.push({
            at: new Date().toISOString(),
            actor,
            action: "Submitted illustrative IFRS 18 presentation",
            detail: input.note,
          });
        }
        if (input.action === "ifrs18-approve") {
          if (!snap || input.runId !== snap.id)
            throw new Error("IFRS 18 snapshot changed. Refresh and review.");
          if (snap.actor === actor)
            throw new Error("Maker cannot approve their own IFRS 18 treatment");
          if (snap.approvalStatus !== "Submitted for Controller review")
            throw new Error(
              "Illustrative IFRS 18 presentation must be submitted before Controller review",
            );
          if (!snap.reconciliation.passed)
            throw new Error("Reconciliation failures prevent approval");
          if (new Set(input.reviewChecks).size !== 3)
            throw new Error(
              "Confirm reconciliation, judgements, and disclosures before approval",
            );
          snap.approvalStatus = "Illustrative Treatment Approved";
          snap.review = {
            actor,
            note: input.note,
            at: new Date().toISOString(),
          };
          const ctl = snap.controlOutcomes.find(
            (c) => c.id === "ctl-ifrs18-controller",
          );
          if (ctl) {
            ctl.status = "Passed";
            ctl.evidence = `Illustrative treatment reviewed by ${actor}: ${input.note}`;
          }
          ifrs18.history.push({
            at: new Date().toISOString(),
            actor,
            action: "Approved illustrative IFRS 18 treatment",
            detail: input.note,
          });
        }
        if (input.action === "ifrs18-reject") {
          if (!snap || input.runId !== snap.id)
            throw new Error("IFRS 18 snapshot changed. Refresh and review.");
          if (snap.approvalStatus !== "Submitted for Controller review")
            throw new Error("No submitted IFRS 18 presentation to reject");
          snap.approvalStatus = "Correction requested";
          snap.review = {
            actor,
            note: input.note,
            at: new Date().toISOString(),
          };
          ifrs18.history.push({
            at: new Date().toISOString(),
            actor,
            action: "Requested correction on IFRS 18 presentation",
            detail: input.note,
          });
        }
        state.ifrs18 = ifrs18;
      }
    }

    if (input.action === "governance-note") {
      state.governanceNotes = state.governanceNotes ?? [];
      const category =
        s.role === "Chief Financial Officer"
          ? "Executive Directive"
          : s.role === "Risk & Compliance"
            ? "Risk Challenge"
            : "Independent Audit Observation";
      state.governanceNotes.push({
        id: randomUUID(),
        at: new Date().toISOString(),
        actor: s.role,
        scope: input.scope,
        category,
        summary: input.summary,
        recommendation: input.recommendation,
      });
    }

    audit(
      state,
      actor,
      input.action,
      JSON.stringify(
        input.action === "run"
          ? {
              ...input,
              runId: state.runs.at(-1)?.id,
              status: state.runs.at(-1)?.status,
              actualCents: state.runs.at(-1)?.actualCents,
              differenceCents: state.runs.at(-1)?.differenceCents,
            }
          : input,
      ),
    );
    await save(state, snapshot.serialized);
    return Response.json({ ok: true, runId: state.runs.at(-1)?.id });
  } catch (e) {
    return errorResponse(e);
  }
}

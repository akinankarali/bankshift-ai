import writeExcelFile from "write-excel-file/node";
import { session, read, errorResponse } from "@/server/store";
import { scenarioEntries, adjustment, definition } from "@/domain/data";
import { verifyAudit } from "@/domain/engine";
import {
  IFRS18_RULES_REGISTRY,
  ING_2025_PL_LINES,
  ING_BANK_2025_META,
  MANDATORY_DISCLOSURES,
} from "@/domain/ifrs18/data";
import { ensureIfrs18State } from "@/domain/ifrs18/engine";

export async function GET(request: Request) {
  try {
    const s = await session();
    const { state } = await read(s.id);
    const url = new URL(request.url);
    const scope = url.searchParams.get("scope") || "close";
    const format = url.searchParams.get("format") || "json";

    if (scope === "ifrs18") {
      const ifrs18 = ensureIfrs18State(state.ifrs18);
      const snap = ifrs18.latestRun!;
      if (format === "csv") {
        const csv = [
          `# ${MANDATORY_DISCLOSURES.persistentLabel}`,
          `# Source: ${ING_BANK_2025_META.entity} Annual Report 2025 (${ING_BANK_2025_META.sourceUrl})`,
          `# Approval status: ${snap.approvalStatus}`,
          "lineId,originalLabel,original2025_EURm,proposedCategory,proposedLabel,proposed2025_EURm,decisionStatus,ruleIds,sourcePage",
          ...snap.transformedLines.map((l) =>
            [
              l.lineId,
              `"${l.originalLabel.replace(/"/g, '""')}"`,
              l.originalAmount2025,
              l.proposedCategory,
              `"${l.proposedLabel.replace(/"/g, '""')}"`,
              l.proposedAmount2025,
              `"${l.decisionStatus}"`,
              `"${l.ruleIds.join("; ")}"`,
              l.sourcePage,
            ].join(","),
          ),
        ].join("\n");
        return new Response(csv, {
          headers: {
            "Content-Type": "text/csv",
            "Content-Disposition":
              'attachment; filename="ing-bank-2025-ifrs18-illustrative.csv"',
          },
        });
      }

      if (format === "xlsx") {
        const asCells = (values: (string | number | boolean)[]) =>
          values.map((value) => ({ value }));
        const sheets = [
          {
            sheet: "Disclaimers & Meta",
            data: [
              asCells([MANDATORY_DISCLOSURES.persistentLabel]),
              asCells([MANDATORY_DISCLOSURES.banner]),
              asCells([MANDATORY_DISCLOSURES.notOfficial]),
              asCells([MANDATORY_DISCLOSURES.independenceNotice]),
              asCells(["Reporting Entity", ING_BANK_2025_META.entity]),
              asCells(["Reporting Period", ING_BANK_2025_META.reportingPeriod]),
              asCells(["Currency & Unit", ING_BANK_2025_META.unit]),
              asCells(["Published Date", ING_BANK_2025_META.publishedDate]),
              asCells(["Approval Status", snap.approvalStatus]),
              asCells(["Assumptions", JSON.stringify(snap.assumptions)]),
              asCells(["Unresolved Items", snap.unresolvedItems.join(" | ")]),
            ],
          },
          {
            sheet: "Original ING 2025 P&L",
            data: [
              asCells([
                "ID",
                "Line Item",
                "2025 (EURm)",
                "2024 (EURm)",
                "Page",
                "Note",
                "Verification",
              ]),
              ...ING_2025_PL_LINES.map((r) =>
                asCells([
                  r.id,
                  r.label,
                  r.amount2025,
                  r.amount2024,
                  r.page,
                  r.noteRef,
                  r.extractionStatus,
                ]),
              ),
            ],
          },
          {
            sheet: "Illustrative IFRS 18 P&L",
            data: [
              asCells([MANDATORY_DISCLOSURES.persistentLabel]),
              asCells([
                "Category",
                "Proposed Line Item",
                "2025 (EURm)",
                "Original (EURm)",
                "Change Type",
                "Decision Status",
                "Rule IDs",
              ]),
              ...snap.transformedLines.map((l) =>
                asCells([
                  l.proposedCategory,
                  l.proposedLabel,
                  l.proposedAmount2025,
                  l.originalAmount2025,
                  l.changeType,
                  l.decisionStatus,
                  l.ruleIds.join(", "),
                ]),
              ),
              asCells([
                "Subtotal",
                "Operating profit",
                snap.operatingProfit2025 ?? 0,
                0,
                "New category / subtotal",
                "Mandatory requirement",
                "IFRS18-SUB-69-74",
              ]),
              asCells([
                "Subtotal",
                "Result before tax (preserved)",
                snap.resultBeforeTax2025,
                9012,
                "Unchanged",
                "Mandatory requirement",
                "IFRS18-CAT-47",
              ]),
              asCells([
                "Subtotal",
                "Net result (preserved)",
                snap.netResult2025,
                6501,
                "Unchanged",
                "Mandatory requirement",
                "IFRS18-CAT-47",
              ]),
            ],
          },
          {
            sheet: "Explanations & Rules",
            data: [
              asCells([
                "Line ID",
                "What Changed",
                "Why Changed",
                "SQL / Logic",
                "Warnings",
              ]),
              ...snap.transformedLines.map((l) =>
                asCells([
                  l.lineId,
                  l.whatChanged,
                  l.whyChanged,
                  l.technicalImplementation.sqlExample,
                  l.warnings.map((w) => `${w.code}: ${w.detail}`).join(" | "),
                ]),
              ),
            ],
          },
          {
            sheet: "MPMs & Cash Flow",
            data: [
              asCells([
                "MPM Candidate",
                "Reported Value",
                "Qualifies?",
                "Classification",
                "Tax/NCI Gap",
              ]),
              ...snap.mpms.map((m) =>
                asCells([
                  m.name,
                  m.reportedValue,
                  m.qualifiesAsMpm,
                  m.classification,
                  m.taxAndNciStatus,
                ]),
              ),
            ],
          },
          {
            sheet: "Reconciliation & Controls",
            data: [
              asCells(["Reconciliation Passed", snap.reconciliation.passed]),
              asCells([
                "Original Result Before Tax (EURm)",
                snap.reconciliation.originalResultBeforeTax,
              ]),
              asCells([
                "Transformed Result Before Tax (EURm)",
                snap.reconciliation.transformedResultBeforeTax,
              ]),
              asCells([
                "Note 1.2 Rounding Variance (EURm)",
                snap.reconciliation.roundingVarianceExplained,
              ]),
              asCells([
                "Unexplained Difference (EURm)",
                snap.reconciliation.unexplainedDifference,
              ]),
              ...snap.controlOutcomes.map((c) =>
                asCells([c.name, c.mechanism, c.status, c.evidence]),
              ),
            ],
          },
        ];
        const buffer = await writeExcelFile(sheets).toBuffer();
        return new Response(new Uint8Array(buffer), {
          headers: {
            "Content-Type":
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "Content-Disposition":
              'attachment; filename="ing-bank-2025-ifrs18-illustrative.xlsx"',
          },
        });
      }

      if (format === "md") {
        const md = `# Illustrative IFRS 18 Transition Report — ${ING_BANK_2025_META.entity} (2025 Baseline)

> **${MANDATORY_DISCLOSURES.persistentLabel}**
> ${MANDATORY_DISCLOSURES.banner}
> ${MANDATORY_DISCLOSURES.notOfficial}
> ${MANDATORY_DISCLOSURES.independenceNotice}

## Metadata & Status
- **Entity:** ${ING_BANK_2025_META.entity} (${ING_BANK_2025_META.registration})
- **Reporting Period:** ${ING_BANK_2025_META.reportingPeriod}
- **Approval Status:** ${snap.approvalStatus}
- **Snapshot ID:** ${snap.id} (${snap.at})

## Documented Assumptions
\`\`\`json
${JSON.stringify(snap.assumptions, null, 2)}
\`\`\`

## Key Illustrative Subtotals (EUR million)
- Operating profit (IFRS 18.69): **${snap.operatingProfit2025}**
- Investing category result: **${snap.investingResult2025}**
- Financing category result: **${snap.financingResult2025}**
- Profit before financing and income taxes: **${snap.presentsProfitBeforeFinancingAndTax ? snap.profitBeforeFinancingAndTax2025 : "Omitted under IFRS 18.73–74 bank exception"}**
- Result before tax (preserved): **${snap.resultBeforeTax2025}** (vs published 9,012)
- Net result (preserved): **${snap.netResult2025}** (vs published 6,501)

## Unresolved Items & Limitations
${snap.unresolvedItems.map((u) => `- ${u}`).join("\n")}

## Verified IFRS 18 Rule Versions Used
${IFRS18_RULES_REGISTRY.map((r) => `- **${r.ruleId}** (${r.standard}, ${r.paragraph}, v${r.version})`).join("\n")}
`;
        return new Response(md, {
          headers: {
            "Content-Type": "text/markdown",
            "Content-Disposition":
              'attachment; filename="ing-bank-2025-ifrs18-blueprint.md"',
          },
        });
      }

      return Response.json(
        {
          disclaimer: MANDATORY_DISCLOSURES,
          meta: ING_BANK_2025_META,
          snapshot: snap,
          rules: IFRS18_RULES_REGISTRY,
          history: ifrs18.history,
          auditValid: verifyAudit(state.events),
        },
        {
          headers: {
            "Content-Disposition":
              'attachment; filename="ing-bank-2025-ifrs18-evidence.json"',
          },
        },
      );
    }

    const reportRun = state.runs.at(-1);
    // Workbook sources must match the exported report, not unexecuted settings.
    const sourceScenario = format === "xlsx" && reportRun ? reportRun : state;
    const rows = scenarioEntries(
      sourceScenario.seed ?? state.seed,
      sourceScenario.faults.includes("duplicate"),
    );
    if (format === "csv") {
      const csv = [
        "id,journal,account,amountCents,currency,period,entity,source",
        ...rows.map((r) =>
          [
            r.id,
            r.journal,
            r.account,
            r.amountCents,
            r.currency,
            r.period,
            r.entity,
            r.source,
          ].join(","),
        ),
      ].join("\n");
      return new Response(csv, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": 'attachment; filename="meridian-ledger.csv"',
        },
      });
    }
    if (format === "xlsx") {
      const asCells = (values: (string | number | boolean)[]) =>
        values.map((value) => ({ value }));
      const sheets = [
        {
          sheet: "Legacy ledger",
          data: [
            asCells(Object.keys(rows[0])),
            ...rows.map((r) => asCells(Object.values(r))),
          ],
        },
        {
          sheet: "Adjustments",
          data: [
            asCells(Object.keys(adjustment)),
            asCells(Object.values(adjustment)),
          ],
        },
        {
          sheet: "Read me",
          data: [
            asCells(["Static synthetic export. No live Excel connection."]),
            asCells([
              reportRun
                ? `Report snapshot: ${reportRun.id}. Source rows match that run; pending settings are excluded.`
                : "No report run exists. Source conditions only.",
            ]),
            asCells([
              "Adjustment is 50 EUR thousands. Approved source record.",
            ]),
          ],
        },
      ];
      const run = state.runs.at(-1);
      if (run)
        sheets.push({
          sheet: "Report",
          data: [
            asCells(["Status", run.status]),
            asCells(["Actual EUR", run.actualCents / 100]),
            asCells(["Budget EUR", 1200000]),
            asCells(["Variance EUR", run.varianceCents / 100]),
            asCells(["Commentary", run.commentary]),
          ],
        });
      if (run?.execution)
        sheets.push({
          sheet: "Execution evidence",
          data: [
            asCells(["Run ID", run.id]),
            asCells(["Raw source rows", run.execution.sourceRecordCount]),
            asCells(["Processed rows", run.execution.processedRecordCount]),
            asCells([
              "Quarantined duplicate IDs",
              run.execution.quarantinedIds.join(", "),
            ]),
            asCells([
              "Adjustment multiplier",
              run.execution.adjustment.multiplier,
            ]),
            asCells([
              "Normalized adjustment EUR",
              run.execution.adjustment.normalizedCents / 100,
            ]),
            asCells([
              "Attached evidence reference",
              run.execution.adjustment.sourceRef ?? "MISSING",
            ]),
            asCells(["Corrective decisions", JSON.stringify(run.repairs)]),
          ],
        });
      const buffer = await writeExcelFile(sheets).toBuffer();
      return new Response(new Uint8Array(buffer), {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": 'attachment; filename="meridian-close.xlsx"',
        },
      });
    }
    if (format === "md") {
      return new Response(
        `# Meridian Bank implementation blueprint\n\nFictional, synthetic demonstration. Not production approval.\n\n## Implemented evidence\nSeed: ${state.seed}. Runs: ${state.runs.length}. Audit hash chain valid: ${verifyAudit(state.events)}.\n\n## Architecture\nNext.js modular monolith; deterministic cents-based financial engine; local session-isolated JSON storage; offline AI provider.\n\n## Control matrix\n${state.controls.map((c) => `- ${c.name}: ${c.enabled ? "enabled" : "disabled"}; ${c.mechanism}; ${c.strategy}`).join("\n")}\n\n## Saved corrective decisions\n${JSON.stringify(state.repairs ?? {}, null, 2)}\n\n## Latest execution\n${state.runs.at(-1) ? JSON.stringify({ id: state.runs.at(-1)?.id, status: state.runs.at(-1)?.status, actualCents: state.runs.at(-1)?.actualCents, remainingFaults: state.runs.at(-1)?.remainingFaults, benchmark: state.runs.at(-1)?.benchmark }, null, 2) : "No execution yet."}\n\n## Assumptions\nHuman effort is modeled at EUR 85/hour. No measured productivity claim.\n\n## Recommendations\nValidate sources, map accounts, run a controlled pilot, reconcile parallel outputs, obtain independent approval, then stage rollout. Retain the legacy process for rollback.\n\n## Unresolved requirements\nEnterprise SSO, persistent database migrations, external audit storage, live AI evaluation, legal mapping validation, multi-period and multi-currency reporting.\n`,
        {
          headers: {
            "Content-Type": "text/markdown",
            "Content-Disposition":
              'attachment; filename="bankshift-blueprint.md"',
          },
        },
      );
    }
    return Response.json(
      {
        label: "Synthetic evidence package",
        state,
        definition,
        adjustment,
        auditValid: verifyAudit(state.events),
      },
      {
        headers: {
          "Content-Disposition":
            'attachment; filename="bankshift-evidence.json"',
        },
      },
    );
  } catch (e) {
    return errorResponse(e);
  }
}

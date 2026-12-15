import writeExcelFile from "write-excel-file/node";
import { session, read, errorResponse } from "@/server/store";
import { generateLedger, definition } from "@/domain/data";
export async function GET(request: Request) {
  try {
    const s = await session();
    const j = (await read(s.id)).state.journey;
    if (!j?.sources)
      return Response.json(
        { error: "Collect the source pack first" },
        { status: 409 },
      );
    const format = new URL(request.url).searchParams.get("format") ?? "json";
    if (format === "xlsx") {
      const cells = (v: (string | number)[]) => v.map((value) => ({ value }));
      const rows = generateLedger(j.sources.seed);
      const sheets = [
        {
          sheet: "Read me",
          data: [
            cells(["Meridian Bank — fictional synthetic learning experiment"]),
            cells([
              "Static workbook export; no embedded live Excel connection.",
            ]),
            cells([`Journey ${j.id}; source snapshot seed ${j.sources.seed}.`]),
          ],
        },
        {
          sheet: "Source ledger",
          data: [
            cells(["ID", "Account", "Amount cents", "Period", "Source"]),
            ...rows.map((r) =>
              cells([r.id, r.account, r.amountCents, r.period, r.source]),
            ),
          ],
        },
        {
          sheet: "Approved adjustment",
          data: [
            cells(["Source ID", "Amount", "Units", "Evidence"]),
            cells([
              "ADJ-001",
              50,
              "EUR thousands",
              "adjustments-nov-2026.xlsx#Sheet1!B2",
            ]),
          ],
        },
        {
          sheet: "Budget",
          data: [
            cells(["Metric", "Budget EUR"]),
            cells(["Interest income", 1200000]),
          ],
        },
      ];
      if (j.modern)
        sheets.push({
          sheet: "Connected report snapshot",
          data: [
            cells([
              "Metric",
              "Actual EUR",
              "Budget EUR",
              "Variance EUR",
              "Definition",
            ]),
            cells([
              "Interest income",
              j.modern.actualCents / 100,
              j.modern.budgetCents / 100,
              j.modern.varianceCents / 100,
              definition.version,
            ]),
          ],
        });
      if (j.finalRun)
        sheets.push({
          sheet: "Reviewed report",
          data: [
            cells(["Run", "Status", "Actual EUR", "Reviewer"]),
            cells([
              j.finalRun.id,
              j.finalRun.status,
              j.finalRun.actualCents / 100,
              j.finalRun.review?.actor ?? "Pending",
            ]),
          ],
        });
      if (j.manual)
        sheets.push({
          sheet: "Manual baseline",
          data: [
            cells([
              "Entered adjustment EUR",
              j.manual.enteredAdjustmentCents / 100,
            ]),
            cells(["Manual actual EUR", j.manual.actualCents / 100]),
            cells([
              "Observed task milliseconds (includes idle)",
              j.manual.elapsedMs,
            ]),
          ],
        });
      if (j.comparison)
        sheets.push({
          sheet: "Modeled value comparison",
          data: [
            cells(["Assumption / result", "Value"]),
            ...Object.entries(j.comparison).map(([key, value]) =>
              cells([key, value ?? "No positive payback"]),
            ),
            cells([
              "Limitation",
              "Illustrative labor and cost assumptions for one close per month. Not measured bank productivity.",
            ]),
          ],
        });
      const buffer = await writeExcelFile(sheets).toBuffer();
      return new Response(new Uint8Array(buffer), {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition":
            'attachment; filename="bankshift-transformation.xlsx"',
        },
      });
    }
    if (format === "md")
      return new Response(
        `# From Excel to AI — learning evidence\n\nFictional Meridian Bank. Isolated guided experiment ${j.id}. Simulated colleagues are not real human approvals.\n\n${j.receipts.map((r) => `## ${r.step}. ${r.title}\n${r.detail}`).join("\n\n")}\n\n## Cost assumptions and results\n${JSON.stringify(j.comparison ?? {}, null, 2)}\n\nSoftware milliseconds are not bank close duration. Observed task time includes idle time. Labor, implementation and recurring costs are assumptions. Static exports are not connected Excel workbooks. Live external AI and enterprise identity are not implemented in this journey.\n`,
        {
          headers: {
            "Content-Type": "text/markdown",
            "Content-Disposition":
              'attachment; filename="bankshift-transformation.md"',
          },
        },
      );
    return Response.json(
      {
        label: "Guided transformation evidence — synthetic",
        journey: j,
        definition,
      },
      {
        headers: {
          "Content-Disposition":
            'attachment; filename="bankshift-transformation.json"',
        },
      },
    );
  } catch (e) {
    return errorResponse(e);
  }
}

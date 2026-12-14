import { test, expect, type Page } from "@playwright/test";
import { writeFileSync } from "node:fs";
async function switchRole(page: Page, name: string) {
  await page.getByRole("button", { name: /^Workspace role:/ }).click();
  await page.getByRole("option", { name, exact: true }).click();
  await expect(
    page.getByRole("button", { name: /^Workspace role:/ }),
  ).toHaveAccessibleName(`Workspace role: ${name}`);
}
async function navigate(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).first().click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
}
async function saveRepair(
  page: Page,
  name: string,
  note: string,
  multiplier?: string,
) {
  const region = page.getByRole("region", { name, exact: true });
  if (multiplier)
    await region
      .getByRole("radio", { name: new RegExp(`Multiply by ${multiplier}`) })
      .check();
  await region.getByLabel("Decision justification").fill(note);
  await region
    .getByRole("button", { name: "Save corrective decision", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Corrective decision recorded",
  );
  await expect(region.getByLabel("Decision justification")).toHaveValue("");
}

test("Execute scenario opens visible results; a repeat explains identical deterministic output", async ({
  page,
}) => {
  await page.goto("/workbench");
  await navigate(page, "Fault injection");
  await page.getByRole("checkbox").nth(0).uncheck();
  await expect(page.getByRole("checkbox").nth(0)).not.toBeChecked();
  await page.getByRole("checkbox").nth(1).check();
  await expect(page.getByRole("checkbox").nth(1)).toBeChecked();
  await page.getByRole("checkbox").nth(2).check();
  await expect(page.getByRole("checkbox").nth(2)).toBeChecked();
  await page
    .getByRole("button", { name: "Execute scenario", exact: true })
    .scrollIntoViewIfNeeded();
  await page
    .getByRole("button", { name: "Execute scenario", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Run results", exact: true }),
  ).toBeInViewport();
  await expect(
    page.getByRole("region", { name: "Execution result" }),
  ).toContainText("The close ran. This report is blocked.");
  let state = (await (await page.request.get("/api/state")).json()).state;
  expect(state.runs).toHaveLength(1);
  expect(state.runs[0].remainingFaults).toHaveLength(3);
  const first = state.runs[0].id;
  await page
    .getByRole("button", {
      name: "Run again with current settings",
      exact: true,
    })
    .click();
  await expect(
    page.getByText("Same inputs, same financial result.", { exact: true }),
  ).toBeInViewport();
  state = (await (await page.request.get("/api/state")).json()).state;
  expect(state.runs).toHaveLength(2);
  expect(state.runs[1].id).not.toBe(first);
  expect(state.runs[1].actualCents).toBe(state.runs[0].actualCents);
  await page.screenshot({
    path: "/tmp/bankshift-run-results.png",
    fullPage: true,
  });
});

test("real repairs preserve faults, compare executions, submit, and enforce independent review", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/workbench");
  await expect(
    page.getByRole("heading", { name: "Command center", exact: true }),
  ).toBeVisible();
  await page.request.post("/api/action", {
    data: {
      action: "fault",
      faults: ["unit", "duplicate", "missing-evidence", "unsupported-claim"],
    },
  });
  await page.reload();
  await page
    .getByRole("button", { name: "Start simulation", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Investigate & resolve", exact: true })
    .click();
  await switchRole(page, "Technology & Data");
  await saveRepair(
    page,
    "Incorrect unit conversion",
    "The approved spreadsheet explicitly uses EUR thousands.",
    "1,000",
  );
  await saveRepair(
    page,
    "Duplicate ledger transaction",
    "Source ID GL-1-C repeats; quarantine its second occurrence.",
  );
  await switchRole(page, "Financial Reporter");
  await saveRepair(
    page,
    "Missing adjustment evidence",
    "Reattach the approved archived adjustment at Sheet1 B2.",
  );
  await saveRepair(
    page,
    "Unsupported AI explanation",
    "No loan-volume evidence exists; use only the reconciled figures.",
  );
  await page.screenshot({
    path: "/tmp/bankshift-investigation.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Execute with saved decisions", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Execution result" }),
  ).toContainText("The close ran. The report is ready for review.");
  let payload = await (await page.request.get("/api/state")).json();
  const run = payload.state.runs.at(-1);
  expect(payload.state.faults).toHaveLength(4);
  expect(run.actualCents).toBe(130000000);
  expect(run.execution.processedRecordCount).toBe(10000);
  expect(run.execution.sourceRecordCount).toBe(10001);
  expect(run.remainingFaults).toHaveLength(0);
  await page
    .getByRole("button", { name: "Open report & approval", exact: true })
    .click();
  await page
    .getByLabel("Review / submission note")
    .fill(
      "Reconciled the repaired ledger and reviewed the source-supported commentary.",
    );
  await page
    .getByRole("button", { name: "Submit for approval", exact: true })
    .click();
  await expect(page.getByText("Submitted", { exact: true })).toBeVisible();
  await switchRole(page, "Financial Controller");
  await expect(
    page.getByRole("button", { name: "Approve report", exact: true }),
  ).toBeDisabled();
  const missingReview = await page.request.post("/api/action", {
    data: {
      action: "approve",
      runId: run.id,
      note: "Reviewed but not acknowledged.",
    },
  });
  expect(missingReview.status()).toBe(400);
  await page
    .getByLabel("Review / submission note")
    .fill(
      "Independently checked source references, reconciliation, and the final commentary.",
    );
  for (const c of await page.locator(".review-checklist input").all())
    await c.check();
  await page
    .getByRole("button", { name: "Approve report", exact: true })
    .click();
  await expect(page.getByText("Approved", { exact: true })).toBeVisible();
  const metrics = await page.request.get("/api/metrics");
  expect((await metrics.json()).actualEUR).toBe(1300000);
  const workbook = await page.request.get("/api/export?format=xlsx");
  expect(workbook.ok()).toBe(true);
  writeFileSync("/tmp/bankshift-verified.xlsx", await workbook.body());
  await switchRole(page, "Auditor");
  const forbidden = await page.request.post("/api/action", {
    data: {
      action: "remediate",
      fault: "unit",
      choice: "1",
      note: "Attempt unauthorized rule modification.",
    },
  });
  expect(forbidden.status()).toBe(403);
  await navigate(page, "Audit & evidence");
  await expect(page.getByText("Hash chain verified")).toBeVisible();
  expect(errors).toEqual([]);
});

test("wrong corrective decision fails; changed settings cannot approve an outdated report", async ({
  page,
}) => {
  await page.goto("/workbench");
  await expect(
    page.getByRole("heading", { name: "Command center", exact: true }),
  ).toBeVisible();
  await switchRole(page, "Technology & Data");
  await page.request.post("/api/action", {
    data: {
      action: "remediate",
      fault: "unit",
      choice: "1",
      note: "Deliberately testing an incorrect multiplier.",
    },
  });
  await page.request.post("/api/action", { data: { action: "run" } });
  let state = (await (await page.request.get("/api/state")).json()).state;
  expect(state.runs.at(-1).status).toBe("Blocked");
  expect(state.runs.at(-1).actualCents).toBe(125005000);
  await page.request.post("/api/action", {
    data: {
      action: "remediate",
      fault: "unit",
      choice: "1000",
      note: "Correct the rule to match EUR thousands.",
    },
  });
  await switchRole(page, "Financial Reporter");
  await page.request.post("/api/action", {
    data: {
      action: "remediate",
      fault: "unsupported-claim",
      choice: "apply",
      note: "Replace unsupported causal commentary.",
    },
  });
  await page.request.post("/api/action", { data: { action: "run" } });
  state = (await (await page.request.get("/api/state")).json()).state;
  const run = state.runs.at(-1);
  expect(
    (
      await page.request.post("/api/action", {
        data: {
          action: "submit",
          runId: run.id,
          note: "Report checked and ready for review.",
        },
      })
    ).ok(),
  ).toBe(true);
  await page.request.post("/api/action", {
    data: { action: "fault", faults: ["duplicate"] },
  });
  await switchRole(page, "Financial Controller");
  const stale = await page.request.post("/api/action", {
    data: {
      action: "approve",
      runId: run.id,
      note: "Attempt to approve outdated inputs.",
      reviewChecks: ["reconciliation", "evidence", "commentary"],
    },
  });
  expect(stale.status()).toBe(400);
  expect((await stale.json()).error).toContain("Settings changed");
});

test("custom benchmark reflects controls and separates detection from financial correction", async ({
  page,
}) => {
  await page.goto("/workbench");
  await expect(
    page.getByRole("heading", { name: "Command center", exact: true }),
  ).toBeVisible();
  await switchRole(page, "Technology & Data");
  await navigate(page, "Control studio");
  await page
    .getByLabel("Enable Unit normalization reconciliation", { exact: true })
    .uncheck();
  await expect(
    page.getByLabel("Enable Unit normalization reconciliation", {
      exact: true,
    }),
  ).not.toBeChecked();
  await navigate(page, "Benchmark");
  const payload = await (await page.request.get("/api/state")).json();
  const custom = payload.comparison.find(
    (c: { name: string }) => c.name === "Your configuration",
  );
  expect(custom.run.benchmark.missed).toBe(1);
  expect(custom.run.actualCents).toBe(125005000);
  expect(custom.run.status).toBe("Blocked");
  await expect(
    page.getByText("Your configuration", { exact: true }),
  ).toBeVisible();
});

test("sessions stay isolated, origins are checked, and failed execution is visible", async ({
  browser,
  page,
}) => {
  await page.goto("/workbench");
  await expect(
    page.getByRole("heading", { name: "Command center", exact: true }),
  ).toBeVisible();
  const other = await browser.newContext();
  await other.request.post("http://127.0.0.1:3000/api/session", {
    data: { role: "Financial Reporter" },
  });
  await page.request.post("/api/action", { data: { action: "run" } });
  expect(
    (await (await other.request.get("http://127.0.0.1:3000/api/state")).json())
      .state.runs,
  ).toHaveLength(0);
  expect(
    (
      await page.request.post("/api/action", {
        headers: { origin: "https://example.com" },
        data: { action: "reset" },
      })
    ).status(),
  ).toBe(403);
  await page.route("**/api/action", (route) =>
    route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ error: "Test service interruption" }),
    }),
  );
  await page
    .getByRole("button", { name: "Start simulation", exact: true })
    .click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Execution could not be confirmed" }),
  ).toContainText(
    "Execution could not be confirmed. Test service interruption",
  );
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Execution could not be confirmed" }),
  ).toBeInViewport();
  await other.close();
});

test("all screens and explanatory selectors work on desktop and mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto("/workbench");
  await expect(
    page.getByRole("heading", { name: "Command center", exact: true }),
  ).toBeVisible();
  const role = page.getByRole("button", { name: /^Workspace role:/ });
  await role.focus();
  await role.press("ArrowDown");
  await expect(
    page.getByRole("option", { name: "Financial Reporter", exact: true }),
  ).toBeFocused();
  await page
    .getByRole("option", { name: "Financial Reporter", exact: true })
    .press("ArrowDown");
  await expect(
    page.getByRole("option", { name: "Financial Controller", exact: true }),
  ).toBeFocused();
  await page
    .getByRole("option", { name: "Financial Controller", exact: true })
    .press("Escape");
  await expect(role).toBeFocused();
  await page.screenshot({ path: "/tmp/bankshift-desktop.png", fullPage: true });
  for (const name of [
    "Run results",
    "Investigation",
    "IFRS 18 Transition Lab",
    "Source explorer",
    "Transformation lab",
    "Control studio",
    "Fault injection",
    "Report & approval",
    "Benchmark",
    "Audit & evidence",
    "Technical blueprint",
  ])
    await navigate(page, name);
  await navigate(page, "Command center");
  await page.setViewportSize({ width: 390, height: 844 });
  const mode = page.getByRole("button", { name: /^Experience mode:/ });
  await mode.click();
  const box = await page.getByRole("listbox").boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  await page
    .getByRole("option", { name: "Interactive simulation", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Start simulation", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Run results", exact: true }),
  ).toBeInViewport();
  await page.screenshot({ path: "/tmp/bankshift-mobile.png", fullPage: true });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("IFRS 18 Transition Lab transforms ING Bank N.V. 2025, enforces judgements, answers AI Q&A, approves, and exports", async ({
  page,
}) => {
  await page.goto("/workbench");
  await navigate(page, "IFRS 18 Transition Lab");
  await expect(
    page
      .getByText(
        "Illustrative IFRS 18 Presentation — Not an Official ING Report",
      )
      .first(),
  ).toBeVisible();
  await page
    .getByRole("tab", { name: "3. Judgements, MPMs & AI Assistant" })
    .click();
  await page.getByRole("button", { name: "All EUR 129m in Investing" }).click();
  await page
    .getByRole("button", {
      name: "Move EUR -813m to Financing (enable subtotal)",
    })
    .click();
  await page
    .getByRole("button", { name: "Ask assistant", exact: true })
    .click();
  await expect(page.locator(".assistant-reply")).toContainText("IFRS 18.53(a)");
  await page
    .getByRole("tab", { name: "4. Controls, Reconciliation & Export" })
    .click();
  await expect(page.getByText("Reconciliation Passed")).toBeVisible();
  await page
    .getByLabel("IFRS 18 submission / Controller review note")
    .fill(
      "Resolved Note 24 Investment income and elected IFRS 18.65(a)(ii) Financing.",
    );
  await page
    .getByRole("button", { name: "Submit illustrative IFRS 18 treatment" })
    .click();
  await expect(
    page.getByText("Submitted for Controller review").first(),
  ).toBeVisible();
  await switchRole(page, "Financial Controller");
  await page
    .getByLabel("IFRS 18 submission / Controller review note")
    .fill("Verified ING Bank N.V. 2025 totals and disclosures independently.");
  for (const c of await page.locator(".review-checklist input").all())
    await c.check();
  await page
    .getByRole("button", { name: "Approve illustrative treatment" })
    .click();
  await expect(
    page.getByText("Illustrative Treatment Approved").first(),
  ).toBeVisible();
  const ifrsExport = await page.request.get(
    "/api/export?scope=ifrs18&format=xlsx",
  );
  expect(ifrsExport.ok()).toBe(true);
});

test("CFO and Auditor have authentic non-operational governance workflows", async ({
  page,
}) => {
  await page.goto("/workbench");
  await switchRole(page, "Chief Financial Officer");
  await page
    .getByLabel("Summary / Finding title")
    .fill("Mandate hybrid control posture");
  await page
    .getByLabel("Challenge, directive, or evidence observation")
    .fill(
      "Keep deterministic reconciliation mandatory while restricting AI to commentary and MPM flagging.",
    );
  await page
    .getByRole("button", { name: "Record Chief Financial Officer note" })
    .click();
  await expect(page.getByText("Mandate hybrid control posture")).toBeVisible();
  await switchRole(page, "Auditor");
  await page
    .getByLabel("Summary / Finding title")
    .fill("Independent inspection of ING 2025 note gaps");
  await page
    .getByLabel("Challenge, directive, or evidence observation")
    .fill(
      "Verified that Note 24 Investment income and MPM tax/NCI disclosures are flagged as unresolved gaps.",
    );
  await page.getByRole("button", { name: "Record Auditor note" }).click();
  await expect(
    page.getByText("Independent inspection of ING 2025 note gaps"),
  ).toBeVisible();
});

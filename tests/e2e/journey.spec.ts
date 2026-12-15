import { test, expect } from "@playwright/test";
import { writeFileSync } from "node:fs";
test("first-time user completes Excel-to-AI without external instructions or role switching", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "From Excel to AI", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "/tmp/bankshift-welcome-redesign.png",
    fullPage: true,
  });
  await page
    .getByRole("link", { name: "Start the transformation journey" })
    .click();
  await page
    .getByRole("button", { name: "Begin the guided transformation" })
    .click();
  await page
    .getByRole("radio", { name: /Too much manual coordination/ })
    .check();
  await page
    .getByRole("button", { name: "Record the starting problem" })
    .click();
  await page.getByRole("button", { name: "Collect the three sources" }).click();
  await page.getByLabel("What adjustment would you enter").fill("50");
  await page
    .getByRole("button", { name: "Calculate my manual report" })
    .click();
  await expect(
    page.getByText("€1,250,050.00", { exact: false }).first(),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Accept the baseline findings" })
    .click();
  await page.getByRole("radio", { name: /Read the source as EUR/ }).check();
  await page.getByRole("button", { name: "Execute normalization" }).click();
  await expect(page.getByRole("status")).toContainText("Validation failed");
  await page.getByRole("radio", { name: /Respect EUR thousands/ }).check();
  await page.getByRole("button", { name: "Execute normalization" }).click();
  await page.getByRole("radio", { name: /Reverse revenue credits/ }).check();
  await page
    .getByRole("button", { name: "Publish the scenario metric" })
    .click();
  const refresh = page.waitForResponse(
    (r) =>
      r.url().includes("/api/journey/metrics") &&
      r.request().method() === "GET",
  );
  await page
    .getByRole("button", { name: "Refresh from the metric API" })
    .click();
  expect((await (await refresh).json()).actualCents).toBe(130000000);
  await page
    .getByRole("button", { name: "Execute tools & draft commentary" })
    .click();
  await page
    .getByRole("radio", { name: /AI-heavy experimental review/ })
    .check();
  await page
    .getByRole("button", { name: "Test this control proposal" })
    .click();
  await page
    .getByRole("button", { name: "Execute the fault test", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("remediation required");
  await page
    .getByLabel("Why should these corrections")
    .fill(
      "GL-1-C repeats and no loan-volume evidence supports the lending-growth claim.",
    );
  await page
    .getByRole("button", { name: "Request corrections & rerun" })
    .click();
  await page.screenshot({
    path: "/tmp/bankshift-journey-review.png",
    fullPage: true,
  });
  for (const c of await page.locator(".review-checklist input").all())
    await c.check();
  await page
    .getByLabel("Review request note")
    .fill(
      "Please independently verify the reconciliation, original evidence and corrected commentary.",
    );
  await page
    .getByRole("button", { name: "Request simulated Controller review" })
    .click();
  await page
    .getByRole("button", { name: "Complete & save the comparison" })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Your transformation experiment is complete.",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("No positive payback", { exact: true }),
  ).toBeVisible();
  const result = await (await page.request.get("/api/journey")).json();
  expect(result.journey.step).toBe(13);
  expect(result.journey.receipts).toHaveLength(12);
  expect(result.journey.finalRun.review.actor).toContain("Simulated");
  const main = await (await page.request.get("/api/state")).json();
  expect(main.state.runs).toHaveLength(0);
  expect(main.role).toBe("Financial Reporter");
  expect(
    (
      await page.request.post("/api/action", {
        data: {
          action: "approve",
          runId: result.journey.finalRun.id,
          note: "Attempt operational approval",
          reviewChecks: ["reconciliation", "evidence", "commentary"],
        },
      })
    ).status(),
  ).toBe(403);
  const workbook = await page.request.get("/api/journey/export?format=xlsx");
  expect(workbook.ok()).toBe(true);
  writeFileSync("/tmp/bankshift-guided.xlsx", await workbook.body());
  await page.screenshot({
    path: "/tmp/bankshift-journey-complete.png",
    fullPage: true,
  });
  await page.reload();
  await expect(
    page.getByText("No positive payback", { exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("journey is resumable, step-gated and responsive; welcome links preserve workbench access", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "/tmp/bankshift-welcome-mobile.png",
    fullPage: true,
  });
  await page
    .getByRole("link", { name: "Start the transformation journey" })
    .click();
  await page
    .getByRole("button", { name: "Begin the guided transformation" })
    .click();
  await page.getByRole("radio", { name: /Different versions/ }).check();
  await page
    .getByRole("button", { name: "Record the starting problem" })
    .click();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Collect the source pack", exact: true }),
  ).toBeVisible();
  const state = await (await page.request.get("/api/journey")).json();
  const skip = await page.request.post("/api/journey", {
    data: { operation: "advance", step: 11, version: state.journey.version },
  });
  expect(skip.status()).toBe(400);
  await page.screenshot({
    path: "/tmp/bankshift-journey-mobile.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.goto("/");
  await page.getByRole("link", { name: "Explore control comparisons" }).click();
  await expect(
    page.getByRole("heading", { name: "Benchmark", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^Workspace role:/ }),
  ).toHaveAccessibleName("Workspace role: Chief Financial Officer");
});

test("session startup failure stops loading, explains the failure and can retry", async ({
  page,
}) => {
  await page.route("**/api/journey", (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ error: "Session required" }),
    }),
  );
  await page.route("**/api/session", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        error: "Persistent storage is not configured for this deployment.",
      }),
    }),
  );
  await page.goto("/journey");
  await expect(page.locator(".journey-content [role=alert]")).toContainText(
    "Persistent storage is not configured",
  );
  await expect(
    page.getByRole("heading", { name: "Learning session unavailable" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Opening your learning session…" }),
  ).toHaveCount(0);
  await page.unroute("**/api/journey");
  await page.unroute("**/api/session");
  await page.getByRole("button", { name: "Retry opening session" }).click();
  await expect(
    page.getByRole("button", { name: "Begin the guided transformation" }),
  ).toBeVisible();
  await expect(page.locator(".journey-content [role=alert]")).toHaveCount(0);
});

# BankShift AI

**Build the future. Control the risk. Prove the value.**

European Banking Transformation & Governance Lab. A functional first vertical slice for fictional Meridian Bank, Amsterdam. Meridian data is synthetic; the separate IFRS 18 lab uses public ING report material. This application is a local demonstration, not production banking infrastructure or a compliance certification.

## Run locally

Requires Node.js 22.23 or later compatible Node 22 release and npm.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000. No API credentials, database service, or paid account is required. Session state persists in `data/` and is ignored by version control. `.env.example` documents optional settings.

```sh
npm test
npm run typecheck
npm run build
npm start
# Browser tests; install Chromium once if absent:
npx playwright install chromium
npm run test:e2e
# Or use an installed Google Chrome:
PLAYWRIGHT_CHANNEL=chrome npm run test:e2e
```

## Start with the guided transformation

The home page now offers four differentiated journeys instead of opening the command center. Select **From Excel to AI** for the complete 12-step path at `/journey`. It moves from a manual worksheet through source reconciliation, standardization, semantic definitions, an actual metric API refresh, scripted AI/tool execution, control proposals, fault recovery, a labeled simulated Controller handoff, and an exportable value comparison.

Progress and artifacts persist in your session. Wrong normalization cannot advance. Simulated colleague actions have distinct audit actors and use existing policies; the learner does not gain production approval permissions. The journey is isolated from advanced-workbench and IFRS 18 records.

Dedicated guided role missions, a general control graph, a new sequential IFRS 18 guide and live external AI are not completed by this milestone. Their existing tools are accessible and their scope is labeled on the welcome page.

## Advanced workbench walkthrough

Open `/workbench` to use the preserved manual role-switching sandbox and IFRS 18 lab.

1. Start as **Financial Reporter** and click **Start simulation** (or **Execute scenario** in Fault injection). **Run results** opens immediately. The first run deliberately contains a unit error and unsupported commentary.
2. Inspect the completed run ID, income, reconciliation difference, stage evidence, and control outcomes. Repeating unchanged settings records a new run and explains why its financial result is identical.
3. Select **Investigate & resolve**. Keep the faults injected; do not remove them just to obtain a clean result.
4. Switch to **Technology & Data**. Inspect ADJ-001, choose multiplier **1,000**, provide a justification and save. If a duplicate is injected, save a quarantine decision too. A multiplier of **1** is an intentionally possible wrong decision and still fails.
5. Switch to **Financial Reporter**. Replace the unsupported explanation with evidence-only commentary; restore the approved synthetic source attachment if missing. Each decision requires a justification.
6. Choose **Execute with saved decisions**. The result compares previous/current figures. Correct actual is EUR 1,300,000; budget variance EUR 100,000 (8.3333%). Original injected conditions remain preserved while their effects are corrected.
7. Use **Benchmark** to compare your selected controls with three reference strategies. Control detection, correction, and final report approval are separate concepts.
8. Open **Report & approval**, write a submission note and submit. Switch to **Financial Controller**, inspect figures, sources and commentary, record the three review acknowledgments, then approve with a note or request correction.
9. Inspect **Audit & evidence** and export the static XLSX, CSV sources, evidence JSON, or Markdown blueprint. Workbook sources and execution evidence match the exported report snapshot.

Fault injection defines the experiment; Investigation records corrective decisions; Run results records their actual effects. Changes do not overwrite historical outputs. Reset restores initial faults, clears corrections/runs/control edits, and retains audit history.

The role selector changes a server-held demonstration role within the same browser session. It is not production identity management. Each new browser session has an isolated bank scenario. Use this application only on loopback.

## Implemented scope

Next.js App Router, React, TypeScript, server-side Zod validation, 10,000 seeded balanced entries, exact cents-based arithmetic, four real fault injectors, five fixed control implementations, six role perspectives, offline AI producer/reviewer, maker–checker review, four isolated benchmark configurations, append-only application audit events with hash chaining, exports, and guided executive walkthrough.

The UI uses shared reusable styling and components without an external design service or font request. Domain code lives separately from the UI in `src/domain`; persistence and session handling live in `src/server`.

## Important limits

One entity, one period, EUR, interest income only. Profile assets and employee counts are fictional metadata, not calculated ledger totals. JSON storage is a single-process development choice, not a transactional production database. Live AI, PostgreSQL/ORM migrations, arbitrary control construction, a graph editor, real Excel OAuth refresh, and most later-phase modules remain planned. See `docs/IMPLEMENTATION_STATUS.md` for the honest module inventory and `docs/SECURITY.md` before adapting this demonstration.

## Documentation

Start with [product blueprint](docs/PRODUCT_BLUEPRINT.md), [architecture](docs/ARCHITECTURE.md), [financial rules](docs/FINANCIAL_RULES.md), [scenario guide](docs/SCENARIOS.md), and [test strategy](docs/TEST_STRATEGY.md).

## Product-fit assessment

See [the product review](docs/PRODUCT_REVIEW.md) for what the original experience failed to demonstrate, the corrections implemented, and the remaining work before this becomes the full banking transformation platform.

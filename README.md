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

## Deploy a hosted demo on Vercel

Session and scenario records need persistent storage. The default local JSON directory works on a single writable server; Vercel's application directory is read-only. `/tmp` is temporary and is not shared across instances. See [Vercel filesystem documentation](https://vercel.com/docs/functions/runtimes#file-system-support).

1. In your Vercel project, connect **Upstash Redis** from the [Marketplace](https://vercel.com/marketplace/upstash/upstash-kv). Review the provider's plan before creating a database. Choose the deployment environment(s) that should receive the connection.
2. Confirm that **both** `KV_REST_API_URL` and `KV_REST_API_TOKEN` are present in the project's server environment variables. Use the write token, not `KV_REST_API_READ_ONLY_TOKEN`. Direct Upstash accounts may instead set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Never prefix credentials with `NEXT_PUBLIC_` or commit their values.
3. Prefer separate databases for Production and Preview. If sharing one, set a distinct `BANKSHIFT_STORAGE_PREFIX` for each environment (for example `bankshift:production:v1` and `bankshift:preview:v1`). The default is `bankshift:v1`.
4. Deploy this updated code and redeploy after connecting storage or changing environment variables. No schema migration is required. Existing local JSON sessions are not uploaded or migrated automatically.
5. Open `/journey`, begin a journey, advance a step, and reload to verify saved progress. Open `/workbench` and execute a scenario. Verify exports and session isolation before sharing the demo.

The Redis adapter uses the provider's REST API with server-only credentials. It stores both session roles and complete scenario snapshots. Atomic compare-and-write rejects concurrent stale decisions with HTTP 409; reload and review before repeating the action. Provider failures return HTTP 503 rather than silently switching stores. On an ambiguous network failure, reload to check whether the action was saved before repeating it. Vercel uses Secure cookies automatically.

### Optional live IFRS 18 assistant

The IFRS 18 assistant is scope-gated before any model call. Unrelated questions are rejected locally without spending tokens. In-scope questions send only the current IFRS 18 snapshot, verified rule references and selected public ING Bank N.V. 2025 case-study fields to Gemini. The response must be JSON, include references and limitations, and remains advisory; the deterministic assistant and human review gates remain authoritative.

To enable it, create a Google AI Studio API key and add it in Vercel under **Settings → Environment Variables** as `GEMINI_API_KEY` for Production and Preview. Add `GEMINI_MODEL=gemini-3.5-flash-lite` if you want to make the default explicit. These are server-only variables; never use `NEXT_PUBLIC_` and never commit the key. If the key is absent or the provider is unavailable, the UI falls back to the existing deterministic grounded answer. Usage limits and billing are controlled in Google AI Studio; the app does not automatically retry failed model calls.

Without Redis configuration, Vercel returns an explicit setup error. `BANKSHIFT_DATA_DIR=/tmp/...` does not bypass this guard. Local operation without Redis remains file-based and requires no account. The hosted backend adapter has automated contract coverage, but **a real Upstash/Vercel deployment has not yet been verified**. No external service was provisioned by this change.

This remains a demonstration with freely selectable roles, not enterprise identity. Sessions have no automatic expiry or retention cleanup; monitor storage growth and configure access protection before sharing. See [security limits](docs/SECURITY.md).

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

The role selector changes a server-held demonstration role within the same browser session. It is not production identity management. Each new browser session has an isolated bank scenario. Use loopback for local work; restrict access to any hosted demonstration.

## Implemented scope

Next.js App Router, React, TypeScript, server-side Zod validation, 10,000 seeded balanced entries, exact cents-based arithmetic, four real fault injectors, five fixed control implementations, six role perspectives, offline AI producer/reviewer, maker–checker review, four isolated benchmark configurations, append-only application audit events with hash chaining, exports, and guided executive walkthrough.

The UI uses shared reusable styling and components without an external design service or font request. Domain code lives separately from the UI in `src/domain`; persistence and session handling live in `src/server`.

## Important limits

One entity, one period, EUR, interest income only. Profile assets and employee counts are fictional metadata, not calculated ledger totals. Local JSON storage is for a single process; hosted demos can use Redis with atomic snapshot updates. Neither mode provides enterprise identity or a production relational schema. Live AI, PostgreSQL/ORM migrations, arbitrary control construction, a graph editor, real Excel OAuth refresh, and most later-phase modules remain planned. See `docs/IMPLEMENTATION_STATUS.md` for the honest module inventory and `docs/SECURITY.md` before adapting this demonstration.

## Documentation

Start with [product blueprint](docs/PRODUCT_BLUEPRINT.md), [architecture](docs/ARCHITECTURE.md), [financial rules](docs/FINANCIAL_RULES.md), [scenario guide](docs/SCENARIOS.md), and [test strategy](docs/TEST_STRATEGY.md).

## Product-fit assessment

See [the product review](docs/PRODUCT_REVIEW.md) for what the original experience failed to demonstrate, the corrections implemented, and the remaining work before this becomes the full banking transformation platform.

# BankShift AI — Progress & Remaining Work Log

**Timestamp:** `2026-12-14 13:36:50 CET` (`2026-12-14T13:36:50+01:00`)

---

## 1. Completed in This Session

### A. Code, UI & UX Flow Improvements (Monthly Close & Governance)

- **Fixed sidebar viewport overflow** in `src/app/globals.css`: added `overflow-y: auto` and refined spacing so navigation items and `LOCAL SANDBOX` stay inside the dark navy sidebar on 720px+ laptop screens.
- **Synchronized Control Studio materiality threshold input** in `src/app/page.tsx`: added version/value-keyed input so scenario resets update the rendered threshold cleanly.
- **Clarified navigation into three logical workspace groups** in `src/app/page.tsx`:
  1. `1. MONTHLY CLOSE (MERIDIAN)` (`Command center`, `Run results`, `Investigation`, `Report & approval`)
  2. `2. IFRS 18 LAB (ING 2025)` (`IFRS 18 Transition Lab`)
  3. `3. CONTROLS, AI & TECH` (`Source explorer`, `Transformation lab`, `Control studio`, `Fault injection`, `Benchmark`, `Audit & evidence`, `Technical blueprint`)
- **Added "Where AI & Controls Sit" Architecture Strip** (`src/components/role-workspace.tsx` — `AiPlacementStrip`) directly on `Command center` to answer where AI is excluded (ingestion, deterministic math), where AI assists (commentary & MPM flagging behind mandatory guards), and where human accountability sits, linking straight to `Benchmark`.
- **Added authentic Role Workspace & Governance Notes** (`src/components/role-workspace.tsx` — `RoleWorkspacePanel`, `POST /api/action` `governance-note`):
  - Tailored Monthly Close + Annual IFRS 18 task cards for all six roles (`Financial Reporter`, `Financial Controller`, `Chief Financial Officer`, `Auditor`, `Risk & Compliance`, `Technology & Data`).
  - Enabled `Chief Financial Officer` (`Executive Directive`), `Risk & Compliance` (`Risk Challenge`), and `Auditor` (`Independent Audit Observation`) to record persisted, hash-chained governance notes without mutating financial figures or approvals.

### B. IFRS 18 Transition Lab (Vertical Slice — ING Bank N.V. Annual Report 2025)

- **Verified Primary Source Extraction** (`src/domain/ifrs18/data.ts`):
  - Extracted directly from the official **2025 ING Bank N.V. Annual Report PDF** (published 26 February 2026, authorised 23 February 2026, Amsterdam Reg `33031431`, _not_ ING Groep N.V.).
  - Exact statutory figures preserved in `EUR million`: `Net interest income` 14,542 (`Interest income` 51,049 / `Interest expense` -36,507), `Net fee and commission income` 4,597, `Valuation & trading` 3,422, `Investment income` 129 (Note 24), `Share of result from associates & JVs` 209, `Impairment of associates & JVs` -9, `Other net income` 3 (Note 25), `Total income` 22,891, `Loan loss provisions` 1,304, `Staff expenses` 7,600, `Other operating expenses` 4,976, `Total expenses` 13,879, `Result before tax` 9,012, `Taxation` 2,510, `Net result` 6,501, plus Note 1.2 rounding transparency (`-1m` bridge).
  - Included ING Bank N.V.'s own Note 1.3.2 IFRS 18 assessment (p. 118), Balance Sheet / OCI / Cash Flow anchors (p. 108, 110, 114–116), and Alternative Performance Measures (p. 16, p. 239).
- **Verified IFRS 18 & EU Endorsement Registry** (`src/domain/ifrs18/data.ts`):
  - `IFRS 18.47/52`, `18.49/53–56/B30–B41`, `18.53(a)/55–58`, `18.59–66` (incl. `65(a)(i)–(ii)`), `18.69/73–74`, `18.117–125`, consequential `IAS 7.18/33A/34A–34D`, and **Commission Regulation (EU) 2026/338** (OJ 16.2.2026, effective 1 January 2027).
- **Deterministic IFRS 18 Engine & Reconciliation** (`src/domain/ifrs18/engine.ts`):
  - Recalculates `Operating profit`, `Investing`, `Financing`, conditional `Profit or loss before financing and income taxes` (enforcing `IFRS 18.73–74` bank prohibition when all Type 1 funding liabilities are in Operating), `Result before tax` (9,012m preserved), and `Net result` (6,501m preserved).
  - Evaluates MPM candidates (`Commercial net interest income` 15,316m, `Expenses excl. regulatory costs` 11,710m) vs non-MPMs (`Cost/income ratio` 54.9%, `Net core lending growth` 56.9bn) and flags missing per-item tax/NCI disclosures (`IFRS 18.123`).
  - Builds the `IAS 7.18` Cash Flow indirect-method starting-point bridge (`Result before tax` -> `Operating profit`).
  - Supports 4 bank-specific IFRS 18 injected faults (`generic-corporate-template`, `inapplicable-subtotal`, `equity-method-in-operating`, `unverified-ai-mpm`), 6 control checks, and 4-approach efficiency benchmark (`compareIfrs18Approaches`).
- **Offline Grounded AI Accounting Assistant** (`src/app/api/ifrs18/ask/route.ts` & `answerIfrs18Question`):
  - Answers IFRS 18 questions deterministically from ING Bank N.V. 2025 disclosures, verified paragraphs, and scenario state while explicitly stating missing-evidence limitations.
- **UI, Maker–Checker Approval & Multi-Sheet Export** (`src/components/ifrs18-lab.tsx`, `src/app/api/action/route.ts`, `src/app/api/export/route.ts`):
  - Persistent mandatory disclosures (`Illustrative IFRS 18 Presentation — Not an Official ING Report`) and strict isolation from Meridian Bank synthetic data.
  - Four sub-tabs: (1) Annual Report & Rules Explorer, (2) 3-Panel Before & After + A–I Explanation Panel, (3) Accounting Judgements, MPMs, Cash Flow & AI Assistant, (4) Controls, Fault Injection, Reconciliation, Controller Approval & XLSX/CSV/JSON/MD Export.

### C. Verification Results (`2026-12-14 13:36 CET`)

- `npm test`: **27 passed** (`tests/domain.test.ts` 19, `tests/simulation.test.ts` 2, `tests/ifrs18.test.ts` 6).
- `npm run typecheck`: **passed** (`tsc --noEmit`).
- `npm run build`: **passed** (`next build`).
- `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`: **8 passed** (including full IFRS 18 judgement -> AI Q&A -> submit -> Controller approval -> XLSX export flow, CFO & Auditor governance notes, and desktop/mobile checks).

---

## 2. Planned / Remaining Work (Backlog)

### A. IFRS 18 Transition Lab — Deeper Scope

1. **Full Multi-Year & Segment Restatement:** Extend Before/After statement comparison to full comparative FY 2024 / FY 2023 P&L columns, Note 28 segment-by-segment IFRS 18 restatements (Retail NL/BE/DE/Other, Wholesale, Corporate Line), and full Balance Sheet / OCI line-by-line interactive drilldown.
2. **Expanded 16-Scenario IFRS 18 Fault Library:** Currently 4 bank-specific IFRS 18 faults are implemented; add the remaining scenarios (e.g., P&L-to-OCI reclassification violation, double-counted line item, missing MPM reconciliation bridge, outdated rule version, AI producer + AI reviewer correlated agreement on invalid treatment).
3. **Interactive Data Model & ETL Schema Workbench:** Visual before-and-after schema explorer (chart-of-accounts extension, `smba_flag`, `liability_type`, `rule_version`) with runnable sample transformations and validation tests across ING sub-ledger mock rows.
4. **Live AI Provider Option (Explicit Opt-In):** Optional authenticated external LLM adapter behind the existing `CommentaryProvider` / grounded assistant interface, clearly labeled and compared against deterministic rules.

### B. Core BankShift AI Platform (Phases 2–6)

1. **Broader Monthly Close Ledger & Multi-Period / Multi-Currency:** Expand Meridian Bank beyond the single EUR November 2026 `Interest income` scenario into full balance sheet, multi-currency FX translation, editable journal adjustments, and multi-period rolling closes.
2. **Control Architecture Studio Graph & Policy Approval:** Support multiple controls per pipeline stage, drag/reorder/add custom controls, and require independent Risk & Compliance approval before control architecture changes take effect.
3. **Relational Persistence & Enterprise Auth:** Migrate from local single-process JSON files (`./data/`) to PostgreSQL with schema migrations, optimistic concurrency, enterprise SSO/OIDC, and externally secured audit storage.
4. **People & Change Management + Readiness Assessment:** Interactive bank AI-readiness scoring, training assessments per role, and legally validated EU regulatory mappings (DORA, EU AI Act, BCBS 239, GDPR, FINREP/COREP).

---

## Guided Product Redesign — 2026-12-14

### Product review and information architecture

The existing workbench was financially functional but exposed technical modules before explaining the bank's transformation objective. Error investigation alone did not represent the transition from manual reporting to governed AI assistance. `docs/REDESIGN_PLAN.md` records that review, the revised information architecture, the 12-step artifact chain, and the staged implementation order.

### Implemented in this redesign milestone

- Replaced the default command-center entry with a professional welcome offering four differentiated journey briefs. Objectives, deliverables, available functionality and remaining limits are visible before entry.
- Preserved the full advanced workbench at `/workbench`, including role tools, governance notes, existing APIs/exports and the isolated IFRS 18 lab. Role and workspace deep links are supported. No IFRS 18 calculation or classification logic was rebuilt.
- Built `/journey`: one complete, persistent From Excel to AI learning experiment with 12 server-gated stages. Manual data entry, source reconciliation, real normalization, financial definition, actual HTTP metric refresh, actual read-only financial tool calls, scripted commentary, control proposals, fault recovery, independent simulated review and before/after comparison are linked through stored artifacts.
- Reused the synthetic generator, transformation/calculation/control engines, remediation functions, maker–checker approval function and audit hash-chain service. A wrong multiplier stays on the normalization step. Duplicate source conditions remain preserved while their processed effect is corrected.
- Added distinct simulated colleague actors and explicit handoff descriptions so a learner can complete the main journey without repeatedly switching roles. These actions run only inside the isolated learning experiment and cannot approve operational workbench reports.
- Replaced the engine's tool-name-only trace with executed allowlisted function requests/results/durations. The offline provider remains explicitly scripted. No live model or external data transmission was introduced.
- Restricted financial-materiality activation to financial risks; commentary and mandatory evidence checks are not suppressed by an unrelated financial threshold.
- Separated observed manual task elapsed time (includes idle), measured software execution, modeled labor, one-time implementation and recurring cost assumptions. Default illustrative economics can produce a negative benefit; no automatic AI ROI claim is made.
- Added static XLSX source/report/manual/comparison exports plus full JSON and Markdown evidence records for the journey.

### Validation

- Domain tests: **30 passed** (27 preserved plus 3 journey/tool/policy tests).
- Browser tests: **10 passed** (8 preserved workbench/IFRS 18/governance tests plus 2 complete guided-entry/journey/resume/mobile scenarios).
- TypeScript and production build: passed.
- Screenshots inspected for the welcome, full independent-review step, completed comparison and mobile journey. Tests assert real API refresh, wrong-decision blocking, no role switch, separate simulated reviewer, workbench-state preservation and saved progress.
- No new package dependencies, paid infrastructure, public deployment or external AI calls.

### Explicit remaining work

The first guided path is complete; the entire requested redesign is not. The journey supports an explicit restart at any stage and reopening the immediately previous completed step. Reopening clears downstream working artifacts, recalculates from the new decision, and retains the abandoned path in the audit history. Independent role scenarios, a CFO-editable general multi-control graph, live external AI integration and a newly sequential IFRS 18 journey remain subsequent milestones. Existing labs are usable and their limited/partial scope is prominently labeled. Desktop Excel authentication, transactional persistence and enterprise identity also remain planned. See `docs/ROADMAP.md` and `docs/IMPLEMENTATION_STATUS.md` for current boundaries.


## 2026-12-15 — Vercel session startup and persistent storage

The user's Vercel screenshots exposed the local-only persistence assumption: creating `/var/task/data` failed, preventing both workbench and journey sessions. The journey also hid the API error behind a generic message and retained its loading panel after failure.

- Added a storage interface with backward-compatible local JSON and Upstash Redis REST adapters. The Vercel Marketplace `KV_REST_API_*` pair and direct `UPSTASH_REDIS_REST_*` pair are supported. Vercel without Redis now returns explicit configuration guidance instead of attempting filesystem writes.
- Migrated all API storage consumers to await persistence. Workbench and journey mutations compare the previously read snapshot atomically before committing; stale concurrent writes return 409 without overwriting audit/decision records. Local comparison/write remains synchronous within one process; Redis executes the comparison and write in one Lua operation.
- Preserved domain policies, injected faults, cents arithmetic and existing local records. Storage failure is no longer treated as a new session. Vercel cookies are Secure. Provider failures return sanitized 503 responses, with no silent local fallback or automatic mutation retry.
- Corrected journey initialization: preserve API errors, stop loading on failure, and retry session opening in place. Added a browser regression test for failure and recovery.
- Documented Vercel setup, environment separation, server-only credentials and remaining demonstration/security limits. No infrastructure was provisioned, paid account created, external AI enabled or deployment published.

Validation: `npm test` **37 passed**; `npm run typecheck` passed; `npm run build` passed; `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e` **11 passed** against the production build. A local Vercel-mode smoke check verified missing Redis returns 503 with actionable configuration guidance and no session cookie. REST adapter tests mock provider responses; actual Upstash connectivity and the user's deployed application remain unverified until the user connects storage and redeploys.

Final packaging verification found and fixed accidental local runtime-data inclusion in Next.js file traces. Added explicit `data/` trace exclusions, a runtime-only filesystem read and temporary-record gitignore coverage. The rebuilt deployment traces contain zero local runtime records. No existing local data was deleted.

## 2026-12-15 — Journey restart and previous-step editing

Added a visible `Restart experiment` action for any in-progress journey. It confirms before replacing the active journey and tells the learner to export evidence first. Added `Change previous step`, which reopens the immediately preceding completed stage, clears dependent current artifacts, increments the journey version, records the rewind event, and lets a new decision recalculate the downstream result. Historical audit evidence on the reopened journey remains read-only.

Validation: `npm test` **38 passed**; `npm run typecheck` passed; `npm run build` passed; `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e` **11 passed** against a fresh server. An earlier browser run used a stale development server and was discarded; the clean rerun passed all existing workbench, IFRS 18 and guided journey flows.

## 2026-12-15 — Optional scoped Gemini IFRS 18 assistant

Added an opt-in server-side Gemini REST adapter using `gemini-3.5-flash-lite` by default. A local topic gate rejects unrelated questions without a provider call. In-scope prompts receive a compact IFRS 18 snapshot and verified public-case-study context, and the response must contain bounded JSON with references and limitations. Invalid provider responses, missing configuration or network failures fall back to the deterministic grounded assistant. No model output mutates state, calculates financial truth, approves accounting treatments or bypasses review controls.

Validation: `npm test` **42 passed**, including scope-gate, no-key fallback, mocked live response, context/secret boundary and provider-failure tests. Real provider connectivity is intentionally unverified until the user adds `GEMINI_API_KEY` to Vercel.

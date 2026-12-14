# Implementation status

Milestone: Phase 0 foundation and Phase 1 reference vertical slice. Updated 2026-12-14. No production deployment has been performed.

| Product module                     | Status               | Implemented scope / remaining limits                                                                    |
| ---------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------- |
| Bank Overview                      | Implemented          | Fictional profile and execution-derived metrics                                                         |
| AI Readiness Assessment            | Planned              | No readiness scoring or bank configuration                                                              |
| Legacy Banking Environment         | Implemented, limited | Simulated ledger and approved spreadsheet adjustment; static XLSX/CSV                                   |
| Data Source Explorer               | Implemented, limited | First 40 records in UI; full 10,000-record download                                                     |
| Data Transformation Lab            | Implemented, limited | Actual unit normalization, duplicate/evidence checks; no general ETL editor                             |
| Financial Data Modeling Lab        | Planned              | Domain model and ER documentation exist; no interactive schema/SQL/database migration                   |
| Financial Semantic Layer           | Implemented, limited | Versioned interest-income definition and variance; other metrics planned                                |
| Excel Integration Lab              | Implemented, limited | Actual static XLSX export and authenticated HTTP metric API; desktop authenticated refresh not verified |
| Process Automation Lab             | Implemented, limited | Run → block/prepare → submit → approve/reject; orchestration editor planned                             |
| AI Integration Lab                 | Implemented, limited | Offline producer/reviewer contract and trace; no live provider                                          |
| Role-Based Workspaces              | Implemented          | Six role perspectives, shared session state, distinct server permissions, CFO/Risk/Auditor governance notes |
| Control Architecture Studio        | Implemented, limited | Five fixed controls, toggles, separate materiality strategy; no arbitrary controls or graph editing     |
| Fault Injection Lab                | Implemented, limited | Unit, duplicate, missing evidence, unsupported claim + 4 IFRS 18 faults; remaining catalog planned      |
| AI Model Evaluation Lab            | Planned              | No general model comparison or accuracy benchmark                                                       |
| Efficiency and Risk Benchmark      | Implemented, limited | Monthly close (4 runs) + IFRS 18 (4 approaches); explicit modeled human effort/cost; no queue modeling  |
| Audit and Evidence Center          | Implemented, limited | Hash-chain events, search, history, evidence export, governance notes; full remediation tracking planned |
| Security and Privacy Lab           | Planned              | Implemented server policies and threat-model docs; no interactive privacy lab                           |
| Regulatory Mapping Center          | Planned              | Unverified discovery inventory only; IFRS 18 + EU Reg 2026/338 verified separately inside IFRS 18 Lab    |
| People and Change Management       | Planned              | Role missions and tour only; no learning assessments/progress                                           |
| Migration and Parallel Run Lab     | Planned              | Isolated strategy comparison exists; full migration/rollback workflow absent                            |
| Continuous Monitoring Center       | Planned              | No background monitoring or alert lifecycle                                                             |
| Implementation Blueprint Generator | Implemented, limited | Markdown snapshot for Meridian close and ING Bank N.V. 2025 IFRS 18 transition                          |
| IFRS 18 Transition Lab (ING 2025)  | Implemented, vertical slice | Verified ING Bank N.V. 2025 P&L/BS/OCI/CF & Note 1.3.2/21–28/239 data, Before/After + A–I explanations, judgements, MPMs, IAS 7 bridge, grounded offline AI Q&A, fault controls, reconciliation, Controller sign-off, XLSX/CSV/JSON/MD export; full balance-sheet/segment restatement & live LLM planned |

## Verification

- Domain, simulation & IFRS 18 tests: **27 passed** (`tests/domain.test.ts` 19 tests, `tests/simulation.test.ts` 2 tests, `tests/ifrs18.test.ts` 6 tests: financial integrity, faults, corrective decisions, execution snapshots, ING Bank N.V. 2025 IFRS 18 reconciliation, bank SMBA & subtotal rules, MPM boundary, authorization, maker–checker, audit chain, benchmarks, and isolation).
- Browser tests: **8 passed** in installed Google Chrome using `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`. Execute-to-results flow and repeat-run explanation, real fault-preserving repairs and independent review checklist, wrong-decision/stale-run rejection, custom benchmark comparison, session isolation, cross-origin rejection, error visibility, all 12 screens including IFRS 18 Transition Lab, complete IFRS 18 judgement→AI Q&A→submit→approve→XLSX export flow, CFO & Auditor governance workflows, keyboard/mobile selectors, and mobile overflow check.
- Strict TypeScript: **passed**.
- Next.js production build: **passed**.
- Dependency audit: **zero vulnerabilities** reported after patching dependencies. A minimatch override pins a patched compatible export; workbook export is browser-tested.
- XLSX archive/XML inspection: four valid sheets, 10,000 ledger rows, EUR 1,300,000 actual and EUR 100,000 variance verified.
- Desktop (1440px) and mobile (390px) screenshots were visually inspected.
- Initial browser attempts encountered sandbox port restrictions and a missing bundled Chromium; tests succeeded with local-server permission and installed Chrome. Browser testing found and fixed an Origin validation issue caused by Next.js normalizing request URLs differently from the Host header. Cross-origin rejection remains covered.

## Architecture limits

Local single-process JSON persistence instead of a relational database. Synthetic metadata, one entity/period/currency/metric. Cookie-based demonstration role switch instead of enterprise identity. Fixed five-control catalog and four fault injectors. Offline scripted AI is explicitly labeled. Audit chaining is application-level, not independently trusted storage. Benchmarks label measured engine latency separately from modeled human effort and cost. No live AI, confidential data, paid infrastructure, or public deployment.

## Simulation guidance and selection UX update

Implemented a persistent, state-aware five-stage guide with an explicit Start simulation action, investigation/correction recommendations, saved-settings-versus-last-run feedback, role handover, and completion guidance. Fault, transformation, control and benchmark pages explain the decisions and their consequences. Review instructions distinguish preparation from independent approval.

Role, experience-mode and activation-strategy selectors now display explanatory options, visible labels, selected indicators, keyboard navigation, Escape/outside dismissal and mobile-sized popovers. Changing experience mode clears an inactive executive tour. The guide and role shortcuts use the existing server-authorized actions; financial and authorization policies are unchanged.

Verification: five browser tests passed, including a complete journey driven by the new guide and keyboard/mobile selector checks. Desktop and mobile screenshots inspected. Strict TypeScript and production build passed. Existing 15 domain tests were not rerun for this UI-only change.

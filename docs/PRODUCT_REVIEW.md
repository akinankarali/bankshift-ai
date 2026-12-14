# Product-fit review: from executable demo to a decision-driven simulation

Reviewed against the original BankShift AI product brief on 2026-12-14.

## Intended outcome

A finance professional should be able to understand a monthly-close problem, inspect actual source evidence, make a processing or control decision, execute it, observe the financial and governance consequences, compare strategies, obtain independent approval, and export an explainable implementation record. A successful demonstration is not merely a collection of working buttons or a financial dashboard.

## What the review found

1. Execute scenario already created a persisted run, but the page stayed on configuration. Run feedback appeared away from the clicked button, and repeated identical runs had no clear explanation. Reproducing the reported three-fault case produced a blocked run with EUR 1,300,137.75 actual income, while the result table remained below the configuration panel.
2. Fault configuration and remediation were conflated: removing a fault from the experiment was presented as fixing the reporting process. That made it too easy to reach a green screen without experiencing a professional corrective decision.
3. Source-to-result lineage was too implicit. The UI did not expose raw versus processed rows, quarantined IDs, the actual normalization multiplier, and source attachment state together.
4. Benchmark only compared fixed strategies. The user's own configured controls were absent from the comparison, weakening the cause-and-effect loop.
5. Review was technically permission-gated, but a prefilled note and a button did not provide a meaningful review task. Pending changes and stale report identities also needed explicit checks.
6. Existing automated checks validated technical outputs but did not require the result to become visible in the user's viewport after execution.

## Implemented corrections

- Execution immediately opens Run results with a visible running state; there is no invented progress percentage or artificial delay. Completion displays a persisted run ID, timestamp, status, exact cents-based results, and a clear next decision. Errors appear in the viewport.
- Repeated identical inputs produce an explicit “Same inputs, same financial result” explanation. A new execution is still recorded. Previous/current output and control comparisons make the effect of changes inspectable.
- Investigation separates injected conditions from corrective decisions. Technology & Data chooses a conversion multiplier and duplicate quarantine; Financial Reporter restores the approved synthetic source attachment and replaces unsupported commentary. Decisions require justification and are audited. Choosing the wrong multiplier produces the wrong amount and remains blocked.
- Raw injected records and conditions remain intact. Explicit duplicate quarantine changes the processed dataset; saved execution snapshots record excluded IDs and before/after record counts. Restoring evidence changes the evidence link, not the amount. Replacing commentary changes the explanation, not financial arithmetic.
- Diagnostic execution traces disclose every stage's actual result. They explicitly do not claim that a blocked report was distributed. Ground-truth disclosures of missed faults are distinguished from successful control detection.
- Benchmark executes the user's current control configuration alongside rule-based, AI-heavy, and hybrid references on identical current source conditions and saved decisions. Modeled human effort remains separate from measured engine time.
- Reporter submission and Controller decisions bind to the reviewed run ID and reject unexecuted changes. Approval requires explicit reconciliation/evidence/commentary acknowledgments and a written note; the server also enforces reconciliation and role policies. These acknowledgments record a review assertion, not proof of attentive reading or real-world identity.
- Workbook source rows now correspond to the exported run rather than pending settings. Execution evidence and saved corrections accompany the report.

## What this now demonstrates

A complete, bounded learning loop for one monthly-close scenario: inject → execute → inspect → decide → rerun → compare → submit → independently approve → export. Financial and control consequences come from the implemented engine. Role handoffs have actual permissions and decision ownership.

This is a functional reference slice of the intended product, not the entire 22-module banking transformation platform.

## Remaining gaps, in priority order

1. **Broader finance work:** editable approved adjustments, account mappings, multiple financial metrics, periods, entities, budgets/forecasts and currencies. The present balanced dataset is a deliberately narrow interest-income scenario, not a complete bank ledger.
2. **Manual-to-modern comparison:** a genuine manual spreadsheet task, measured user interaction effort, and matched legacy/modern workflow runs. Current effort figures are disclosed assumptions, not measured productivity gains.
3. **Control architecture depth:** multiple configurable implementations per stage, visual graph editing, proposed changes with independent risk approval, alternate failure actions and escalation queues. Five fixed controls and two activation strategies remain the current catalog.
4. **AI integration and evaluation:** authenticated tool registry, optional live provider with explicit configuration, varied evaluation cases, independent reviewer capability and correlated-failure tests. The offline provider detects only the implemented example; no general AI reasoning or superiority claim is justified.
5. **Production architecture:** enterprise identity, transactional storage/migrations, externally secured audit retention, operational monitoring, recovery, load/security/accessibility assessment. Demo role selection and single-process JSON persistence remain intentionally limited.
6. **Organizational transformation:** readiness methodology, learning assessments, legally validated regulatory mappings, full migration/rollback gates and bank-specific blueprints.

These items must be built and verified incrementally. They must not be hidden behind decorative screens or labeled implemented because a documentation page exists.

## Acceptance approach

In addition to financial unit tests, browser tests must prove that a clicked execution visibly opens its result, repeated inputs are explained, wrong decisions fail, repairs preserve original faults and correct actual records, user controls change comparison outcomes, outdated inputs cannot be approved, and exports match the reviewed run. This directly tests the intended user outcome rather than only HTTP success.

# Control framework

Five fixed implementations are configurable through enabled state, activation strategy, threshold, and version. Mechanism is attached to its real implementation and cannot be relabeled as another mechanism.

| ID         | Stage          | Mechanism           | Required | Actual check                                                      |
| ---------- | -------------- | ------------------- | -------- | ----------------------------------------------------------------- |
| units      | Transformation | Rule                | No       | Normalized adjustment equals 5,000,000 cents                      |
| duplicates | Ingestion      | Rule                | No       | Source record IDs are unique                                      |
| evidence   | Reconciliation | Rule                | Yes      | Adjustment source evidence is present                             |
| claims     | AI analysis    | Simulated AI review | No       | Detects the injected unsupported causal phrase                    |
| approval   | Approval       | Human               | Yes      | Controller reviews a submitted report; maker differs from checker |

Every-run and materiality activation are separate from mechanism. Materiality compares absolute reconciliation difference with a configurable threshold; this deliberately illustrates how inappropriate activation can miss a commentary fault. Optional controls may be disabled only in the local experiment. Evidence and approval cannot be disabled or put behind materiality. Failed executed controls block the report. Final submission/approval independently enforce reconciliation even if an experimental control missed the fault.

Only Technology & Data can configure. Corrective decisions are a separate layer: Technology & Data owns conversion and duplicate quarantine; Reporter owns source attachment recovery and evidence-only commentary. Reporter and Technology & Data can inject faults and execute. Reporter submits only their prepared report. Controller approves/rejects. CFO, Risk, and Auditor inspect without mutating operational state. Risk appetite proposals, independent approval of configuration changes, arbitrary controls, multiple controls per stage, reordering, alternate failure actions, and graph editing are planned. Configuration is explicitly experimental and never labeled production approved.

Human effort is an assumption: 12 minutes per required final review plus 8 minutes per failed control; cost EUR 85/hour. No claim is made that humans detect every error. Manual review time is not measured in this slice.

Submission and review require the exact latest run ID and reject pending fault/control/correction changes. Controller approval additionally requires recorded acknowledgments for reconciliation, source evidence and commentary. Acknowledgment is not a guarantee of human diligence. Ground-truth diagnostics of missed experimental controls are explicitly labeled; final publication/reconciliation guards are separate.

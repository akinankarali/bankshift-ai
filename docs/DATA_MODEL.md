# Financial data model

Implemented TypeScript schemas: `src/domain/model.ts` and `src/domain/data.ts`.

| Entity       | Grain / key                              | Integrity                                                            |
| ------------ | ---------------------------------------- | -------------------------------------------------------------------- |
| Ledger entry | One account leg of a journal / source ID | 10,000 baseline rows, 5,000 debit-credit pairs; EUR; 2026-11; MER-NL |
| Account      | Account code                             | 100001 cash/receivable, 410001 interest income                       |
| Adjustment   | One source item / ADJ-001                | 50 EUR thousands; approved source; explicit evidence reference       |
| Budget       | One scenario metric / BUDGET-001         | EUR 1,200,000 interest income                                        |
| Definition   | Metric ID + version                      | Finance Control owner, formula, period, units, validation            |
| Control      | Stable implementation ID + version       | Five implementations; mandatory policies enforced                    |
| Run          | Execution UUID                           | Snapshots faults, controls, outputs, evidence, benchmark and review  |
| Audit event  | Session-local sequence                   | Previous hash + SHA-256 payload hash                                 |
| Session      | Opaque random token                      | Server-held role and isolated scenario UUID                          |

Ledger sources are reproducibly generated, not persisted as 10,000 duplicated records in every state file. Run snapshots preserve output and controls. Duplicate injection deliberately violates source-ID uniqueness so the control can detect it; no hidden deduplication occurs.

```mermaid
erDiagram
 SCENARIO ||--o{ RUN : executes
 SCENARIO ||--o{ AUDIT_EVENT : records
 RUN ||--o{ CONTROL_OUTCOME : evaluates
 RUN ||--o| REVIEW : receives
 LEDGER_ENTRY }o--|| METRIC_DEFINITION : aggregates
 ADJUSTMENT }o--|| METRIC_DEFINITION : normalizes
 METRIC_DEFINITION ||--o{ RUN : calculates
```

This is the implemented logical model, not an installed relational database. SQL migrations, broader chart of accounts, forecasts, balance-sheet metrics, multi-entity/currency/period reporting, and database foreign-key enforcement remain planned. Do not sum ledger movements as total assets.

## Corrective decision and execution snapshots

State optionally holds a Repairs configuration (normalization multiplier, duplicate quarantine, source attachment recovery, and commentary grounding). Older local sessions default to no corrections. Each new Run snapshots its seed, controls, repairs, injected/resolved/remaining faults, source/processed row counts, quarantined IDs, financial aggregation, adjustment normalization, source link, original producer draft and diagnostic stage outcomes. Older runs remain readable without invented trace data. Decision justifications and exact run IDs are recorded in the existing audit chain.

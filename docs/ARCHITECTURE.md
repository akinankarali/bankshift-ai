# Architecture and decisions

## ADR 001: modular monolith

Next.js App Router hosts the React interface and HTTP API. TypeScript domain modules implement data generation, transformations/calculation, control execution, fault injection, AI provider contract, authorization, audit chaining, and benchmark comparison. This avoids separate services for a local simulation.

## ADR 002: local persistence

Session-isolated JSON files are atomically replaced on write. Within one Node process, action reads and writes are synchronous after input parsing, avoiding asynchronous interleaving. This is not safe for multiple server processes, distributed deployment, or large workloads. Replace with PostgreSQL transactions, version checks, foreign keys, and migrations before production. A database/ORM was deliberately deferred rather than introduced without a complete schema implementation.

## ADR 003: exact arithmetic

Integer cents and deterministic transformations are authoritative. AI receives derived figures and evidence labels and does not calculate the financial truth.

## ADR 004: explicit simulation

Offline producer and reviewer implement a provider interface. The reviewer catches only the implemented unsupported lending-growth phrase. It is not a general natural-language verifier. A separate deterministic publication guard generates a factual, noncausal report from metrics. External AI requests are absent.

## API

- POST /api/session: select validated demonstration role; create isolated sandbox if needed.
- GET /api/state: shared state, first 40 source rows, definitions, and isolated benchmarks.
- POST /api/action: discriminated Zod inputs for run, fault, configure, remediate, submit, approve, reject, reset.
- GET /api/metrics: latest run's actual/budget/variance, definition, run ID and approval status; 409 until a run exists.
- GET /api/export?format=csv|xlsx|json|md: source or evidence exports.

All operational endpoints require the opaque HttpOnly session cookie. Mutation endpoints reject a mismatched Origin. No SQL or secrets are accepted from the browser.

## Deployment

Use a single local Node process on loopback. `npm run build && npm start` serves a production bundle locally. Public hosting is not authorized or supported by this security model. Future production architecture requires enterprise identity, transactional storage, independently secured audit collection, retention controls, backups, observability and deployment review.

Next.js installation requirements were checked against https://nextjs.org/docs/app/getting-started/installation on 2026-12-14; installed versions are fixed in package-lock.json.

## Decision-driven simulation

`src/domain/transformation.ts` preserves raw scenario records and applies only explicit corrective decisions. `src/domain/simulation.ts` supplies shared repair defaults, ownership, input comparison, and pending-change detection for server and UI. The execution engine records immutable processing snapshots, while review updates the report's approval state and records evidence. `RunResults` and `Investigation` components expose outcomes and decisions separately from scenario configuration.

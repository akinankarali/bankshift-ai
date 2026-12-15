# Architecture and decisions

## ADR 001: modular monolith

Next.js App Router hosts the React interface and HTTP API. TypeScript domain modules implement data generation, transformations/calculation, control execution, fault injection, AI provider contract, authorization, audit chaining, and benchmark comparison. This avoids separate services for a local simulation.

## ADR 002: local and hosted persistence

`src/server/persistence.ts` separates storage from session policies and domain code. Without Redis configuration, local development uses existing JSON files with atomic replacement. Synchronous compare-and-write protects against interleaving within one Node process; multiple processes sharing that directory are unsupported.

Hosted demos use Upstash's Redis REST API for session tokens and whole-state JSON snapshots. Reads return the serialized snapshot as an internal concurrency token. Mutations perform a Lua compare-and-write on Redis: only a writer with the current snapshot can commit. A conflicting request returns HTTP 409 and cannot overwrite decisions or audit events. This applies to workbench and journey mutations, including resets. Role selection remains a separate server-held demo session record. Reads and exports await shared storage; they no longer depend on a particular function instance.

Vercel without Redis configuration fails with a setup error; it never falls back to local files or `/tmp`. Provider/network errors return a sanitized HTTP 503. Requests are not automatically retried because a timeout may follow a committed write. Reload before retrying an ambiguous mutation. Local records are not automatically uploaded. There is no automatic expiration/cleanup, relational schema, backup policy, production identity, or independently trusted audit archive.

## ADR 003: exact arithmetic

Integer cents and deterministic transformations are authoritative. AI receives derived figures and evidence labels and does not calculate the financial truth.

## ADR 004: explicit simulation

Offline producer and reviewer implement a provider interface. The reviewer catches only the implemented unsupported lending-growth phrase. It is not a general natural-language verifier. A separate deterministic publication guard generates a factual, noncausal report from metrics. The optional IFRS 18 assistant is separately gated and documented below.

## ADR 005: optional scoped live IFRS 18 assistant

`src/server/ifrs18-ai.ts` gates questions locally against the IFRS 18 case-study topic before consulting an external model. Out-of-scope questions consume no tokens. With `GEMINI_API_KEY`, an in-scope question calls the configurable `GEMINI_MODEL` (default `gemini-3.5-flash-lite`) through the server-only Gemini REST endpoint. The prompt includes a compact current snapshot, verified rule identifiers and selected public-report fields; it does not include cookies, full session state, arbitrary files or secrets.

The model must return a bounded JSON answer with references and limitations. The route validates the shape, limits list lengths, uses a low temperature and output cap, and falls back to the deterministic grounded answer on missing keys, provider errors, invalid JSON or invalid model configuration. No model output approves an accounting policy, changes the IFRS state, runs a financial calculation or bypasses maker–checker review. The UI labels live output as human-review-required. Google API credentials remain server-only Vercel variables.

## API

- POST /api/session: select validated demonstration role; create isolated sandbox if needed.
- GET /api/state: shared state, first 40 source rows, definitions, and isolated benchmarks.
- POST /api/action: discriminated Zod inputs for run, fault, configure, remediate, submit, approve, reject, reset.
- GET /api/metrics: latest run's actual/budget/variance, definition, run ID and approval status; 409 until a run exists.
- GET /api/export?format=csv|xlsx|json|md: source or evidence exports.

All operational endpoints require the opaque HttpOnly session cookie. Mutation endpoints reject a mismatched Origin. No SQL or secrets are accepted from the browser.

## Deployment

Use a single local Node process on loopback. `npm run build && npm start` serves a production bundle locally. A Vercel demonstration requires the Redis setup in README.md and restricted access; freely selectable demo roles do not establish production identity. Future production architecture requires enterprise identity, transactional storage, independently secured audit collection, retention controls, backups, observability and deployment review.

Next.js installation requirements were checked against https://nextjs.org/docs/app/getting-started/installation on 2026-12-14; installed versions are fixed in package-lock.json.

## Decision-driven simulation

`src/domain/transformation.ts` preserves raw scenario records and applies only explicit corrective decisions. `src/domain/simulation.ts` supplies shared repair defaults, ownership, input comparison, and pending-change detection for server and UI. The execution engine records immutable processing snapshots, while review updates the report's approval state and records evidence. `RunResults` and `Investigation` components expose outcomes and decisions separately from scenario configuration.

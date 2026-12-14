# Test strategy

`npm test` executes domain acceptance tests for reproducible balanced data, exact financial arithmetic, normalization, duplicates, evidence, AI output guard, authorization, mandatory controls, maker–checker, audit tampering, materiality, benchmark assumptions and isolation.

`npm run test:e2e` exercises the browser workflow from injected fault through correction, submission, independent approval, XLSX/metric exports, Auditor denial, separate sessions, and cross-origin rejection. Chromium is required. `npm run typecheck` verifies strict TypeScript and `npm run build` checks production compilation.

Tests use scenario ground truth. They do not validate production legal compliance, general LLM reasoning, desktop Excel integration, human effectiveness, or multi-process persistence. Maintain actual test results in IMPLEMENTATION_STATUS.md; never infer a pass from source inspection.

## Guided transformation acceptance

The primary usability test begins on the new welcome page and completes all 12 stages without README access or manual role switching. It deliberately enters the wrong manual amount and tries the wrong normalization rule, verifies a real GET to the governed metric endpoint, inspects separate tool results, applies a control proposal, requests explicit simulated colleague repairs/review, and reaches a persisted comparison that can show negative modeled benefit. It verifies the operational workbench was not mutated and that the learner still cannot call operational approval. A second flow checks mobile layout, resumability, server-enforced stage order and role deep links. Existing workbench tests now enter `/workbench`; their functional assertions are retained.

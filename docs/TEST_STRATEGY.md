# Test strategy

`npm test` executes domain acceptance tests for reproducible balanced data, exact financial arithmetic, normalization, duplicates, evidence, AI output guard, authorization, mandatory controls, maker–checker, audit tampering, materiality, benchmark assumptions and isolation.

`npm run test:e2e` exercises the browser workflow from injected fault through correction, submission, independent approval, XLSX/metric exports, Auditor denial, separate sessions, and cross-origin rejection. Chromium is required. `npm run typecheck` verifies strict TypeScript and `npm run build` checks production compilation.

Tests use scenario ground truth. They do not validate production legal compliance, general LLM reasoning, desktop Excel integration, human effectiveness, or multi-process persistence. Maintain actual test results in IMPLEMENTATION_STATUS.md; never infer a pass from source inspection.

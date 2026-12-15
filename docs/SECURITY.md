# Security and privacy

Synthetic data only. No external AI calls or browser secrets. When configured, the Redis backend transmits session roles and simulation records to the selected storage provider over HTTPS. No automatic record expiry or cleanup is implemented; hosted demos need access protection and usage monitoring. Opaque random session cookies are HttpOnly and SameSite Strict. Role values are validated and stored server-side. The role selector is explicitly a demo identity switch; anyone with application access can choose another role. This is not secure human identity or production segregation of duties.

Threats and controls:

- Unauthorized operational action: server-side role allowlists; Auditor/CFO/Risk cannot mutate or approve.
- Self-approval: report maker and checker identity comparison plus Controller permission.
- Cross-site requests: SameSite cookie and Origin validation on mutations.
- Input tampering: Zod discriminated unions; mandatory control invariants checked server-side.
- Financial manipulation: preserved injected records, deterministic checks, independent final reconciliation gate.
- Unsupported explanation: fixed offline reviewer plus mandatory noncausal publication guard. General prompt injection and arbitrary text are not supported.
- Audit tampering: chained SHA-256 hashes detect changes to individual events. Storage administrators can replace/recompute the entire chain. No external trust anchor exists.
- Session leakage: per-session records and opaque tokens; never expose tokens in exports.

Known limits: no SSO/MFA, real person identity, rate limiting, session expiry, managed retention, encryption-at-rest,  secure audit archive, or production backup/restore. Local files contain synthetic data only. Export is authorized for every demo role. Cookies are always Secure on Vercel; other HTTPS hosts use COOKIE_SECURE=true. Redis credentials stay server-side; provider error bodies are not returned to browsers. Atomic snapshot updates prevent concurrent lost decisions, but are not an independent audit trust anchor. Never expose this demonstration publicly as a production service.

Production requirements: enterprise OIDC with verified identities, policy administration separation, CSRF framework appropriate to hosting, transactional PostgreSQL storage, short-lived sessions, row-scoped authorization, external audit collection, retention policy, vendor risk review, resilience testing, and explicit data-governance approval before external provider use. The optional Gemini assistant is disabled unless `GEMINI_API_KEY` is configured; only in-scope IFRS 18 prompts pass the local gate, and the transmitted context is limited to public case-study data plus derived snapshot values. Provider terms, regional processing, retention and billing must be reviewed before enabling it for anything other than synthetic/public data.

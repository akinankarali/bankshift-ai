# Engineering instructions

Preserve domain/UI separation. Keep money in integer cents. Never silently cleanse injected faults. All user-facing content and comments must be English. Use only synthetic data. Enforce authorization and maker–checker rules on the server. Keep mandatory controls separate from experimental configurations. Do not mark planned features implemented. Run `npm test`, `npm run typecheck`, and `npm run build` after domain/API changes; run browser tests for changed end-to-end flows. Update implementation status with actual results. Do not publish, provision infrastructure, or add external AI transmission without authorization. No additional agent delegation is required.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

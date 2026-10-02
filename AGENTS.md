# Project guidance

Read README.md, docs/STATUS.md and the relevant architecture/rules/testing documentation before non-trivial changes. Inspect current git status and preserve unrelated work.

- Server state is authoritative. Preserve private projections, CAS revisions and action deduplication.
- Keep saved World Tour variants and existing room links compatible.
- Tutorials reuse the real engine; scripted teaching randomness must never enter online actions.
- Run proportionate checks; use npm run typecheck, npm test and npm run build for rule or shared-runtime changes.
- Update the relevant docs and CHANGELOG; only update deployment records after a verified release.
- Never commit credentials, browser cookies, local databases, build output or machine-specific paths.
- GitHub pushes do not deploy Sites. Publishing is a separate authorized operation.

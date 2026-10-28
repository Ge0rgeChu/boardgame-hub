# Sanguosha browser gate

This is a CLI-first, real local-Worker check. It uses the pinned `@playwright/cli@0.1.22`; it does not add `@playwright/test`, change the existing Checks workflow, or point at a production Site.

Use Node 24, installed project dependencies and an installed browser. Build and start the owned local Worker first. Run `db:init:local` **only for a brand-new local database**; skip it when this checkout already has initialized local D1 data. Never reinitialize or reset an existing database to run this gate:

```powershell
npm.cmd run build
# First local setup only; skip for an already initialized local database.
npm.cmd run db:init:local
npm.cmd run start -- --port 4335
```

In another terminal:

```powershell
$env:ISLE_TEST_ORIGIN = 'http://localhost:4335'
$env:SGS_TEST_BROWSER = 'chrome'
node scripts/test-sanguosha-browser.mjs
```

For an optional actual actor-page recording, set `SGS_TEST_VIDEO=1` before running. The same CLI records `flow.webm` at 1366×768/30fps and stops recording before closing its own session. Recording is off in CI and is not a replacement for assertions.

The runner permits only `http://localhost:<port>` or `http://127.0.0.1:<port>`. It creates a unique named room and five isolated contexts, verifies real candidate/private projections, then prepares deterministic physical cards in that **new local room**. The fixture validates the local SQLite path, exact room/host, all five seat IDs/names, CAS revision and card conservation. It never rewrites an older room or fabricates an API success.

The UI flow covers local cancellation, equipment, Slash/Jink, one POST/revision per confirmation, repeated same-revision delivery, explicit restore, reduced motion and offline catch-up without stale animation replay. It also checks the actual fast duration, motion-off text, stored preferences, live-layer input hit testing, and a real committed POST whose browser response is lost. `Element.animate` is observed only for the new `data-card-flight` layer and always calls the real native animation. The gate asserts that normal actions do animate, so a disabled animation implementation cannot pass merely by producing no replays.

The extra `Sanguosha browser gate` workflow runs Chrome for pull requests that touch the Sanguosha UI/engine/API, these browser checks or their dependency inputs. Manual dispatch also permits Firefox or WebKit. It creates its own fresh local D1 on the ephemeral runner. Runtime files live under ignored `.sites-runtime/`; logs and synthetic-room screenshots are under `output/playwright/sgs-browser-<run>/`. CLI output is inspected for `### Error` even when its process reports exit code zero. The runner closes only its own browser session.

This is not a complete five-human match, every-general regression, screen-reader certification or a measured performance benchmark. Only record a browser/workflow as passed after actually running it; adding the workflow does not prove that every listed browser is installed or has passed.

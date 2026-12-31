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
node scripts/test/test-sanguosha-browser.mjs
```

For an optional actual actor-page recording, set `SGS_TEST_VIDEO=1` before running. The same CLI records `flow.webm` at 1366×768/30fps and stops recording before closing its own session. Recording is off in CI and is not a replacement for assertions.

The runner permits only `http://localhost:<port>` or `http://127.0.0.1:<port>`. It creates a unique named room and five isolated contexts, verifies real candidate/private projections, then prepares deterministic physical cards in that **new local room**. The fixture validates the local SQLite path, exact room/host, all five seat IDs/names, CAS revision and card conservation. It never rewrites an older room or fabricates an API success.

The UI flow covers local cancellation, equipment, Slash/Jink, one POST/revision per confirmation, repeated same-revision delivery, explicit restore, reduced motion and offline catch-up without stale animation replay. It also checks the actual fast duration, motion-off text, stored preferences, live-layer input hit testing, and a real committed POST whose browser response is lost. `Element.animate` is observed only for the new `data-card-flight` layer and always calls the real native animation. The gate asserts that normal actions do animate, so a disabled animation implementation cannot pass merely by producing no replays.

The extra `Sanguosha browser gate` workflow runs Chrome for pull requests that touch the Sanguosha UI/engine/API, these browser checks or their dependency inputs. Manual dispatch also permits Firefox or WebKit. It creates its own fresh local D1 on the ephemeral runner. Runtime files live under ignored `.sites-runtime/`; logs and synthetic-room screenshots are under `output/playwright/sgs-browser-<run>/`. CLI output is inspected for `### Error` even when its process reports exit code zero. The runner closes only its own browser session.

This is not a complete five-human match, every-general regression, screen-reader certification or a measured performance benchmark. Only record a browser/workflow as passed after actually running it; adding the workflow does not prove that every listed browser is installed or has passed.

## Player modes

Set `SGS_TEST_MODES=1` and run the same browser runner for the separate six-case mode gate. It creates new 4/10-player identity rooms plus duel, landlord, 2v2 and 3v3 rooms using isolated contexts. It drives the real mode selector, draft/bidding/lineup controls, first-side choice, a commander handoff, explicit restore, and 1366/390px layouts. It uses normal API dealing and no SQLite fixture. The workflow runs both gates; unset the flag to return to the original five-seat motion gate.

`ISLE_TEST_ORIGIN=http://localhost:4335 node scripts/test/test-sanguosha-modes-api.mjs` separately exercises all identity counts, alternate six/eight-player roles and four standalone modes through real authenticated HTTP, complete games, private projections, CAS/dedup, restores and rematches. It is restricted to local HTTP origins and new named rooms, and never reads or edits the database directly. This regression driver is not product AI, player strategy, balance testing or production full-match certification.

For these longer gates on the pinned Wrangler 4.92 runtime, start the already-built app with `node scripts/test/start-sanguosha-qa.mjs 4340` and point `ISLE_TEST_ORIGIN` at that port. This uses the same app and persisted local D1 with `dev.inspector:false`, which isolates the known headless InspectorProxyWorker buffer leak ([Cloudflare #14191](https://github.com/cloudflare/workers-sdk/issues/14191), fixed upstream in Wrangler 4.100). It neither increases heap limits nor disables application checks. Initialize schema only for a confirmed brand-new local database. Production deployments do not include this local inspector proxy.

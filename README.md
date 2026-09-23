# ISLE · 海屿棋局

An unofficial, original-art web implementation of CATAN's 3–4 player base game. Chinese interface, interactive tutorial, private hands, invitation links, and persistent online rooms. No account or installation is required for players.

## Play

Create a room with a nickname, share its invitation link, and have friends join from their own browsers. Everyone marks themselves ready; the host starts with at least three players. The interactive tutorial is available from the home screen.

The guest seat is bound to an HttpOnly browser cookie. Refreshing or returning in the same browser restores it. Clearing browser data, switching browsers, or using another device does not transfer that seat. Rooms have no turn timeout or automatic replacement player; keep the original browser available during a game.

## Included rules

Random 19-tile board with separated 6/8 tokens, nine harbors, forward/reverse setup, finite resource bank and pieces, production, seven/discard/robber/steal, player and maritime trade, every base development card, longest road, largest army, and victory at ten points on the player's turn. Trading and building may be interleaved. The bank's remaining cards are displayed as a digital convenience.

This release has no expansions, spectator mode, public matchmaking, or solo AI opponent. Tutorial resources and dice are explicitly scripted teaching examples. Artwork is original; this is not an official CATAN product.

Rules references: [official rules](https://www.catan.com/understand-catan/game-rules), [base rules and almanac](https://www.catan.com/sites/default/files/2021-06/catan_base_rules_2020_200707.pdf), and [official FAQ](https://www.catan.com/faq/basegame).

## Architecture

- React/TypeScript with Vinext and Cloudflare Worker output.
- `lib/game.ts`: server-authoritative rule engine and private player projection.
- `lib/board.ts`: shared board geometry and random layout generation.
- `app/api/game/route.ts`: cookie-based guest seats, input checks, revision compare-and-swap writes, action deduplication, and polling.
- D1 stores complete room state. Clients receive only their own cards and public opponent counts; no game state is trusted from clients.
- `components/`: SVG board, lobby, play table, dialogs and eight-step tutorial.
- `public/terrain-atlas.webp`: original generated terrain art. Motion respects reduced-motion settings; audio is opt-in.

## Development

Node.js >= 22.13 is required. Use `npm run install:ci` to install the locked dependencies, then `npm run build`. Before the first local preview, apply the schema once:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_moaning_bullseye.sql
npm run dev
```

Local preview uses port 5173. `npm start` previews the built Worker. Production uses Sites hosting and the logical D1 binding in `.openai/hosting.json`; the build carries versioned migrations into its deployment archive. Do not run schema creation inside application requests.

## Verification

```sh
node node_modules/typescript/bin/tsc --noEmit
node scripts/test-rules.mjs
node scripts/test-api.mjs
```

The API suite requires the local preview and migrated D1. It creates test rooms on localhost. The rule suite includes 17 targeted cases and 12 complete simulated games inside one simulation test, checking resource conservation after every action. HTTP checks use independent guest cookies for simultaneous joins, hand privacy, deduplicated actions, stale revisions, invalid origins and reconnection. Manual browser checks cover the tutorial, lobby, setup, dice, trading dialog and mobile layout. These checks do not constitute a large-scale load test.

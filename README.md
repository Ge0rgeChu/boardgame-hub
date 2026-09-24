# ISLE · 海屿棋局

An unofficial, original-art web implementation of CATAN's 3–4 player base game. Chinese interface, interactive tutorial, private hands, invitation links, and persistent online rooms. No account or installation is required for players.

## Play

Create a room with a nickname, share its invitation link, and have friends join from their own browsers. Everyone marks themselves ready; the host starts with at least three players. The interactive tutorial is available from the home screen.

The guest seat is bound to an HttpOnly browser cookie. Refreshing or returning in the same browser restores it. Clearing browser data, switching browsers, or using another device does not transfer that seat. Rooms have no turn timeout or automatic replacement player; keep the original browser available during a game.

The guided voyage has 30 steps across five chapters, with two scripted friends. It uses the same rule engine as online play, fixes dice and selected teaching setups, and covers setup, shared production, building, cities, offers/counteroffers, harbors, secret purchases, old/new cards, sevens, multiple discards, robbery, blocked production, bank shortages, both awards, and victory. Players can resume a lesson or revisit a chapter. Knight and victory-point cards are practiced; all five card types have illustrated instructions in the searchable ten-chapter manual.

The tutorial renders the actual multiplayer table, including every legal board location, building toolbar, private hand, offers, chat and real trade/card/discard dialogs. Red rings indicate the current target; other actions give a hint without changing the scenario. Discards remain freely selectable. Scripted friends automatically place pieces, roll, build, trade and end turns, with simulated table chat. Harbor sails use resource colors, icons, names and ratios; clicking a harbor explains its exchange and highlights its coastal endpoints. The robber has a distinct marker and blocked-terrain overlay with a readable dice token.

Production animations follow one source tile at a time. Each resource flight lasts 1.9 seconds, with a short stagger between recipients and a pause before the next tile. The highlighted terrain and receipt badges follow that batch. Tutorial turns wait for the full sequence; the next-step button gains a red ring once ready. Reduced-motion mode shows the payout summary without flights.

Dice make a single staggered throw and bounce, then show both server-provided faces for 1.6 seconds before production. White/gold labels and a persistent addition readout make each result explicit. The result tray stays inside the viewport on desktop and mobile; sevens reveal their dice before the discard dialog opens. Gameplay actions wait for the roll and payout presentation to finish. Reduced-motion mode retains the static dice result without tumbling.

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
- `components/`: SVG board, lobby, play table, illustrated cards, searchable rulebook and guided voyage.
- `lib/table-events.ts`: bounded public animation events; never carries private purchased/stolen card identities. Old rooms without events remain compatible.
- `lib/harvest-motion.ts`: shared tile-batch timing for table animations and tutorial progression.
- `lib/tutorial-guide.ts`: independent teaching checkpoints and scripted actions through the real rule engine.
- `public/terrain-atlas.webp` and `public/development-atlas.webp`: original generated terrain/card illustrations. SVG harbors and ocean, 3D dice, resource flights, construction and card reveal animations respect reduced-motion settings; audio is opt-in.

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

The API suite requires the local preview and migrated D1. It creates test rooms on localhost. The rule suite includes 26 tests: 17 rule cases, one simulation test running 12 complete games, three animation-event checks and five guided-voyage checks. It verifies resource conservation after every action, actual paid production, private card identities, every independent teaching checkpoint, rejected off-target actions, real dialog payloads, and the complete thirty-step flow with an alternative discard choice. HTTP checks use independent guest cookies for simultaneous joins, hand privacy, deduplicated actions, stale revisions, invalid origins and reconnection. Browser checks cover the full guided voyage, resource flights, dice, illustrated development cards, individual cost colors, rulebook navigation, and mobile layout. These checks do not constitute a large-scale load test.

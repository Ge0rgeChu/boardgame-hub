# 棋牌室

A no-login board-game collection for friends. The hall includes **WORLD TOUR**, an original-map implementation of classic Monopoly for 2–6 players, and **ISLE**, CATAN for 3–4 players and the 5–6 player paired-turn extension. Existing ISLE invitation links and saved rooms remain compatible.

## World Tour

The forty-space map travels through eight districts: Mediterranean towns, Nordic harbors, Japanese cities, desert markets, Paris, New York, tropical coasts and a future skyline. The board keeps the classic property prices, color groups and rent schedules, with original location names, card prose and artwork. It includes purchases, full-table property auctions, automatic rent, even building/selling, finite 32-house/12-hotel inventory, mortgages and interest, negotiated property/cash/jail-card trades, doubles, all jail exits, both sixteen-card decks, debt resolution, bankruptcy transfers/auctions and the last solvent player's victory.

Create a room, choose a token and send the invitation link to friends. Everyone readies before the host starts. Each browser retains its guest seat through refresh/reconnection. World rooms have nine-character W-prefixed codes; ISLE rooms keep their eight-character namespace. There is no general AI player, public matchmaking, external spectator joining, cross-device seat recovery or offline-player timeout. Bankrupt participants can stay to watch.

The 32-step tutorial uses the actual table and rule engine, with two scripted friends. It retains the real options and trade dialog, highlights the required action and next-step button with red rings, guards changed tutorial payloads, explains each scenario preset, and waits for animations and NPC actions. Six chapter entrances and local progress allow review. The ten-chapter searchable manual also contains all 32 event cards and all 28 property deeds.

The play surface resembles a folding printed board on green felt: larger corners, inward property bands, upright labels and icons on every edge, paper deed cards and raised playing pieces. The center holds two clickable event decks and the live dice, with no city illustration. Visual study: [WS Game Company vintage bookshelf games](https://www.wsgamecompany.com/collections/vintage-bookshelf-games). Reference photography is not shipped. The original city art remains on the hall and entry screen.

Dice throw, settle and reveal before the pawn walks tile by tile. Cash transfers have directional notices and signed player badges. Card reveals, buildings and ownership markers complete the table feedback. Small screens can switch between the full map and a larger board contained in a horizontal scroller. Reduced-motion settings retain readable results.

### Deliberate online differences

- Rent is automatic and the starting seat is random. Property auctions use explicit bids and irrevocable passes, without a timer.
- Building stock is finite, but competing requests for the last buildings are resolved by server order; building-shortage auctions are not implemented.
- Trading mortgaged property retains its mortgage and charges immediate 10% interest; later redemption also costs 10%. Redemption before transfer is available. Bankruptcy inheritance offers immediate redemption or retention. Fractional interest rounds up to a whole game coin.
- No free-parking jackpot, player loans or optional shortened-game house rules.

Rules references: [Hasbro classic instructions](https://instructions.hasbro.com/en-us/instruction/monopoly-board-game-classic-game-with-storage-tray-and-larger-tokens-family-games-8) and [Hasbro rules booklet](https://www.hasbro.com/common/instruct/monins.pdf). This version uses fixed 200 income tax and 100 luxury tax. It is an unofficial original-art project.

### World architecture and checks

- `lib/world/game.ts`: server-authoritative immutable engine, public projection, finite inventory and pending-resolution state machines.
- `lib/world/data.ts`: original map/card content, prices and board coordinates.
- `app/api/world/route.ts`: guest cookies, hidden shuffled decks, bounded receipts, revision compare-and-swap, concurrent joins, server randomness and origin checks; reuses the existing D1 rooms table without a schema migration.
- `components/game-hall.tsx` and `components/world/`: hall, lobby, table, manual and actual-table tutorial.
- `lib/world/tutorial.ts` and `lib/world/motion.ts`: lesson checkpoints, payload guards, scripted friends and shared presentation timing.
- `public/world-city.webp`: original city artwork generated with the built-in image tool, compressed to WebP.

Run `node scripts/test-world.mjs` for 18 rule/tutorial tests, including all cards, all 32 lesson scenarios, two full games from fresh boards, six games with seeded estates for development/insolvency coverage, mortgage rounding and conservation invariants after every simulation action. Run `node scripts/test-world-api.mjs` with a migrated local preview; it defaults to port 5174 or accepts TEST_ORIGIN. Independent guest identities cover concurrent joins, unique tokens, lobby host replacement, capacity, authorization, readiness, real dice, reconnection, idempotency, stale writes, origin rejection and ISLE room compatibility.

Browser acceptance traversed all 32 lessons to victory, including the actual trade form and rejected altered offer; checked 390px layout, zoom containment, card/deed catalogs, normal/reduced motion, multiplayer host/start/refresh and the ISLE entrance. Type checking, production build and the existing ISLE rule suite are also run before release. No large-scale load test has been performed.

---

# ISLE · 海屿棋局

An unofficial, original-art web implementation of CATAN's 3–4 player base game and 5–6 player paired-turn extension. Chinese interface, interactive tutorial, private hands, invitation links, and persistent online rooms. No account or installation is required for players.

## Play

Create a room with a nickname, share its invitation link, and have friends join from their own browsers. Everyone marks themselves ready; the host starts with at least three players. The interactive tutorial is available from the home screen.

The guest seat is bound to an HttpOnly browser cookie. Refreshing or returning in the same browser restores it. Clearing browser data, switching browsers, or using another device does not transfer that seat. Rooms have no turn timeout or automatic replacement player; keep the original browser available during a game.

The guided voyage has 30 steps across five chapters, with two scripted friends. It uses the same rule engine as online play, fixes dice and selected teaching setups, and covers setup, shared production, building, cities, offers/counteroffers, harbors, secret purchases, old/new cards, sevens, multiple discards, robbery, blocked production, bank shortages, both awards, and victory. Players can resume a lesson or revisit a chapter. Knight and victory-point cards are practiced; all five card types have illustrated instructions in the searchable ten-chapter manual.

The tutorial renders the actual multiplayer table, including every legal board location, building toolbar, private hand, offers, chat and real trade/card/discard dialogs. Red rings indicate the current target; other actions give a hint without changing the scenario. Discards remain freely selectable. Scripted friends automatically place pieces, roll, build, trade and end turns, with simulated table chat. Harbor sails use resource colors, icons, names and ratios; clicking a harbor explains its exchange and highlights its coastal endpoints. The robber has a distinct marker and blocked-terrain overlay with a readable dice token.

Production animations follow one source tile at a time. Each resource flight lasts 1.9 seconds, with a short stagger between recipients and a pause before the next tile. The highlighted terrain and receipt badges follow that batch. Tutorial turns wait for the full sequence; the next-step button gains a red ring once ready. Reduced-motion mode shows the payout summary without flights.

Dice make a single staggered throw and bounce, then show both server-provided faces for 1.6 seconds before production. White/gold labels and a persistent addition readout make each result explicit. The result tray stays inside the viewport on desktop and mobile; sevens reveal their dice before the discard dialog opens. Gameplay actions wait for the roll and payout presentation to finish. Reduced-motion mode retains the static dice result without tumbling.

ISLE gameplay defaults to a larger readable canvas, with larger number tokens, harbor labels and placement hit areas. The same controls work in the tutorials: switch to the complete island, restore the readable view, or zoom further. Oversized boards scroll inside their own viewport, preserving the viewed center when zooming; no terrain or rule counts change. Harbor explanations stay on screen.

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
- `public/terrain-atlas.webp` and `public/development-atlas.webp`: original generated terrain/card illustrations. SVG harbors and ocean, 3D dice, resource flights, construction and card reveal animations respect reduced-motion settings; audio defaults on after a browser user gesture and respects a saved mute preference.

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

### ISLE table feedback and rematches

Building locations now show a cancellable ghost preview, cost and effects before confirmation, including tutorial and free placements. Trades show the local player's give/get direction and current shortages. A roll receipt remains after animations with actual payouts and server-captured blocked/shortage counts; older room events remain compatible. Waiting text names outstanding actors and discard counts. Finished games reveal a score breakdown, and the host can reset the same room to a fresh lobby. Seats, revision and deduplication receipts survive; resources, deck, buildings, readiness and awards reset. One public final recap remains available in the next lobby.

The ISLE suite now includes 29 checks, with rematch authorization/reset/readiness, score arithmetic and payout-diagnostic coverage. No database migration is required.

### ISLE timed play and responses

New rooms default to 120-second turns and 60-second mandatory steps. Hosts can choose 30–900 seconds or unlimited, with separate 30–180-second discard/robber/free-road deadlines before starting. Server timestamps and compare-and-swap writes govern expiry; polling advances one expired phase at a time. Regular time pauses during mandatory steps and roll presentations. Expired regular turns finish after required actions; expired mandatory steps complete legally and resume the remaining turn. Offline rooms advance on the next authenticated request, without simulating hours of absent turns. Legacy rooms and tutorials remain untimed.

Recipients can reject an offer once, exposing only names/counts to the table; rejection neither moves resources nor reveals hands. Discard selection displays owned, selected and retained counts. Production randomness uses cryptographic uint32 draws with rejection sampling, avoiding integer bucket bias; development cards are shuffled once and drawn without replacement. Tutorial randomness remains injected and scripted.

The current ISLE suite has 41 checks, including exact dice outcomes, a 180,000-roll empirical check, timed setup/normal/special phases and offer responses. `node scripts/test-session-api.mjs` additionally tests concurrent timeout observers, late actions, unauthorized reads and duplicate rejections against a local SQLite test room. Use the already migrated localhost preview; this helper refuses remote origins. World Tour retains its independent 18-check suite. Browser verification covers default-on audio activation, actual Web Audio nodes, a custom 90/45-second room, discard selection and 390px layout, and the rejection count changing from 0/2 to 1/2.


## ISLE 5–6 player extension

Choose Base (3–4) or Paired (5–6) when creating a room. Expanded rooms need at least five ready players and use 30 hexes, 11 ports, 24 resource cards per type and 34 development cards. Each primary turn is followed by an action-only turn for the player three seats clockwise. That player may build, bank/harbor trade and play an old development card, but cannot roll or trade with players. Both roles have independent full clocks and can win immediately at 10 points. `Game.turn` advances per role to track development-card age; the UI displays paired round numbers.

The dedicated 11-step expansion course assumes the base game is familiar. It teaches handoffs, restricted trade, development-card timing and secondary victory using the real table and five scripted friends. The base 30-step course is unchanged. All checkpoint presets are disclosed.

Rule reference: CATAN 2025 5–6 rulebook. Terrain and harbor randomization are retained; number tokens use this site's shuffled/no-adjacent-red layout rather than the official extension's letter-order spiral. Five-player variable setup has no inactive sixth player's buildings. This is an unofficial original-art game.

Validation: `node scripts/test-rules.mjs` includes exact expansion supply/topology, both seating cycles, trade guards, card timing, independent clocks, privacy/rematch, tutorial checkpoints, and four complete expanded game simulations, alongside the existing base rules.

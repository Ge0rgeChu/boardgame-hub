# 棋牌室

A no-login board-game collection for friends. The hall includes **WORLD TOUR**, an original-map Monopoly / Go to Jail adaptation for 2–6 players, and **ISLE**, CATAN for 3–4 players and the 5–6 player paired-turn extension. Existing ISLE invitation links and saved rooms remain compatible.

## Print edition

The October 1 ISLE feedback update removes overlapping construction-cost icons and replaces font-dependent probability dots with centered SVG circles. The sound switch has a sliding thumb, animated speaker waves and a reduced-motion fallback. Other turns use a quiet descending cue; your turn uses a louder ascending chime; personal discard, robber, theft and required-road prompts use a distinct double alert. An unresolved required prompt repeats once after 12 seconds. The same visible table state drives both online and tutorial audio: dice finish before discard alerts, completed prompts cancel their reminders, and polling does not replay cues. Saved mute preferences remain honored; enabling sound plays a short preview. The original cues use local Web Audio synthesis with no audio downloads, following [MDN's user-gesture guidance](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices). Rules, probabilities, storage and World Tour behavior are unchanged.

The October 1 visual follow-up keeps each resource illustration square at desktop and mobile widths, adds an original engraved sea behind the ISLE board, and replaces the six World Tour pawn symbols with matching painted-metal miniatures. The approved pewter shapes now have distinct enamel colors: blue/ivory sailboat, orange tabby, red/ivory rocket, green racing car, plum/gold balloon and teal swallow. Shared token artwork appears in the picker, lobby, roster and board; crowded spaces use smaller pieces arranged in rows with player-colored bases. The full-board default and existing movement/reduced-motion behavior remain. The active sea and colored-token WebP assets total 351,292 bytes; originals and exact generation prompts are in `../outputs/visual-refinement/`. TypeScript, production build and whitespace checks passed for the layout revision. The subsequent color-only asset swap retains the transparent 3-by-2 atlas layout and passed image metadata, asset loading, whitespace and desktop/390px browser checks. Browser checks covered resource production, tutorial progression, pawn movement, all six choices, six players on one space, and 390px fit/readable views without page overflow. Rules, APIs and stored rooms are unchanged; the full rule suites were not rerun for this visual-only follow-up.

The September 30 revision covers the hall, both entries and lobbies, actual game tables, hands/cards, trades, discard and target forms, results, tutorials and manuals. `app/tabletop.css` styles the hall and entries; `app/playing-print.css` carries the shared paper-and-ink playing surfaces. Game geometry, default board views, probabilities, rule behavior, storage and audio preferences are unchanged. The CATAN hall-return control is now inside its header. Both tutorials have a save-and-exit control.

Four original built-in image_gen assets are integrated as 1200 × 800 WebP: `world-print.webp` and `isle-print.webp` for the hall/entries, `terrain-print.webp` for all six terrain types and resource hands, and `development-print.webp` for the five development cards and their back. The atlas cell order, resource distinctions, number tokens, geometry and interaction targets are preserved. Originals and exact prompts are kept in `../outputs/print-art/`. Functional icons remain vector: bricks use a brick wall, wool a spool, and all 31 World Tour card effects have dedicated Lucide symbols shared by the hand, card dialog and manual.

Typography is now self-hosted Noto Serif SC for titles/card names and Noto Sans SC for body text, controls and stable-width figures. Shared tokens replace the previous mixture of system Songti/YaHei, Georgia and monospace families across both games. Four variable WOFF2 subsets total about 0.74 MB and load by Unicode range with visible fallback text. No runtime font CDN request or player installation is needed. `public/fonts/README.md` records official sources, OFL licenses and the regeneration command for future Chinese-copy additions; player names/chat outside the interface subset use system fallbacks.

Visual references: [WS Game Company's printed bookshelf games](https://www.wsgamecompany.com/products/monopoly-vintage-bookshelf-edition) informed the restrained type/border treatment; [Josh W. Comeau's shadow article](https://www.joshwcomeau.com/css/designing-shadows/) informed consistent, shallow elevations. No reference photographs or third-party CSS were copied into the site. The existing favicon geometry now uses the paper/ink/vermilion palette; social-preview metadata is unchanged.

Copy review removes ornamental headings and unexplained English card labels, corrects the tutorial's trade directions to the current give/receive display, explains automatic timeout discard accurately, and replaces “mature cards” phrasing with when cards are usable. World manuals now explain an empty search and offer to clear filters. Discard card buttons expose selected state, and debt text explicitly says when cash is sufficient. Card effects, quantities and rule exceptions are retained.

Validation: all 87 existing rule/tutorial tests passed (51 ISLE, 18 classic World, 18 Go to Jail), as did TypeScript and production build. Browser checks covered desktop and 390px layouts, actual placement, development cards, production dice, robber/discard, resource trade, World movement cards/building, responses, discard, mortgage/debt and scoring; both manuals and local room creation/recovery were also checked. Mobile resource counters use three columns. Pale inherited labels and dice totals were corrected for paper backgrounds. These are representative UI checks, not a new exhaustive traversal of every lesson or multiplayer load test.

Preview from this checkout: `node scripts/run-framework.mjs dev --port 4317`. The former 5174 port currently returns Windows EACCES; 4317 works. Keep the migrated local D1 state; do not reapply its schema.

## World Tour: landing development and Go to Jail cards

New rooms use a versioned adaptation of Monopoly and the physical Go to Jail expansion. Existing unversioned rooms continue with the classic engine. The original forty-space world map and all classic property prices, building costs and rent schedules remain. Everyone starts with 1500 and two usable normal cards; there are 32 normal and 12 super cards, representing all 31 effects.

- Ordinary development requires landing on a street already owned at arrival. Pay for at most one level per landing; no complete-set or even-building prerequisite. A just-purchased property cannot be developed on that landing. Movement cards can create a real landing opportunity.
- Complete color groups double rent at every building level. Rent Hike does not multiply an existing double. Creative Zoning provides up to two free houses (maximum four); The Long Con provides a free hotel. These explicit card exceptions permit remote development, with finite stock of 32 houses and 12 hotels.
- Chance and Community Chest locations use the six-face Escape and Heist dice. Former tax spaces send players to ordinary jail. Normal bail is 100; super bail is 300 to the sender or all cards earned during this imprisonment, provided none were spent or transferred. Entry grants a card, two later stays may grant one each, and the following turn must exit. There is no doubles-based jail exit.
- Newly acquired cards mature on the recipient's next normal turn, not during a doubles reroll. The optional physical beginner hand limit of six is enforced at normal-turn end. Active cards, response cards, targets, nested counters, mortgage reception, Caper choices and debt continuations all use the authoritative engine.
- Counter windows last 20 seconds and may finish sooner when everyone passes. Each new counter creates a fresh window. An authenticated poll or action settles expiration with revision CAS; all-offline games resume at the next request. Turns, choices and auctions have no automatic player or timeout.
- First confirmed bankruptcy or ten complete table rounds after all deeds first become owned ends the game. The trigger round completes first. Solvent players compare cash + full unencumbered/half mortgaged printed property values + original building costs - outstanding bail. Ties compare cash then unmortgaged printed values, then share victory.
- Cash, developed deeds and mature cards can be traded. Buildings follow deeds. Mortgage reception offers immediate redemption or interest-only retention. Hidden opposing hands cannot be selected in the form: the holder can originate an offer including their cards. Pickpocket draws an actual random banknote; private note inventories start with the fixed classic 27-note / 1500 allocation and use bank change.

The searchable twelve-chapter manual documents the rules, all 31 card faces and all 28 property price/rent schedules. The 38-checkpoint tutorial uses the real table and engine with two scripted friends, all normal options, red action/next-step guides and disclosed scenario setups. Original paper board geometry, upright labels, cash/pawn/dice animations and contained mobile zoom remain. Card art uses original vector symbols and paper textures; no licensed card artwork is shipped.

These are deliberately adapted rules, not a claim of being the official expansion. In particular, landing-based development, all-level set multipliers, non-stacking doubles, the ten-round ending, asset scoring and explicit online timing are local changes. Fixed card amounts and classic price schedules are retained. Automated simulations are correctness checks, not proof of human balance.

### Board readability and UI acceptance

The adapted table defaults to the full-board overview. The optional readable view uses a board at least 960 CSS pixels wide inside a bounded, keyboard/touch-scrollable viewport. Stepped zoom, a return-to-your-token control and movement following preserve the forty-space geometry. Wide desktop layouts can use up to 1640 pixels. No game prices or rules change.

The September 27 UI audit traversed all 38 tutorial checkpoints through actual controls, opened all 31 card forms, exercised target types and cancellation, checked manual scroll/search/catalogs, private card offers, chat, room creation/rejoin/refresh and rematch. Fixed clearing a Robbery target, unavailable-building actions, stale trade submission, and a clipped jail-corner caption. Local QA fixtures remain ignored and are restricted to a newly created test room. This is functional coverage, not a claim that every possible multiplayer interleaving was browser-tested.

### Architecture and validation

- `lib/world/classic.ts`: preserved original engine for existing rooms and classic regression tests.
- `lib/world/game.ts`: version dispatcher; API creation explicitly calls `createJail`.
- `lib/world/jail.ts`, `jail-types.ts`, `jail-cards.ts`, `banknotes.ts`: immutable adapted engine, finite cards/buildings, response stack, debt/task continuations, private state projection and virtual banknotes.
- `app/api/world/route.ts`: guest seats, hidden hands/decks/notes, request receipts, CAS and server-side response expiration. The existing D1 rooms table stores versioned JSON; no schema migration.
- `components/world/jail-table.tsx`, `jail-manual.tsx`, `lib/world/jail-guide.ts`: actual table, card/target/response/trade UI, full manual and tutorial. Legacy tables/manuals remain available for legacy rooms.

Run `node scripts/test-jail.mjs` for adapted rules, all 31 effects, counters, privacy, card maturity, debt funding, prison provenance, tutorials, scoring and twelve complete 2/3/4/6-player production-engine games. These games exercise all card types while checking money, note, card and building conservation after every action. `node scripts/test-world.mjs` retains eighteen classic checks and eight complete games. `node scripts/test-rules.mjs` covers the unchanged ISLE rules and expansion.

With a migrated local preview at port 5174, `node scripts/test-world-api.mjs` covers independent identities, concurrent joins, capacity, reconnection, replay protection and ISLE compatibility. `node scripts/test-jail-api.mjs` additionally verifies hand/note/readiness privacy, concurrent duplicate responses, stale requests and real 20-second timeout CAS. Set TEST_ORIGIN to use another local preview. No load-test claim is made.

Reference material: [Hasbro Go to Jail](https://instructions.hasbro.com/en-us/instruction/monopoly-go-to-jail), [classic printed instructions](https://www.hasbro.com/common/instruct/monins.pdf), and [physical card photos/counts](https://www.geekyhobbies.com/monopoly-go-to-jail-expansion-rules/). Chinese card descriptions are original paraphrases. Original-map, unofficial friends-only board game; no real-money stakes.

---

# ISLE · 海屿棋局

An unofficial, original-art web implementation of CATAN's 3–4 player base game and 5–6 player paired-turn extension. Chinese interface, interactive tutorial, private hands, invitation links, and persistent online rooms. No account or installation is required for players.

## Play

Create a room with a nickname, share its invitation link, and have friends join from their own browsers. Everyone marks themselves ready; the host starts with at least three players. The interactive tutorial is available from the home screen.

The guest seat is bound to an HttpOnly browser cookie. Refreshing or returning in the same browser restores it. Clearing browser data, switching browsers, or using another device does not transfer that seat. Hosts can enable a turn clock and set separate deadlines for required choices. Expiration completes required actions and ends the turn; it does not create a replacement player. Keep the original browser available during a game.

The base tutorial has 30 steps across five chapters, with two scripted friends. It uses the same rule engine as online play, fixes dice and selected teaching setups, and covers setup, shared production, building, cities, offers/counteroffers, harbors, development-card purchases, old/new cards, sevens, multiple discards, robbery, blocked production, bank shortages, both awards, and victory. Players can resume a lesson or revisit a chapter. Knight and victory-point cards are practiced; all five card types have illustrated instructions in the searchable eleven-chapter manual. The separate eleven-step expansion tutorial teaches the differences for players who already know the base game.

The tutorial renders the actual multiplayer table, including every legal board location, building toolbar, private hand, offers, chat and real trade/card/discard dialogs. Red rings indicate the current target; other actions give a hint without changing the scenario. Discards remain freely selectable. Scripted friends automatically place pieces, roll, build, trade and end turns, with simulated table chat. Harbor sails use resource colors, icons, names and ratios; clicking a harbor explains its exchange and highlights its coastal endpoints. The robber has a distinct marker and blocked-terrain overlay with a readable dice token.

Production animations follow one source tile at a time. Each resource flight lasts 1.9 seconds, with a short stagger between recipients and a pause before the next tile. The highlighted terrain and receipt badges follow that batch. Tutorial turns wait for the full sequence; the next-step button gains a red ring once ready. Reduced-motion mode shows the payout summary without flights.

Dice make a single staggered throw and bounce, then show both server-provided faces for 1.6 seconds before production. White/gold labels and a persistent addition readout make each result explicit. The result tray stays inside the viewport on desktop and mobile; sevens reveal their dice before the discard dialog opens. Gameplay actions wait for the roll and payout presentation to finish. Reduced-motion mode retains the static dice result without tumbling.

ISLE gameplay defaults to a larger readable canvas, with larger number tokens, harbor labels and placement hit areas. The same controls work in the tutorials: switch to the complete island, restore the readable view, or zoom further. Oversized boards scroll inside their own viewport, preserving the viewed center when zooming; no terrain or rule counts change. Harbor explanations stay on screen.

## Included rules

Random 19-tile board with separated 6/8 tokens, nine harbors, forward/reverse setup, finite resource bank and pieces, production, seven/discard/robber/steal, player and maritime trade, every base development card, longest road, largest army, and victory at ten points on the player's turn. Trading and building may be interleaved. The bank's remaining cards are displayed as a digital convenience.

The 5–6 player paired-turn extension is included. Spectator mode, public matchmaking and solo AI opponents are not included. Tutorial resources and dice are explicitly scripted teaching examples. Artwork is original; this is not an official CATAN product.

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

## 航海家九场景（2026-10-02）

每局选择一个场景，全部支持 3–6 人。原有新海岸、群岛、迷雾群岛、穿越沙漠之外，加入遗忘的部族（海上礼物与港口迁移）、卡坦布匹（村落贸易与布匹得分）、海盗群岛（战船、巡航舰队与要塞）、卡坦奇迹（独占建筑和四级竞赛）、新世界（随机地形与轮流放港口）。依据 CATAN 2025 Seafarers 及 5–6 Player 规则；不包含另售 Legend of the Sea Robbers。

新世界采用数字版随机开图，未提供手工地图编辑器。教程以会玩基础版为前提，共 53 个实战检查点、两个模拟朋友；手册 15 章。教程准备局面和示范骰点明确标出；在线对局继续使用服务器安全随机数。私人部族奖励牌不会发送给其他玩家。

验证命令：`node scripts/test-seafarers-advanced.mjs`、`node scripts/test-seafarers.mjs`、`node scripts/test-rules.mjs`；本地 HTTP 集成另运行 `ISLE_TEST_ORIGIN=http://localhost:4317 node scripts/test-seafarers-api.mjs`。新场景覆盖真实初始化、特殊动作和结束条件，原有场景覆盖完整模拟对局；这些是正确性检查，不是所有人类策略的平衡性证明。既有保存的四场景对局兼容，不迁移房间数据。

# 棋牌室

A no-login board-game collection for friends. The hall includes **WORLD TOUR**, an original-map Monopoly adaptation with Chance, Community Chest and restrained items for 2–6 players, and **ISLE**, CATAN for 3–4 players and the 5–6 player paired-turn extension. Existing ISLE invitation links and saved rooms remain compatible.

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

## World Tour: Chance, Community Chest and restrained items (v2)

New rooms and host rematches use `j.version=2`. Unversioned classic rooms and existing `j.version=1` rooms keep their saved rules, cards and manual. The shared engine branches explicitly on version; no database migration or active-room conversion is required. New games start with 1500 and **zero items**. The original 40-space board, property prices, finite 32-house/12-hotel stock and full-board default remain.

- Chance and Community Chest each contain 24 physical cards: 16 classic effects, 4 item rewards and 4 additional events. Each deck is independently shuffled with server cryptographic randomness, drawn from the top and cycled to the bottom; held free-jail cards are the exception. Private ordinary item identities and all shuffled order remain server-only.
- Eight additional events: airline compensation +50, luggage fee -50, forward three, choose +25 or forward 1–3; neighbor help +50, animal rescue -25, community fair +25, local-shop cashback +25. Community themes reference [Hasbro's 2021 announcement](https://hasbro.gcs-web.com/node/32896); effects, amounts and Chinese writing are our own adaptations, not a claimed reproduction of those editions. The four travel events are original additions.
- Only the four reward events in each deck grant ordinary items. No starting, visiting, passing-jail, entering-jail or staying-jail cards. Initial reward share is 4/24 (16.7%), changing when a free-jail card is held. Empty item supply skips the award without manufacturing cards or cash.
- Eight ordinary effects / 21 physical cards: objection (3), building permit (3), purchase voucher (3), short trip (3), pickpocket (2), rent relief (3), railway trip (2), fixed bank rebate (2). All super cards, super jail, forced deed acquisitions/exchanges, free hotels and unbounded cash swaps are absent from v2.
- One active item per normal turn, including movement, discounted purchase and building. A cancelled active item still consumes its card and allowance; doubles do not reset it. Acquired/transferred ordinary cards wait until the recipient's next normal turn. Rent and counter responses are separate. Free-jail event cards may be used or traded immediately. End-turn hand limit is six, including retained cards; discards return to the appropriate supply.
- Purchase voucher discounts the currently landed unowned property by 50. Permit remotely builds exactly one house at normal cost minus 50, maximum four houses. Short trip only moves forward 1–6. Pickpocket takes at most 50 in available cash from one opponent, without forcing debt. Rent relief subtracts up to 100 once per rent bill. Objection only cancels the preceding item. Railway trip uses normal purchase/rent rules; bank rebate is always 50 regardless of player/asset count.
- Classic jail: pay 50 or use a retained free-jail card before rolling; otherwise try doubles. Successful doubles move once without a reroll. On the third failure, pay 50 (with debt continuation if needed) then move by those dice. Taxes are 200/100. No super jail. Full-color groups double **only undeveloped street rent**; developed rent follows the printed deed, so the 2000 hotel stays 2000.
- The accepted landing-based paid construction rule remains: one level after landing on a street already owned; no set/even-building requirement. Developed deeds may be voluntarily traded. First bankruptcy or ten complete rounds after all deeds first become owned triggers asset scoring; held jail penalty is 50. These retained house rules are explicitly documented as unofficial.
- Item/rent response windows allow early all-pass or 20-second server expiry with CAS; a rent bill settles immediately if the tenant has no eligible relief. Other actions and auctions remain untimed. Counters, debt, auctions, private banknotes and reconnect receipts retain the existing validated infrastructure.

The updated eleven-chapter manual includes all 48 event cards, eight item faces, sources and 28 deeds. The 40-checkpoint tutorial uses the same real UI and engine with two scripted friends, disclosed setups, full controls and red action/next guides. Event faces use the established paper/ink design and local Lucide symbols, with a compact last-event panel next to the action controls. Original painted token art and ISLE presentation remain.

### Architecture and verification

- `lib/world/balanced-cards.ts`: event definitions and bounded item pool; distinct item IDs protect existing room meanings.
- `lib/world/jail.ts`: shared v1/v2 engine, explicit variant guards and immutable action processing. `game.ts` dispatches unversioned rooms to classic; API creation uses `createBalanced`.
- `balanced-guide.ts`, `balanced-manual.tsx`, `event-face.tsx`: revised tutorial/manual/event UI. Legacy guide/rules remain in their original files for regression coverage.
- Run `node scripts/test-balanced.mjs`: 26 tests, all 48 events/eight items, private state, debt continuations, every tutorial checkpoint and 15 complete 2–6-player games with card/note/stock invariants.
- `test-jail.mjs`: all 18 existing v1 checks and 12 complete games. `test-world.mjs`: 18 classic checks and eight full games. `test-rules.mjs`: 53 ISLE checks. These are correctness simulations, not human balance or load-test proofs.
- With the already migrated localhost preview, set TEST_ORIGIN=http://localhost:4317 and run `scripts/test-world-api.mjs` and `scripts/test-jail-api.mjs`. They cover independent guests, private state, joining, reconnecting, deduplication, stale revisions and actual 20-second response expiry under concurrent reads. The latter finds a naturally occurring v2 response; it does not alter stored fixtures or dice.
- An independent acquisition-only estimate in `../outputs/event-balance-v2-2026-10-01.mjs` sampled 12,000 tables, 2/4/6 players and pay/wait jail policies. Mean item opportunities per player: 0.84–0.91 by 30 own turns, 1.41–1.51 by 50. Choice events take cash in this model; item use, depleted item supply, economy and bankruptcy are omitted. These results describe reward opportunities, not win rates.

Rules reference: [Hasbro classic instructions](https://www.hasbro.com/common/instruct/Monopoly_Vintage.pdf), [current classic product/instruction catalog](https://instructions.hasbro.com/en-us/instruction/monopoly-board-game-classic-game-with-storage-tray-and-larger-tokens-family-games-8), and [2021 Community Chest announcement](https://hasbro.gcs-web.com/node/32896). Current flat taxes and locally retained construction/endings are identified separately; no licensed card artwork is shipped.

## Seafarers: four scenarios

Each new ISLE room chooses one scenario for the entire match. The classic game remains available. All four scenarios support 3–6 players, with the modern paired-player sequence at 5–6 seats.

| Scenario | Target | Main difference |
| --- | --- | --- |
| Heading for New Shores | 14 | Sail from a home island; first settlement on each foreign island grants two additional points. |
| Four / Six Islands | 13 | Starting settlements determine each player's home islands; other islands grant the first-settlement bonus. |
| Fog Islands | 12 | Reveal bank-shuffled terrain and number tokens by exploration; land pays one discovery resource, gold offers a choice. No settlement exploration bonus. |
| Through the Desert | 14 | The land beyond the desert strip and the separate islands grant regional settlement bonuses. |

Scenario terrain layouts and resource/token supplies follow the 2025 official [Seafarers rules](https://www.catan.com/seafarers) and 5–6 extension. Harbor types are shuffled over the scenario's coastal port positions. The enlarged New Shores home island uses a shuffled terrain/number pool with no adjacent red numbers. Fog terrain and number order remain server-only. These layout choices are documented separately from the classic game's existing random board.

Ships cost one wood and one wool, with a separate fifteen-piece supply. Once per action turn, a player may move an old open-route end ship; closed routes, newly placed ships and pirate-adjacent ships cannot move. Roads and ships join for longest-route scoring only through the owner's settlement or city. Pirate theft targets adjacent ship owners. Gold uses the ordinary resource bank, ordered choices and bank shortages; clocks and personal audio prompts handle choices outside the current player's turn. The Road Building card can place any mixture of two roads/ships.

The separate 26-checkpoint tutorial assumes base-game familiarity, uses the real board/forms with all options visible, red-ring targets and two scripted friends. It covers coastal setup, buying and moving ships, landing bonuses, closed routes, gold cities and choices, sevens/discards, pirate theft, mixed Road Building, island home regions, fog land/sea discoveries and desert routes. Scripted dice and preparation are disclosed. The nine-chapter Seafarers manual explains the four scenarios, development-card differences and paired turns. New original engraved gold/fog artwork matches the existing ocean and terrain prints.

`node scripts/test-seafarers.mjs` checks scenario topology, all seat counts, rule guards, circular/closed routes, bank conservation, privacy, timeouts, tutorial payloads and eight complete three/six-player games. `ISLE_TEST_ORIGIN=http://localhost:4317 node scripts/test-seafarers-api.mjs` checks independent local guests, concurrent capacity, ships/setup, hidden fog order, duplicate handoff, paired restrictions and reconnect. These are correctness checks, not a multiplayer load test.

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

Lobby timer edits now save automatically after valid input, with a server-confirmed summary shared by all seats. Pending, invalid or failed edits block the host's Start button; failures retain the draft for retry or cancellation. Settings writes retry bounded lobby revision conflicts caused by joining/readiness changes. Changed settings reset readiness; submitting unchanged values does not. The accept-trade button uses a dark green/ivory palette and a legible disabled state on the paper surface.

New rooms default to 120-second turns and 60-second mandatory steps. Hosts can choose 30–900 seconds or unlimited, with separate 30–180-second discard/robber/free-road deadlines before starting. Server timestamps and compare-and-swap writes govern expiry; polling advances one expired phase at a time. Regular time pauses during mandatory steps and roll presentations. Expired regular turns finish after required actions; expired mandatory steps complete legally and resume the remaining turn. Offline rooms advance on the next authenticated request, without simulating hours of absent turns. Legacy rooms and tutorials remain untimed.

Recipients can reject an offer once, exposing only names/counts to the table; rejection neither moves resources nor reveals hands. Discard selection displays owned, selected and retained counts. Production randomness uses cryptographic uint32 draws with rejection sampling, avoiding integer bucket bias; development cards are shuffled once and drawn without replacement. Tutorial randomness remains injected and scripted.

The current ISLE suite has 41 checks, including exact dice outcomes, a 180,000-roll empirical check, timed setup/normal/special phases and offer responses. `node scripts/test-session-api.mjs` additionally tests concurrent timeout observers, late actions, unauthorized reads and duplicate rejections against a local SQLite test room. Use the already migrated localhost preview; this helper refuses remote origins. World Tour retains its independent 18-check suite. Browser verification covers default-on audio activation, actual Web Audio nodes, a custom 90/45-second room, discard selection and 390px layout, and the rejection count changing from 0/2 to 1/2.


## ISLE 5–6 player extension

Choose Base (3–4) or Paired (5–6) when creating a room. Expanded rooms need at least five ready players and use 30 hexes, 11 ports, 24 resource cards per type and 34 development cards. Each primary turn is followed by an action-only turn for the player three seats clockwise. That player may build, bank/harbor trade and play an old development card, but cannot roll or trade with players. Both roles have independent full clocks and can win immediately at 10 points. `Game.turn` advances per role to track development-card age; the UI displays paired round numbers.

The dedicated 11-step expansion course assumes the base game is familiar. It teaches handoffs, restricted trade, development-card timing and secondary victory using the real table and five scripted friends. The base 30-step course is unchanged. All checkpoint presets are disclosed.

Rule reference: CATAN 2025 5–6 rulebook. Terrain and harbor randomization are retained; number tokens use this site's shuffled/no-adjacent-red layout rather than the official extension's letter-order spiral. Five-player variable setup has no inactive sixth player's buildings. This is an unofficial original-art game.

Validation: `node scripts/test-rules.mjs` includes exact expansion supply/topology, both seating cycles, trade guards, card timing, independent clocks, privacy/rematch, tutorial checkpoints, and four complete expanded game simulations, alongside the existing base rules.


## Avalon / Round Table

The hall now includes classic Avalon for 5–10 guests (`?game=avalon`). Create an A-prefixed nine-character room or join through an invitation. Voice is external. Hosts configure optional Percival, Morgana, Mordred and Oberon; Merlin and Assassin are mandatory, and server validation fills exact good/evil counts. Discussion clocks are advisory and never submit secret decisions automatically. Settings are explicitly saved and synchronized to all seats; changes reset readiness.

The server owns cryptographic dealing, private role knowledge, sealed voting, anonymous quest totals, rotating leaders, five rejections, fourth-quest two-fail rules at 7–10 players, and assassination. Public vote history and individual quest cards are deliberately separate. Client responses omit other identities, pending votes, card owners, seat credentials and receipts. Reconnection uses the existing HttpOnly guest cookie; mid-game seat replacement is not supported. CAS updates, bounded retry and actor-scoped request receipts handle simultaneous submissions without double execution. Existing D1 rooms storage is reused without migration.

The real-table tutorial has 21 scripted checkpoints, highlighted allowed actions and next buttons, simulated friends, disclosed setups, and saved progress. Eight manual chapters include all eight role cards. Original lake/council copperplate artwork was generated for this project (`public/avalon-print.webp`); functional symbols use the existing Lucide library. Fonts use the existing licensed Noto sources. Classic Lake Lady, Lancelot and other expansions are not included.

Rules reference: [publisher](https://indieboardsandcards.com/our-games/the-resistance-avalon/) and the original classic rulebook. This is an unofficial original-art adaptation.

Validation: `node scripts/test-avalon.mjs` runs 11 checks, including exact visibility, every tutorial scene, complete games for all seat counts, both assassination outcomes and actual fourth/fifth quest thresholds. `node scripts/test-avalon-api.mjs` creates independent-cookie localhost 5- and 10-player rooms, checks concurrent joins/actions, capacity, synchronized settings, privacy, three quests, assassination deduplication and reconnection. These are functional checks, not a large-scale load or human balance test.


### Illustrated Avalon identities

All eight roles have separate original hand-colored engraving portraits in `public/avalon-roles/`. Identity dialogs and the role manual use the same framed card, with accessible HTML names, faction labels and rules outside the image. Portraits retain their 2:3 proportions; lazy-loaded WebP assets keep the hall and other games light. These illustrations do not change dealing, role knowledge or game rules.

English · [简体中文](README.zh-CN.md)

# Boardgame Hub

![The hub page with Avalon, a Monopoly-style world tour, Catan and Sanguosha](docs/assets/hub-screenshot.webp)

A website for playing board games online with friends. One player creates a room and shares the link or room code, and everyone else joins with a nickname. There is no sign-up.

**Live site:** https://isle-friends-table.q-chu.chatgpt.site/ · also at https://qixuanchu.com/boardgame (separate rooms, see [docs/CLOUDFLARE_HOSTING.md](docs/CLOUDFLARE_HOSTING.md))

## The games

| Game | Players | What's included |
| --- | --- | --- |
| ROUND TABLE (Avalon) | 5-10 | Classic and optional roles, secret votes, quests and the assassination |
| ISLE (Catan) | 2-6 | Base game, the two-player variant, paired turns for 5-6 players, nine Seafarers scenarios |
| WORLD TOUR (Monopoly-style) | 2-6 | Original map, Chance and Fate cards, a small set of items |
| Sanguosha | 2-10 | The classic 25 generals: identity mode, three-general 1v1, Dou Dizhu, 2v2 and 3v3 |

Avalon, Catan and the Monopoly-style game have interactive tutorials, and every game has a rules reference. Avalon players talk over their own voice or video call; the site handles the roles, votes and quests.

## Languages

The site is in English and Chinese. It opens in English and remembers the choice you make with the EN / 中文 switch. The hub and Avalon are fully translated. Catan, the Monopoly-style game and Sanguosha are still in Chinese only, and the hub says so on their cards.

## Rooms and hidden information

Each room has a short code. Players join with a nickname, and a cookie keeps their seat, so a refresh or a dropped connection puts them back at the same table.

The server is the only source of truth. A rules engine checks every action before it is saved. Each player receives a view of the game filtered to what they are allowed to see: their own hand, their own role and the public record, but never another player's cards or a secret vote. The room state is saved with a compare-and-swap on its revision, so two moves sent at the same moment cannot overwrite each other. Other players' browsers pick up changes by polling.

## Tech stack

TypeScript, React 19 and the Next.js App Router, built on Vite with vinext and styled with Tailwind CSS 4. The site runs on Cloudflare Workers with a D1 (SQLite) database accessed through Drizzle ORM.

## Run it locally

Install Node.js 24 and Git, then:

```sh
git clone https://github.com/Ge0rgeChu/boardgame-hub.git
cd boardgame-hub
npm run install:ci
npm run build
npm run db:init:local
npm run dev -- --port 4317
```

Open http://localhost:4317. Run `db:init:local` only for a fresh local database, not when you already have rooms. D1 is simulated locally, so you don't need a Cloudflare account, production database or any keys.

To run the checks that CI runs:

```sh
npm run format:check
npm run typecheck
npm test
npm run build
```

Pushing to GitHub does not publish the site; publishing is a separate step. The developer docs in [docs/](docs/) and [CONTRIBUTING.md](CONTRIBUTING.md) are in Chinese.

## Assets

The illustrations for Avalon, Catan and the Monopoly-style game were made for this project. The Sanguosha artwork in `public/sanguosha/` (general portraits, cards and identity art) belongs to its respective owners. It is used here for a non-commercial fan project and will be removed on request. Sources and licences are listed in [docs/ASSETS.md](docs/ASSETS.md).

This is an unofficial adaptation and is not affiliated with the publishers of Catan, Monopoly, Avalon or Sanguosha.

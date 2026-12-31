import test from "node:test";
import assert from "node:assert/strict";
import {
  apply,
  create,
  player,
  project,
  stock,
  rent,
  liquidValue,
  complete,
  type Game,
  type Action,
} from "../../src/lib/world/game";
import { SPACES, CARDS, GROUPS } from "../../src/lib/world/data";
import { lessons, stepLesson, diceRng, matchesLessonAction } from "../../src/lib/world/tutorial";
function game(n = 3) {
  const g = create("WTEST2345", player("secret-0", "甲"), n, () => 0.4);
  for (let i = 1; i < n; i++)
    g.players.push(player(`secret-${i}`, ["甲", "乙", "丙", "丁", "戊", "己"][i], i));
  g.players.forEach((p) => (p.ready = true));
  g.phase = "roll";
  return g;
}
function act(g: Game, a: Action, p = g.current, dice = [2, 3]) {
  return apply(g, g.players[p].id, a, diceRng(dice));
}
function valid(g: Game) {
  for (const p of g.players) {
    assert.ok(Number.isSafeInteger(p.cash) && p.cash >= 0);
    assert.ok(p.position >= 0 && p.position < 40);
  }
  const bank = stock(g);
  assert.ok(bank.houses >= 0 && bank.houses <= 32);
  assert.ok(bank.hotels >= 0 && bank.hotels <= 12);
  for (const d of Object.values(g.deeds)) {
    assert.ok(Number.isInteger(d.level) && d.level >= 0 && d.level <= 5);
    assert.ok(!(d.mortgaged && d.level));
    assert.ok(d.owner === null || !g.players[d.owner].out);
  }
  const cards = [...g.decks.chance, ...g.decks.chest, ...g.players.flatMap((p) => p.cards)];
  assert.equal(cards.length, 32);
  assert.equal(new Set(cards).size, 32);
  if (g.phase === "debt") assert.ok(g.debts.length);
  if (g.phase === "auction") assert.ok(g.auction);
  if (g.phase === "mortgage") assert.ok(g.mortgages);
}
test("world board has 40 spaces, 28 deeds, 8 districts and two complete card decks", () => {
  assert.equal(SPACES.length, 40);
  assert.equal(SPACES.filter((s) => s.price).length, 28);
  assert.equal(CARDS.length, 32);
  assert.equal(new Set(CARDS.map((c) => c.id)).size, 32);
  assert.deepEqual(stock(game()), { houses: 32, hotels: 12 });
});
test("server chooses dice and rejects invalid/out-of-turn mutations without touching input", () => {
  const g = game(),
    before = JSON.stringify(g);
  assert.throws(() => act(g, { type: "roll" }, 1));
  assert.throws(() => act(g, { type: "bid", bid: NaN }));
  assert.equal(JSON.stringify(g), before);
  const next = act(g, { type: "roll" }, 0, [1, 2]);
  assert.equal(next.players[0].position, 3);
  assert.equal(next.phase, "buy");
  assert.equal(g.players[0].position, 0);
});
test("buying, automatic rent and monopoly rent include mortgaged companions", () => {
  let g = game();
  g.players[0].position = 3;
  g.phase = "buy";
  g = act(g, { type: "buy" });
  assert.equal(g.players[0].cash, 1440);
  g.deeds[1].owner = 0;
  g.deeds[1].mortgaged = true;
  assert.equal(rent(g, 3), 8);
  g.phase = "roll";
  g.current = 1;
  g = act(g, { type: "roll" }, 1, [1, 2]);
  assert.equal(g.players[1].cash, 1492);
  assert.equal(g.players[0].cash, 1448);
  g.deeds[3].mortgaged = true;
  assert.equal(rent(g, 3), 0);
});
test("auction admits the refuser, caps bids and settles only when competitors leave", () => {
  let g = game();
  g.players[0].position = 39;
  g.phase = "buy";
  g = act(g, { type: "auction" });
  g = act(g, { type: "bid", bid: 1 }, 0);
  g = act(g, { type: "bid", bid: 20 }, 1);
  assert.throws(() => act(g, { type: "bid", bid: 1501 }, 2));
  g = act(g, { type: "pass" }, 0);
  assert.throws(() => act(g, { type: "bid", bid: 21 }, 0));
  g = act(g, { type: "pass" }, 2);
  assert.equal(g.deeds[39].owner, 1);
  assert.equal(g.players[1].cash, 1480);
  assert.equal(g.phase, "manage");
});
test("building and selling preserve finite stock, even levels and hotel conversion", () => {
  let g = game();
  g.phase = "manage";
  g.players[0].cash = 5000;
  [1, 3].forEach((t) => (g.deeds[t].owner = 0));
  g = act(g, { type: "build", tile: 1 });
  assert.throws(() => act(g, { type: "build", tile: 1 }));
  g = act(g, { type: "build", tile: 3 });
  for (let i = 0; i < 3; i++) for (const t of [1, 3]) g = act(g, { type: "build", tile: t });
  assert.equal(stock(g).houses, 24);
  g = act(g, { type: "build", tile: 1 });
  assert.deepEqual(stock(g), { houses: 28, hotels: 11 });
  assert.throws(() => act(g, { type: "sell", tile: 3 }));
  g = act(g, { type: "sell", tile: 1 });
  assert.deepEqual(stock(g), { houses: 24, hotels: 12 });
  g = act(g, { type: "sell-group", tile: 1 });
  assert.deepEqual(stock(g), { houses: 32, hotels: 12 });
  valid(g);
});
test("mortgages require zero group buildings and redemption costs principal plus interest", () => {
  let g = game();
  g.phase = "manage";
  [1, 3].forEach((t) => (g.deeds[t].owner = 0));
  g.deeds[1].level = 1;
  assert.throws(() => act(g, { type: "mortgage", tile: 3 }));
  g = act(g, { type: "sell", tile: 1 });
  const cash = g.players[0].cash;
  g = act(g, { type: "mortgage", tile: 3 });
  assert.equal(g.players[0].cash, cash + 30);
  assert.throws(() => act(g, { type: "build", tile: 1 }));
  g = act(g, { type: "redeem", tile: 3 });
  assert.equal(g.players[0].cash, cash - 3);
});
test("redemption does not charge an extra coin through floating-point rounding", () => {
  for (const [tile, expected] of [
    [21, 121],
    [12, 83],
    [39, 220],
  ]) {
    let g = game();
    g.phase = "manage";
    g.deeds[tile] = { owner: 0, level: 0, mortgaged: true };
    g = act(g, { type: "redeem", tile });
    assert.equal(g.players[0].cash, 1500 - expected);
    g = game();
    g.phase = "mortgage";
    g.deeds[tile] = { owner: 0, level: 0, mortgaged: true };
    g.mortgages = { player: 0, tiles: [tile] };
    g = act(g, { type: "transfer-mortgage", redeem: true }, 0);
    assert.equal(g.players[0].cash, 1500 - expected);
  }
});
test("trades are atomic, reject stale ownership, and charge inherited mortgage interest", () => {
  let g = game();
  g.phase = "manage";
  g.deeds[3] = { owner: 1, level: 0, mortgaged: true };
  g = act(g, { type: "offer", to: 1, want: [3], cashGive: 100 });
  g = act(g, { type: "accept", id: g.offer!.id }, 1);
  assert.equal(g.deeds[3].owner, 0);
  assert.equal(g.players[0].cash, 1397);
  assert.equal(g.players[1].cash, 1600);
  assert.ok(g.deeds[3].mortgaged);
  g = act(g, { type: "offer", to: 1, give: [3], cashWant: 100 });
  g.deeds[3].owner = 2;
  assert.throws(() => act(g, { type: "accept", id: g.offer!.id }, 1));
});
test("doubles, third double, jail doubles, third failed attempt, bail and card recycling", () => {
  let g = game();
  g.doubles = 2;
  g = act(g, { type: "roll" }, 0, [6, 6]);
  assert.equal(g.players[0].position, 10);
  assert.equal(g.players[0].jail, 1);
  assert.equal(g.extra, false);
  g.phase = "roll";
  g = act(g, { type: "roll" }, 0, [3, 3]);
  assert.equal(g.players[0].jail, 0);
  assert.equal(g.players[0].position, 16);
  assert.equal(g.extra, false);
  g = game();
  g.players[0].position = 10;
  g.players[0].jail = 3;
  g.players[0].cash = 10;
  g.deeds[39].owner = 0;
  g = act(g, { type: "roll" }, 0, [2, 3]);
  assert.equal(g.phase, "debt");
  assert.equal(g.players[0].position, 10);
  g = act(g, { type: "mortgage", tile: 39 });
  g = act(g, { type: "pay" });
  assert.equal(g.players[0].position, 15);
  assert.equal(g.phase, "buy");
  g = game();
  g.players[0].jail = 1;
  g.players[0].cards = ["chance-8"];
  g.decks.chance = g.decks.chance.filter((c) => c !== "chance-8");
  g = act(g, { type: "jail-card" });
  assert.equal(g.decks.chance.at(-1), "chance-8");
  valid(g);
});
test("all 32 card effects preserve card conservation and resolve legal landing states", () => {
  for (const c of CARDS) {
    let g = game();
    g.phase = "card";
    g.draw = c.deck;
    g.players[0].position = c.deck === "chance" ? 36 : 33;
    g.decks[c.deck] = [c.id, ...g.decks[c.deck].filter((x) => x !== c.id)];
    g = act(g, { type: "draw" });
    valid(g);
    assert.ok(g.lastCard);
  }
});
test("special rail and utility cards use their special rent multipliers", () => {
  let g = game();
  g.phase = "card";
  g.draw = "chance";
  g.players[0].position = 7;
  g.deeds[15].owner = 1;
  g.decks.chance = ["chance-4", ...g.decks.chance.filter((x) => x !== "chance-4")];
  g = act(g, { type: "draw" });
  assert.equal(g.players[0].cash, 1450);
  g = game();
  g.phase = "card";
  g.draw = "chance";
  g.players[0].position = 7;
  g.deeds[12].owner = 1;
  g.decks.chance = ["chance-6", ...g.decks.chance.filter((x) => x !== "chance-6")];
  g = act(g, { type: "draw" }, 0, [3, 4]);
  assert.equal(g.players[0].cash, 1430);
});
test("bankruptcy to a player transfers cash and deeds with an immediate mortgage choice", () => {
  let g = game();
  g.phase = "debt";
  g.players[0].cash = 10;
  g.deeds[3] = { owner: 0, level: 0, mortgaged: true };
  g.debts = [{ from: 0, to: 1, amount: 500, reason: "rent" }];
  g = act(g, { type: "bankrupt" });
  assert.ok(g.players[0].out);
  assert.equal(g.deeds[3].owner, 1);
  assert.equal(g.phase, "mortgage");
  g = act(g, { type: "transfer-mortgage", redeem: true }, 1);
  assert.equal(g.players[1].cash, 1477);
  assert.equal(g.phase, "roll");
  assert.equal(g.current, 1);
  valid(g);
});
test("bank bankruptcy auctions every recovered deed before next turn", () => {
  let g = game();
  g.phase = "debt";
  g.players[0].cash = 0;
  g.deeds[1].owner = 0;
  g.deeds[3].owner = 0;
  g.debts = [{ from: 0, to: null, amount: 500, reason: "tax" }];
  g = act(g, { type: "bankrupt" });
  assert.equal(g.phase, "auction");
  g = act(g, { type: "bid", bid: 5 }, 1);
  g = act(g, { type: "pass" }, 2);
  assert.equal(g.auction?.tile, 3);
  g = act(g, { type: "pass" }, 1);
  g = act(g, { type: "pass" }, 2);
  assert.equal(g.current, 1);
  assert.equal(g.phase, "roll");
  assert.equal(g.deeds[1].owner, 1);
  assert.equal(g.deeds[3].owner, null);
  valid(g);
});
test("projection excludes credentials, shuffle order and action receipts", () => {
  const g = game(),
    v = project(g, g.players[0].id),
    json = JSON.stringify(v);
  assert.ok(!json.includes("secret-"));
  assert.ok(!("decks" in v));
  assert.ok(!("receipts" in v));
  assert.equal(v.self, 0);
  assert.equal(v.deckCounts.chance, 16);
});
test("all 32 independent tutorial scenes execute real actions, including final victory", () => {
  const scenes = lessons();
  assert.equal(scenes.length, 32);
  for (const scene of scenes) {
    let g = scene.game;
    for (const m of scene.moves) {
      g = stepLesson(g, m);
      valid(g);
    }
    if (scene === scenes.at(-1)) assert.equal(g.winner, 0);
  }
});
test("eight complete games include six developed estates and two fresh boards", () => {
  const results = [];
  for (let run = 1; run <= 8; run++) {
    let seed = run * 191,
      rng = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      },
      g = game(run > 6 ? 2 : [2, 3, 6][run % 3]),
      count = 0;
    const execute = (a: Action, p = g.current) => {
      g = apply(g, g.players[p].id, a, rng);
      valid(g);
      count++;
    };
    // Seed scenario ownership to exercise development, scarcity, debt and inheritance reliably.
    if (run <= 6)
      for (const s of SPACES.filter((s) => s.price))
        g.deeds[s.id].owner = (s.group ?? s.id) % g.players.length;
    while (g.phase !== "finished" && count < 18000) {
      const p = g.current;
      if (g.phase === "debt") {
        const debtor = g.debts[0].from;
        if (g.players[debtor].cash >= g.debts[0].amount) execute({ type: "pay" }, debtor);
        else if (liquidValue(g, debtor) < g.debts[0].amount) execute({ type: "bankrupt" }, debtor);
        else {
          const built = SPACES.find(
            (s) => g.deeds[s.id]?.owner === debtor && g.deeds[s.id].level > 0,
          );
          if (built) execute({ type: "sell-group", tile: built.id }, debtor);
          else {
            const d = SPACES.find(
              (s) => g.deeds[s.id]?.owner === debtor && !g.deeds[s.id].mortgaged,
            )!;
            execute({ type: "mortgage", tile: d.id }, debtor);
          }
        }
        continue;
      }
      if (g.phase === "mortgage") {
        const q = g.mortgages!,
          cost = Math.ceil(SPACES[q.tiles[0]].price! * 0.05);
        execute(
          g.players[q.player].cash >= cost
            ? { type: "transfer-mortgage", redeem: false }
            : { type: "mortgage-debt" },
          q.player,
        );
        continue;
      }
      if (g.phase === "auction") {
        const q = g.auction!,
          who = g.players.findIndex((p, i) => !p.out && !q.passed.includes(i) && q.leader !== i);
        execute(
          q.leader === null && g.players[who].cash > 10
            ? { type: "bid", bid: 10 }
            : { type: "pass" },
          who,
        );
        continue;
      }
      if (g.phase === "buy") {
        execute(
          g.players[p].cash > SPACES[g.players[p].position].price!
            ? { type: "buy" }
            : { type: "auction" },
        );
        continue;
      }
      if (g.phase === "card") {
        execute({ type: "draw" });
        continue;
      }
      if (g.phase === "roll") {
        execute({ type: "roll" });
        continue;
      }
      if (g.phase === "manage") {
        let built = false;
        for (const s of SPACES) {
          if (
            s.group === undefined ||
            !complete(g, p, s.id) ||
            g.deeds[s.id].level >= 5 ||
            g.players[p].cash < GROUPS[s.group].cost + 100
          )
            continue;
          try {
            const next = apply(g, g.players[p].id, { type: "build", tile: s.id }, rng);
            g = next;
            valid(g);
            count++;
            built = true;
            break;
          } catch {}
        }
        if (!built) execute({ type: "end" });
        continue;
      }
      throw Error("Unexpected phase " + g.phase);
    }
    assert.equal(g.phase, "finished", `seed ${run}, count ${count}`);
    assert.equal(g.players.filter((p) => !p.out).length, 1);
    results.push({ players: g.players.length, actions: count, winner: g.winner });
  }
  console.log(JSON.stringify(results));
});
test("tutorial guards reject changed prices, partners, extra cards and wrong actions", () => {
  const expected: Action = {
    type: "offer",
    to: 1,
    give: [],
    want: [3],
    cashGive: 100,
    cashWant: 0,
  };
  assert.ok(matchesLessonAction(expected, { ...expected, cardGive: [], cardWant: [] }));
  for (const changed of [
    { cashGive: 101 },
    { to: 2 },
    { want: [1] },
    { cardGive: ["chance-8"] },
    { type: "end" },
  ])
    assert.equal(matchesLessonAction(expected, { ...expected, ...changed }), false);
});
test("insolvent inherited mortgage interest and deferred jail debt can finish", () => {
  let g = game();
  g.phase = "debt";
  g.players[0].cash = 0;
  g.players[1].cash = 0;
  g.deeds[3] = { owner: 0, level: 0, mortgaged: true };
  g.debts = [{ from: 0, to: 1, amount: 200, reason: "rent" }];
  g = act(g, { type: "bankrupt" });
  g = act(g, { type: "mortgage-debt" }, 1);
  assert.equal(g.debts[0].amount, 3);
  g = act(g, { type: "bankrupt" }, 1);
  assert.equal(g.winner, 2);
  g = game();
  g.players[0].cash = 0;
  g.players[0].jail = 3;
  g.players[0].position = 10;
  g = act(g, { type: "roll" }, 0, [2, 3]);
  g = act(g, { type: "bankrupt" });
  assert.equal(g.players[0].position, 10);
  assert.equal(g.current, 1);
  valid(g);
});

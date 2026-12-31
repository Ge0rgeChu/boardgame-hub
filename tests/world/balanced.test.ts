import test from "node:test";
import assert from "node:assert/strict";
import {
  createBalanced,
  createJail,
  player,
  apply,
  project,
  stock,
  rent,
  liquidValue,
  type Game,
  type Action,
} from "../../src/lib/world/game";
import {
  BALANCED_EVENTS,
  BALANCED_ITEMS,
  balancedEvent,
  balancedItemIds,
} from "../../src/lib/world/balanced-cards";
import { jailCard } from "../../src/lib/world/jail-cards";
import { tickJail, validateCard } from "../../src/lib/world/jail";
import { change } from "../../src/lib/world/banknotes";
import { SPACES } from "../../src/lib/world/data";
import { balancedLessons } from "../../src/lib/world/balanced-guide";
import { stepLesson, resolvedMove } from "../../src/lib/world/tutorial";
const rng = (values = [1, 2]) => {
  let i = 0;
  return () => (values[i++ % values.length] - 0.5) / 6;
};
function game(n = 3) {
  let g = createBalanced("WTEST2345", player("secret0", "你"), n, rng());
  for (let i = 1; i < n; i++) g.players.push(player(`secret${i}`, `玩家${i}`, i));
  g.players.forEach((p) => (p.ready = true));
  g = apply(g, g.players[0].id, { type: "start" }, rng([6, 2, 1, 4, 3, 5]));
  g.current = 0;
  return g;
}
const act = (g: Game, a: Action, p = g.current, values?: number[]) =>
  apply(g, g.players[p].id, a, rng(values));
function cash(g: Game, p: number, n: number) {
  g.players[p].cash = n;
  g.j!.notes[p] = change(n);
}
function grant(g: Game, p: number, type: string, i = 0) {
  const id = `${type}#${i}`;
  g.j!.normal = g.j!.normal.filter((c) => c !== id);
  g.players[p].cards.push(id);
  g.j!.readyAt[id] = g.j!.ownTurns[p];
  return id;
}
function draw(g: Game, id: string, pos?: number) {
  const deck = balancedEvent(id)!.deck;
  g.decks[deck] = [id, ...g.decks[deck].filter((c) => c !== id)];
  g.draw = deck;
  g.phase = "card";
  g.j!.resume = "card";
  g.players[g.current].position = pos ?? (deck === "chance" ? 7 : 2);
  return act(g, { type: "draw" });
}
function jailed(g: Game, attempts = 0) {
  g.players[0].position = 10;
  g.players[0].jail = 1;
  g.j!.prison[0] = { kind: "normal", sender: null, stays: attempts, collected: [] };
}
function resolve(g: Game) {
  for (let i = 0; i < 100 && ["response", "choice"].includes(g.phase); i++) {
    if (g.phase === "choice")
      g = act(
        g,
        { type: "choose", choice: g.j!.prompt!.kind === "itinerary" ? "cash" : "keep" },
        g.j!.prompt!.player,
      );
    else {
      g.j!.deadline ||= 1;
      g = tickJail(g, Infinity, rng())!;
    }
  }
  return g;
}
function valid(g: Game) {
  const x = g.j!,
    cards = [
      ...g.decks.chance,
      ...g.decks.chest,
      ...x.normal,
      ...x.super,
      ...g.players.flatMap((p) => p.cards),
      ...x.stack.map((f) => f.card),
    ];
  assert.equal(cards.length, 69);
  assert.equal(new Set(cards).size, 69);
  assert.equal(x.super.length, 0);
  g.players.forEach((p, i) => {
    assert.equal(
      p.cash,
      x.notes[i].reduce((a, b) => a + b, 0),
    );
    assert.ok(p.cash >= 0);
    assert.ok(p.position >= 0 && p.position < 40);
  });
  assert.ok(stock(g).houses >= 0 && stock(g).hotels >= 0);
  assert.ok(Object.values(x.prison).every((p) => p.kind === "normal"));
}
test("new rooms start with 1500, no items, two 24-card decks and 21 normal items; legacy stays v1", () => {
  const g = game(6);
  assert.equal(g.j!.version, 2);
  assert.deepEqual(
    g.players.map((p) => [p.cash, p.cards.length]),
    Array(6).fill([1500, 0]),
  );
  assert.equal(BALANCED_ITEMS.length, 8);
  assert.equal(balancedItemIds().length, 21);
  for (const d of ["chance", "chest"]) {
    assert.equal(BALANCED_EVENTS.filter((c) => c.deck === d).length, 24);
    assert.equal(BALANCED_EVENTS.filter((c) => c.deck === d && c.effect === "item").length, 4);
  }
  assert.equal(createJail("OLD", player("k", "旧玩家"), 3).j!.version, 1);
  valid(g);
});
test("only undeveloped street rent doubles; developed blue hotel stays 2000", () => {
  const g = game();
  g.deeds[37].owner = g.deeds[39].owner = 1;
  assert.equal(rent(g, 39), 100);
  for (let level = 1; level <= 5; level++) {
    g.deeds[39].level = level;
    assert.equal(rent(g, 39), SPACES[39].rent![level]);
  }
  g.deeds[37].mortgaged = true;
  assert.equal(rent(g, 39), 2000);
});
test("taxes are 200/100, jail visits and entry award no cards", () => {
  for (const [tile, amount] of [
    [4, 200],
    [38, 100],
    [10, 0],
    [12, 0],
    [30, 0],
  ]) {
    let g = game();
    g.players[0].position = tile - 3;
    g = act(g, { type: "roll" });
    assert.equal(g.players[0].cash, 1500 - amount);
    assert.equal(g.players[0].cards.length, 0);
    assert.equal(!!g.j!.prison[0], tile === 30);
    valid(g);
  }
});
test("all 48 events execute and conserve both shuffled decks and item supply", () => {
  for (const c of BALANCED_EVENTS) {
    let g = game();
    g.deeds[1] = { owner: 0, level: 2, mortgaged: false };
    g.deeds[3] = { owner: 0, level: 5, mortgaged: false };
    g = resolve(draw(g, c.id));
    valid(g);
    assert.equal(g.lastCard, c.id);
    if (c.effect === "free") {
      assert.ok(g.players[0].cards.includes(c.id));
      assert.ok(!g.decks[c.deck].includes(c.id));
    } else assert.equal(g.decks[c.deck].at(-1), c.id);
  }
});
test("back three triggers a second deck; railway and utility events apply special rent", () => {
  let g = game();
  g = draw(g, "chance-9", 36);
  assert.equal(g.phase, "card");
  assert.equal(g.draw, "chest");
  assert.equal(g.players[0].position, 33);
  g = draw(g, "chest-7", 33);
  assert.equal(g.players[0].cash, 1520);
  valid(g);
  g = game();
  g.deeds[15].owner = 1;
  g = draw(g, "chance-4");
  assert.equal(g.players[0].cash, 1450);
  g = game();
  g.deeds[12].owner = 1;
  g = draw(g, "chance-6");
  assert.equal(g.players[0].cash, 1470);
  assert.deepEqual(
    g.events.find((e) => e.type === "roll" && e.id > 3)?.dice ?? g.events.at(-2)?.dice,
    [1, 2],
  );
});
test("repair costs count hotels once; community birthday scales only by ten per other player", () => {
  let g = game(6);
  g.deeds[1] = { owner: 0, level: 2, mortgaged: false };
  g.deeds[3] = { owner: 0, level: 5, mortgaged: false };
  g = draw(g, "chance-11");
  assert.equal(g.players[0].cash, 1350);
  g = draw(g, "chest-8");
  assert.equal(g.players[0].cash, 1400);
  valid(g);
});
test("itinerary choices resolve cash or 1–3 spaces, including GO and chained events", () => {
  for (const choice of ["cash", "1", "2", "3"]) {
    let g = draw(game(), "v2-chance-choice", 39);
    assert.equal(g.phase, "choice");
    assert.throws(() => act(g, { type: "choose", choice: "4" }));
    g = act(g, { type: "choose", choice });
    assert.equal(g.players[0].cash, choice === "cash" ? 1525 : 1700);
    assert.equal(g.players[0].position, choice === "cash" ? 39 : (39 + Number(choice)) % 40);
    valid(g);
  }
});
test("item rewards are private, only mature next normal turn and do not unlock on doubles", () => {
  let g = draw(game(), "v2-chest-item-0");
  const id = g.players[0].cards[0];
  assert.equal(g.j!.readyAt[id], 2);
  assert.throws(() => act(g, { type: "play", card: id }));
  g.extra = true;
  g = act(g, { type: "end" });
  assert.equal(g.j!.ownTurns[0], 1);
  assert.throws(() => act(g, { type: "play", card: id }));
  const other = project(g, g.players[1].id);
  assert.deepEqual(other.players[0].cards, []);
  assert.ok(!JSON.stringify(other).includes(id));
  assert.ok(!("decks" in other));
  assert.deepEqual(other.j!.normal, []);
  assert.deepEqual(other.j!.super, []);
  valid(g);
});
test("free jail card stays out of deck, may be used immediately, returns to its own deck", () => {
  let g = draw(game(), "chance-8");
  jailed(g);
  g.phase = "roll";
  g = act(g, { type: "jail-card", card: "chance-8" });
  assert.equal(g.phase, "roll");
  assert.equal(g.players[0].jail, 0);
  assert.equal(g.decks.chance.at(-1), "chance-8");
  assert.ok(!g.j!.activeUsed);
  valid(g);
});
test("classic jail doubles move once; first failures stay; third failure pays before moving", () => {
  let g = game();
  jailed(g);
  g = act(g, { type: "roll" }, 0, [2, 2]);
  assert.equal(g.players[0].position, 14);
  assert.equal(g.extra, false);
  assert.equal(g.players[0].cards.length, 0);
  valid(g);
  g = game();
  jailed(g);
  g = act(g, { type: "roll" });
  assert.equal(g.players[0].position, 10);
  assert.equal(g.j!.prison[0].stays, 1);
  assert.equal(g.phase, "manage");
  g = game();
  jailed(g, 2);
  g = act(g, { type: "roll" });
  assert.equal(g.players[0].cash, 1450);
  assert.equal(g.players[0].position, 13);
  assert.equal(g.phase, "buy");
  valid(g);
});
test("third failed jail attempt preserves its pending move across debt and mortgage", () => {
  let g = game();
  cash(g, 0, 20);
  g.deeds[3].owner = 0;
  jailed(g, 2);
  g = act(g, { type: "roll" });
  assert.equal(g.phase, "debt");
  assert.equal(g.players[0].position, 10);
  g = act(g, { type: "mortgage", tile: 3 });
  g = act(g, { type: "pay" });
  assert.equal(g.players[0].cash, 0);
  assert.equal(g.players[0].position, 13);
  assert.equal(g.phase, "buy");
  assert.deepEqual(g.dice, [1, 2]);
  valid(g);
});
test("paying bail permits normal roll; obsolete jail/event actions rejected immutably", () => {
  let g = game();
  jailed(g);
  const before = JSON.stringify(g);
  assert.throws(() => act(g, { type: "stay" }));
  assert.throws(() => act(g, { type: "bail-cards" }));
  assert.throws(() => act(g, { type: "event-roll" }));
  assert.equal(JSON.stringify(g), before);
  g = act(g, { type: "bail" });
  assert.equal(g.players[0].cash, 1450);
  assert.equal(g.phase, "roll");
  g = act(g, { type: "roll" }, 0, [2, 2]);
  assert.ok(g.extra);
  valid(g);
});
test("discount buys only the current unowned tile, costs printed minus 50 and uses one active slot", () => {
  let g = game();
  grant(g, 0, "b-launder");
  assert.throws(() => act(g, { type: "play", card: "b-launder#0", tile: 39 }));
  g.players[0].position = 39;
  g.phase = "buy";
  g.j!.resume = "buy";
  g = resolve(act(g, { type: "play", card: "b-launder#0" }));
  assert.equal(g.players[0].cash, 1150);
  assert.equal(g.deeds[39].owner, 0);
  assert.equal(g.phase, "manage");
  assert.ok(g.j!.activeUsed);
  assert.equal(g.j!.build, null);
  valid(g);
});
test("permit builds exactly one remote house with normal cost minus 50; no hotel", () => {
  let g = game();
  g.deeds[11].owner = 0;
  grant(g, 0, "b-zoning");
  g = resolve(act(g, { type: "play", card: "b-zoning#0", tile: 11, count: 99 }));
  assert.equal(g.deeds[11].level, 1);
  assert.equal(g.players[0].cash, 1450);
  valid(g);
  g = game();
  g.deeds[11] = { owner: 0, level: 4, mortgaged: false };
  grant(g, 0, "b-zoning");
  assert.throws(() => act(g, { type: "play", card: "b-zoning#0", tile: 11 }));
});
test("short trip enforces 1–6 forward steps and rail pass never grants free property", () => {
  for (const tile of [0, 7, 39]) {
    const g = game();
    grant(g, 0, "b-lam");
    assert.throws(() => act(g, { type: "play", card: "b-lam#0", tile }));
  }
  let g = game();
  grant(g, 0, "b-lam");
  g = resolve(act(g, { type: "play", card: "b-lam#0", tile: 3 }));
  assert.equal(g.players[0].position, 3);
  assert.equal(g.phase, "buy");
  valid(g);
  g = game();
  grant(g, 0, "b-train");
  g = resolve(act(g, { type: "play", card: "b-train#0" }));
  assert.equal(g.deeds[5].owner, null);
  assert.equal(g.phase, "buy");
});
test("pocket transfer is capped at 50 from one player, including zero cash", () => {
  for (const n of [0, 20, 500]) {
    let g = game();
    cash(g, 1, n);
    grant(g, 0, "b-pocket");
    g = resolve(act(g, { type: "play", card: "b-pocket#0", to: 1 }));
    assert.equal(g.players[0].cash, 1500 + Math.min(n, 50));
    assert.equal(g.players[1].cash, Math.max(0, n - 50));
    assert.equal(g.players[2].cash, 1500);
    valid(g);
  }
});
test("rent relief cannot reverse rent or stack twice; counter response consumes no active slot", () => {
  for (const amount of [20, 300, 2000]) {
    let g = game();
    cash(g, 0, 3000);
    grant(g, 0, "b-stick");
    grant(g, 0, "b-stick", 1);
    g.phase = "response";
    g.j!.resume = "manage";
    g.j!.prompt = { kind: "rent", player: 0, owner: 1, tile: 3, amount, boosted: false };
    g.j!.deadline = 1;
    g = act(g, { type: "play", card: "b-stick#0" });
    g = tickJail(g, Infinity)!;
    assert.equal(g.j!.prompt!.kind, "rent");
    assert.throws(() => act(g, { type: "play", card: "b-stick#1" }));
    g = resolve(g);
    assert.equal(g.players[0].cash, 3000 - Math.max(0, amount - 100));
    assert.ok(!g.j!.activeUsed);
    valid(g);
  }
});
test("nested objections resolve last first, never jail; cancelled action still spends slot", () => {
  let g = game();
  grant(g, 0, "b-bribe");
  grant(g, 1, "b-arrest");
  grant(g, 2, "b-arrest", 1);
  g = act(g, { type: "play", card: "b-bribe#0" });
  g = act(g, { type: "play", card: "b-arrest#0" }, 1);
  g = act(g, { type: "play", card: "b-arrest#1" }, 2);
  g = resolve(g);
  assert.equal(g.players[0].cash, 1550);
  assert.deepEqual(g.j!.prison, {});
  valid(g);
  g = game();
  grant(g, 0, "b-bribe");
  grant(g, 0, "b-pocket");
  grant(g, 1, "b-arrest");
  g = resolve(
    act(act(g, { type: "play", card: "b-bribe#0" }), { type: "play", card: "b-arrest#0" }, 1),
  );
  assert.equal(g.players[0].cash, 1500);
  assert.throws(() => act(g, { type: "play", card: "b-pocket#0", to: 1 }));
  g.phase = "manage";
  g.extra = true;
  g = act(g, { type: "end" });
  assert.throws(() => act(g, { type: "play", card: "b-pocket#0", to: 1 }));
  valid(g);
});
test("rebate can pay an existing debt before the queued continuation resumes", () => {
  let g = game();
  cash(g, 0, 10);
  g.debts = [{ from: 0, to: 1, amount: 40, reason: "租金" }];
  g.phase = "debt";
  g.j!.resume = "manage";
  grant(g, 0, "b-bribe");
  g = resolve(act(g, { type: "play", card: "b-bribe#0" }));
  assert.equal(g.players[0].cash, 20);
  assert.equal(g.players[1].cash, 1540);
  assert.equal(g.phase, "manage");
  valid(g);
});
test("depleted item rewards do not invent cards; discard returns a held free card to event deck", () => {
  let g = game();
  g.players[1].cards.push(...g.j!.normal);
  g.j!.normal = [];
  g = draw(g, "v2-chance-item-0");
  assert.equal(g.players[0].cards.length, 0);
  valid(g);
  g = draw(game(), "chance-8");
  BALANCED_ITEMS.slice(0, 6).forEach((c) => grant(g, 0, c.id));
  g = act(g, { type: "end" });
  assert.equal(g.phase, "discard");
  g = act(g, { type: "discard", cards: ["chance-8"] });
  assert.equal(g.decks.chance.at(-1), "chance-8");
  assert.equal(g.players[0].cards.length, 6);
  valid(g);
});
test("trades preserve hidden hands and do not let mature ordinary items immediately replay", () => {
  let g = game();
  grant(g, 0, "b-bribe");
  g = act(g, { type: "offer", to: 1, cardGive: ["b-bribe#0"], cashWant: 10 });
  assert.deepEqual(project(g, g.players[2].id).offer!.cardGive, []);
  g = act(g, { type: "accept", id: g.offer!.id }, 1);
  assert.equal(g.j!.readyAt["b-bribe#0"], 2);
  g.current = 1;
  assert.throws(() => act(g, { type: "play", card: "b-bribe#0" }, 1));
  valid(g);
});
test("every updated guided checkpoint runs real actions with conservation", () => {
  for (const l of balancedLessons()) {
    let g = l.game;
    valid(g);
    for (const m of l.moves) {
      try {
        g = stepLesson(g, m, resolvedMove(g, m));
        valid(g);
      } catch (e) {
        throw Error(`${l.title}: ${JSON.stringify(m)}: ${e}`);
      }
    }
    assert.ok(balancedLessons().length >= 35);
  }
});
test("host rematch upgrades legacy finished rooms without changing seat identities", () => {
  const g = game();
  g.j!.version = 1;
  g.phase = "finished";
  const next = act(
    g,
    { type: "rematch" },
    g.players.findIndex((p) => p.id === g.host),
  );
  assert.equal(next.j!.version, 2);
  assert.deepEqual(
    next.players.map((p) => p.id),
    g.players.map((p) => p.id),
  );
  assert.ok(next.players.every((p) => p.cash === 1500 && !p.cards.length && !p.ready));
});

function possible(g: Game, p: number) {
  for (const card of g.players[p].cards) {
    for (const tile of [-1, ...SPACES.map((s) => s.id)])
      for (let to = 0; to < g.players.length; to++) {
        const a = { type: "play", card, tile, to };
        try {
          validateCard(g, p, a);
          return a;
        } catch {}
      }
  }
  return null;
}
test("traded free jail cards remain immediately usable and retradable", () => {
  let g = draw(game(), "chance-8");
  g = act(g, { type: "offer", to: 1, cardGive: ["chance-8"], cashWant: 10 });
  g = act(g, { type: "accept", id: g.offer!.id }, 1);
  assert.equal(g.j!.readyAt["chance-8"], g.j!.ownTurns[1]);
  g = act(g, { type: "offer", to: 2, cardGive: ["chance-8"], cashWant: 10 }, 1);
  g = act(g, { type: "accept", id: g.offer!.id }, 2);
  assert.ok(g.players[2].cards.includes("chance-8"));
  valid(g);
});
test("normal turn handoff, but not doubles, resets the active-item allowance", () => {
  let g = game();
  grant(g, 0, "b-bribe");
  g = resolve(act(g, { type: "play", card: "b-bribe#0" }));
  g.phase = "manage";
  g.extra = true;
  g = act(g, { type: "end" });
  assert.ok(g.j!.activeUsed);
  g.extra = false;
  g.phase = "manage";
  g = act(g, { type: "end" });
  assert.equal(g.current, 1);
  assert.equal(g.j!.activeUsed, false);
  valid(g);
});
test("complete production games with 2–6 players conserve cards, money notes and stock", () => {
  const reports = [],
    used = new Set<string>();
  for (let seed = 1; seed <= 15; seed++) {
    let state = seed * 1009;
    const random = () => {
      state = (1664525 * state + 1013904223) >>> 0;
      return state / 4294967296;
    };
    const n = [2, 3, 4, 5, 6][(seed - 1) % 5];
    let g = createBalanced("WSIM23456", player("s0", "p0"), n, random);
    for (let i = 1; i < n; i++) g.players.push(player(`s${i}`, `p${i}`, i));
    g.players.forEach((p) => (p.ready = true));
    g = apply(g, g.players[0].id, { type: "start" }, random);
    let actions = 0,
      rewards = 0;
    while (g.phase !== "finished" && actions++ < 10000) {
      let p = g.current,
        a: Action | undefined;
      const x = g.j!;
      if (g.phase === "response") {
        p = g.players.findIndex((_, i) => !x.passed.includes(i));
        a = possible(g, p) ?? { type: "respond-pass" };
      } else if (g.phase === "choice") {
        p = x.prompt!.player;
        a = {
          type: "choose",
          choice: x.prompt!.kind === "itinerary" ? (random() < 0.5 ? "cash" : "2") : "keep",
        };
      } else if (g.phase === "discard") a = { type: "discard", cards: g.players[p].cards.slice(6) };
      else if (g.phase === "auction") {
        const au = g.auction!;
        p = g.players.findIndex((_, i) => !au.passed.includes(i) && au.leader !== i);
        a =
          au.leader === null && g.players[p].cash > SPACES[au.tile].price! / 3
            ? { type: "bid", bid: Math.ceil(SPACES[au.tile].price! / 3) }
            : { type: "pass" };
      } else if (g.phase === "debt") {
        p = g.debts[0].from;
        const build = SPACES.find((s) => g.deeds[s.id]?.owner === p && g.deeds[s.id].level > 0),
          mortgage = SPACES.find(
            (s) => g.deeds[s.id]?.owner === p && !g.deeds[s.id].mortgaged && !g.deeds[s.id].level,
          );
        a =
          g.players[p].cash >= g.debts[0].amount
            ? { type: "pay" }
            : (possible(g, p) ??
              (build
                ? { type: "sell-all", tile: build.id }
                : mortgage
                  ? { type: "mortgage", tile: mortgage.id }
                  : { type: "bankrupt" }));
      } else if (g.phase === "card") a = { type: "draw" };
      else if (g.phase === "roll" && x.prison[p]) {
        const free = g.players[p].cards.find((id) => balancedEvent(id)?.effect === "free");
        a = free
          ? { type: "jail-card", card: free }
          : { type: random() < 0.5 && g.players[p].cash >= 50 ? "bail" : "roll" };
      } else {
        a = possible(g, p) ?? undefined;
        if (!a && g.phase === "buy")
          a = {
            type: g.players[p].cash >= SPACES[g.players[p].position].price! ? "buy" : "auction",
          };
        if (!a && g.phase === "roll") a = { type: "roll" };
        if (!a && x.build) {
          const candidate = { type: "build", tile: x.build.tile };
          try {
            apply(g, g.players[p].id, candidate, random);
            a = candidate;
          } catch {}
        }
        a ??= { type: "end" };
      }
      try {
        const before = g.eventSeq;
        g = apply(g, g.players[p].id, a, random);
        if (a.card && a.type === "play") used.add(jailCard(a.card).id);
        rewards += g.events.filter(
          (e) => e.id > before && e.type === "card" && e.text.includes("获得 1 张"),
        ).length;
        valid(g);
      } catch (e) {
        throw Error(`seed ${seed}, ${g.phase}, ${JSON.stringify(a)}: ${e}`);
      }
    }
    assert.equal(g.phase, "finished", `seed ${seed} exceeded action cap`);
    reports.push({ players: n, actions, round: g.j!.round, rewards, reason: g.j!.finishReason });
  }
  console.log(JSON.stringify({ balancedSimulations: reports, itemTypesUsed: [...used].sort() }));
  assert.equal(used.size, 8);
});

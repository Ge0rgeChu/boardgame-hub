import test from "node:test";
import assert from "node:assert/strict";
import {
  createJail,
  player,
  apply,
  project,
  stock,
  rent,
  type Game,
  type Action,
} from "../../src/lib/world/game";
import { JAIL_CARDS, jailCard } from "../../src/lib/world/jail-cards";
import { tickJail, score, validateCard } from "../../src/lib/world/jail";
import { startingNotes, change } from "../../src/lib/world/banknotes";
import { SPACES } from "../../src/lib/world/data";
import { jailLessons } from "../../src/lib/world/jail-guide";
import { stepLesson, resolvedMove, matchesLessonAction } from "../../src/lib/world/tutorial";
const rng = (values = [1, 2]) => {
  let i = 0;
  return () => (values[i++ % values.length] - 0.5) / 6;
};
function game(n = 3) {
  let g = createJail("WTEST2345", player("secret0", "你"), n, rng());
  for (let i = 1; i < n; i++)
    g.players.push(player(`secret${i}`, ["你", "小岚", "阿澈", "四", "五", "六"][i], i));
  g.players.forEach((p) => (p.ready = true));
  g = apply(g, g.players[0].id, { type: "start" }, rng([6, 2, 1, 4, 3, 5]));
  g.current = 0;
  return g;
}
const act = (g: Game, a: Action, p = g.current, values?: number[]) =>
  apply(g, g.players[p].id, a, rng(values));
function grant(g: Game, p: number, type: string) {
  const id = `${type}#0`;
  g.players.forEach((v) => (v.cards = v.cards.filter((c) => c !== id)));
  g.j!.normal = g.j!.normal.filter((c) => c !== id);
  g.j!.super = g.j!.super.filter((c) => c !== id);
  g.players[p].cards.push(id);
  g.j!.readyAt[id] = g.j!.ownTurns[p];
  return id;
}
function cash(g: Game, p: number, n: number) {
  g.players[p].cash = n;
  g.j!.notes[p] = change(n);
}
function resolve(g: Game) {
  for (let n = 0; n < 100 && ["response", "choice"].includes(g.phase); n++) {
    if (g.phase === "response") {
      if (!g.j!.deadline) g.j!.deadline = 1;
      g = tickJail(g, Infinity, rng())!;
    } else
      g = act(
        g,
        { type: "choose", choice: g.j!.prompt!.kind === "mortgage" ? "keep" : "pay" },
        g.j!.prompt!.player,
      );
  }
  return g;
}
function valid(g: Game) {
  const x = g.j!,
    cards = [
      ...x.normal,
      ...x.super,
      ...g.players.flatMap((p) => p.cards),
      ...x.stack.map((f) => f.card),
    ];
  assert.equal(cards.length, 44);
  assert.equal(new Set(cards).size, 44);
  g.players.forEach((p, i) => {
    assert.equal(
      p.cash,
      x.notes[i].reduce((a, b) => a + b, 0),
    );
    assert.ok(p.cash >= 0);
    assert.ok(p.position >= 0 && p.position < 40);
  });
  assert.ok(stock(g).houses >= 0 && stock(g).hotels >= 0);
}
test("setup deals private mature cards and the exact 1500 banknote mix", () => {
  const g = game(6);
  assert.equal(JAIL_CARDS.length, 31);
  assert.equal(
    JAIL_CARDS.reduce((n, c) => n + c.copies, 0),
    44,
  );
  assert.equal(startingNotes().length, 27);
  g.players.forEach((p, i) => {
    assert.equal(p.cards.length, 2);
    assert.equal(p.cash, 1500);
    assert.deepEqual(g.j!.notes[i], startingNotes());
  });
  const v = project(g, g.players[0].id);
  assert.equal(v.players[0].cards.length, 2);
  assert.equal(v.players[1].cards.length, 0);
  assert.deepEqual(v.j!.normal, []);
  assert.deepEqual(Object.keys(v.j!.notes), ["0"]);
  assert.ok(!JSON.stringify(v).includes("secret"));
  valid(g);
});
test("paid development requires one real landing, not ownership, a set or a recent purchase", () => {
  let g = game();
  g.deeds[3].owner = 0;
  g = act(g, { type: "roll" });
  assert.equal(g.j!.build!.tile, 3);
  g = act(g, { type: "build", tile: 3 });
  assert.equal(g.deeds[3].level, 1);
  assert.equal(g.players[0].cash, 1450);
  assert.throws(() => act(g, { type: "build", tile: 3 }));
  g = game();
  g = resolve(act(act(g, { type: "roll" }), { type: "buy" }));
  assert.throws(() => act(g, { type: "build", tile: 3 }));
  valid(g);
});
test("all developed levels double for full sets; rent hike never quadruples", () => {
  let g = game();
  g.deeds[37].owner = g.deeds[39].owner = 1;
  g.deeds[39].level = 5;
  assert.equal(rent(g, 39), 4000);
  g.j!.prompt = { kind: "rent", player: 0, owner: 1, tile: 39, amount: 4000, boosted: true };
  g.phase = "response";
  grant(g, 1, "hike");
  assert.throws(() => act(g, { type: "play", card: "hike#0" }, 1));
  g.deeds[37].mortgaged = true;
  assert.equal(rent(g, 39), 4000);
});
test("every one of 31 card effects resolves through production rules and conserves cards/notes", () => {
  for (const c of JAIL_CARDS) {
    let g = game();
    g.phase = "manage";
    g.j!.resume = "manage";
    g.deeds[1].owner = 0;
    g.deeds[6].owner = 0;
    g.deeds[3].owner = 1;
    g.deeds[8].owner = 1;
    g.deeds[11].owner = 2;
    let a: Action = {
      type: "play",
      card: grant(g, 0, c.id),
      tile: 3,
      to: 1,
      count: 2,
      give: [1],
      want: [3],
    };
    if (c.target === "own") a.tile = 1;
    if (c.target === "unowned" || c.target === "bank-swap") a.tile = 9;
    if (c.id === "insider") {
      a.give = [1, 6];
      a.want = [3, 8];
    }
    if (c.id === "greasy") {
      g.deeds[9].owner = 1;
      g.deeds[6].owner = 1;
      a.tile = 8;
    }
    if (c.id === "robbery") {
      g.j!.prison[1] = { kind: "normal", sender: null, stays: 0, collected: [] };
      a.want = [3];
    }
    if (c.timing === "move") {
      g.phase = "roll";
      g.j!.resume = "roll";
      a.tile = 1;
    }
    if (c.timing === "rent") {
      g.phase = "response";
      g.j!.prompt = {
        kind: "rent",
        player: c.id === "hike" ? 1 : 0,
        owner: c.id === "hike" ? 0 : 1,
        tile: 3,
        amount: 10,
        boosted: false,
      };
    }
    if (c.timing === "jail") {
      g.phase = "response";
      g.j!.prompt = { kind: "jail", player: 0, prison: "normal", sender: null, chain: [0] };
    }
    if (c.timing === "purchase") {
      g.phase = "response";
      g.j!.prompt = { kind: "purchase", player: 1, tile: 3 };
    }
    if (c.timing === "release") {
      g.phase = "response";
      g.j!.prompt = { kind: "release", player: 1 };
    }
    if (c.timing === "counter") {
      grant(g, 1, "snitch");
      g.current = 1;
      g = act(g, { type: "play", card: "snitch#0", to: 2 }, 1);
    }
    try {
      g = resolve(act(g, a, 0));
      valid(g);
    } catch (e) {
      throw Error(`Card ${c.id}: ${e}`);
    }
    if (c.id === "zoning") assert.equal(g.deeds[1].level, 2);
    if (c.id === "long") assert.equal(g.deeds[1].level, 5);
    if (["fraud", "scam", "forgery", "petty", "robbery"].includes(c.id))
      assert.equal(g.deeds[3].owner, 0);
    if (c.id === "greasy") assert.ok([6, 8, 9].every((t) => g.deeds[t].owner === 0));
    if (c.id === "bribe") assert.equal(g.players[0].cash, 1540);
    if (c.id === "cook") assert.equal(g.players[0].cash, 1999);
    if (c.id === "arrest") assert.equal(g.j!.prison[1].kind, "super");
    if (c.id === "obstruct") assert.equal(g.j!.prison[2], undefined);
    if (c.id === "evict") assert.equal(g.j!.prison[1].kind, "super");
    if (c.id === "framed") assert.equal(g.j!.prison[1].kind, "normal");
    if (c.id === "stick") assert.equal(g.players[0].cash, 1510);
    if (c.id === "hike") assert.equal(g.players[0].cash, 1520);
    if (c.id === "loan") assert.equal(g.players[0].cash, 1650);
    if (c.id === "caper") assert.equal(g.players[0].cash, 1700);
    if (c.id === "launder") assert.equal(g.players[0].cash, 1450);
    if (c.id === "auction") assert.equal(g.players[0].cash, 1620);
  }
});
test("nested counters unwind LIFO and cancelled purchases do not spend money", () => {
  let g = game();
  grant(g, 0, "launder");
  grant(g, 1, "arrest");
  grant(g, 2, "obstruct");
  g = act(g, { type: "play", card: "launder#0", tile: 39 });
  g = act(g, { type: "play", card: "arrest#0" }, 1);
  g = act(g, { type: "play", card: "obstruct#0" }, 2);
  g = resolve(g);
  assert.equal(g.deeds[39].owner, 0);
  assert.equal(g.players[0].cash, 1450);
  assert.equal(!!g.j!.prison[0], false);
  valid(g);
  g = game();
  grant(g, 0, "launder");
  grant(g, 1, "arrest");
  g = resolve(
    act(
      act(g, { type: "play", card: "launder#0", tile: 39 }),
      { type: "play", card: "arrest#0" },
      1,
    ),
  );
  assert.equal(g.deeds[39].owner, null);
  assert.equal(g.players[0].cash, 1500);
  assert.equal(g.j!.prison[0].kind, "super");
  valid(g);
});
test("new cards wait for a normal turn; doubles do not age them; hand limit discards to deck bottom", () => {
  let g = game();
  g.players[0].position = 8;
  g = act(g, { type: "roll" }, 0, [1, 1]);
  const id = g.players[0].cards.at(-1)!;
  g = act(g, { type: "end" });
  assert.equal(g.phase, "roll");
  assert.throws(() => act(g, { type: "play", card: id }));
  g.phase = "manage";
  g.extra = false;
  ["bribe", "cook", "pocket", "identity", "long", "zoning", "snitch"].forEach((c) =>
    grant(g, 0, c),
  );
  g = act(g, { type: "end" });
  assert.equal(g.phase, "discard");
  const cards = g.players[0].cards.slice(6);
  g = act(g, { type: "discard", cards });
  assert.equal(g.players[0].cards.length, 6);
  assert.equal(g.current, 1);
  valid(g);
});
test("event dice have the exact six physical faces", () => {
  for (const kind of ["chance", "chest"] as const)
    for (let face = 1; face <= 6; face++) {
      let g = game();
      g.phase = "card";
      g.draw = kind;
      g = resolve(act(g, { type: "event-roll" }, 0, [face]));
      assert.equal(g.j!.eventDie!.face, face);
      if (kind === "chance") {
        assert.equal(g.players[0].cards.length, face >= 4 ? 3 : face === 3 ? 4 : 3);
      } else assert.equal(g.players[0].cash, 1500 + [100, 200, 50, 50, 0, 0][face - 1]);
      assert.equal(!!g.j!.prison[0], kind === "chance" ? face >= 4 : face >= 5);
      valid(g);
    }
});
test("prison stay caps at two and super bail records every card; jail redirects cannot cycle", () => {
  let g = game();
  g.j!.prompt = { kind: "jail", player: 0, prison: "super", sender: 1, chain: [0] };
  g.phase = "response";
  g = resolve(g);
  for (let n = 0; n < 2; n++) {
    g.phase = "roll";
    g = act(g, { type: "stay" });
  }
  g.phase = "roll";
  assert.throws(() => act(g, { type: "stay" }));
  const ids = g.j!.prison[0].collected;
  assert.equal(ids.length, 3);
  g = resolve(act(g, { type: "bail-cards" }));
  assert.equal(g.j!.prison[0], undefined);
  assert.ok(ids.every((id) => g.players[1].cards.includes(id)));
  valid(g);
  g = game();
  grant(g, 0, "framed");
  g.j!.prompt = { kind: "jail", player: 0, prison: "normal", sender: null, chain: [1, 0] };
  g.phase = "response";
  assert.throws(() => act(g, { type: "play", card: "framed#0", to: 1 }));
});
test("hotel stock, local mortgages, development transfer and forced purchase affordability", () => {
  let g = game();
  g.phase = "manage";
  g.j!.resume = "manage";
  g.deeds[1] = { owner: 0, level: 3, mortgaged: false };
  g.deeds[3].owner = 0;
  g = act(g, { type: "mortgage", tile: 3 });
  assert.ok(g.deeds[3].mortgaged);
  g = act(g, { type: "offer", to: 1, give: [1], cashWant: 100 });
  g = resolve(act(g, { type: "accept", id: g.offer!.id }, 1));
  assert.equal(g.deeds[1].owner, 1);
  assert.equal(g.deeds[1].level, 3);
  grant(g, 0, "fraud");
  g.deeds[39] = { owner: 1, level: 0, mortgaged: true };
  cash(g, 0, 200);
  assert.throws(() => act(g, { type: "play", card: "fraud#0", tile: 39 }));
  valid(g);
});
test("final-round trigger is permanent and counts ten complete rounds, with fair ties", () => {
  let g = game(2);
  Object.values(g.deeds).forEach((d, i) => (d.owner = i % 2));
  g.phase = "manage";
  g.j!.resume = "manage";
  g.j!.finalRound = 11;
  g.j!.round = 1;
  g.deeds[1].owner = null;
  for (let i = 0; i < 22; i++) {
    g.phase = "manage";
    g.j!.resume = "manage";
    g = act(g, { type: "end" });
  }
  assert.equal(g.phase, "finished");
  assert.equal(g.j!.round, 11);
  assert.ok(g.j!.winners.length >= 1);
  valid(g);
});
test("debt can be funded, first bankruptcy settles cash and scores remaining players", () => {
  let g = game();
  cash(g, 0, 0);
  g.deeds[1].owner = 0;
  g.debts = [{ from: 0, to: 1, amount: 20, reason: "rent" }];
  g.phase = "debt";
  g.j!.resume = "manage";
  g = act(g, { type: "mortgage", tile: 1 });
  g = act(g, { type: "pay" });
  assert.equal(g.players[0].cash, 10);
  g.debts = [{ from: 0, to: 1, amount: 100, reason: "rent" }];
  g.phase = "debt";
  g = act(g, { type: "bankrupt" });
  assert.equal(g.players[1].cash, 1530);
  assert.equal(g.phase, "finished");
  assert.equal(g.players[0].out, true);
  assert.ok(!g.j!.winners.includes(0));
  assert.equal(score(g, 1), 1530);
  valid(g);
});
test("failed actions leave their input immutable and timed responses do not run early", () => {
  const g = game(),
    before = JSON.stringify(g);
  assert.throws(() => act(g, { type: "build", tile: 1 }));
  assert.throws(() => act(g, { type: "roll" }, 1));
  assert.equal(JSON.stringify(g), before);
  assert.equal(tickJail(g, Infinity), null);
  grant(g, 0, "cook");
  const next = act(g, { type: "play", card: "cook#0" });
  assert.equal(tickJail(next, 0), null);
  assert.equal(resolve(next).players[0].cash, 1999);
});
test("all revised tutorial checkpoints use real actions, including both endings and nested counters", () => {
  const lessons = jailLessons();
  assert.ok(lessons.length >= 35);
  for (const l of lessons) {
    let g = l.game;
    for (const m of l.moves) {
      try {
        const a = resolvedMove(g, m);
        assert.ok(matchesLessonAction(a, a));
        g = stepLesson(g, m, a);
        valid(g);
      } catch (e) {
        throw Error(`${l.title} / ${m.actor} ${m.action.type}: ${e}`);
      }
    }
  }
  assert.equal(lessons.at(-1)!.moves.at(-1)!.action.type, "end");
});
test("a cash card can fund an existing debt before that debt resumes", () => {
  let g = game();
  cash(g, 0, 5);
  g.deeds[1].owner = 0;
  g.debts = [{ from: 0, to: 1, amount: 20, reason: "rent" }];
  g.phase = "debt";
  g.j!.resume = "manage";
  grant(g, 0, "bribe");
  g = resolve(act(g, { type: "play", card: "bribe#0" }));
  assert.equal(g.phase, "manage");
  assert.equal(g.players[0].cash, 5);
  assert.equal(g.players[1].cash, 1510);
  valid(g);
});
test("the final purchase starts the countdown and exact asset ties share victory", () => {
  let g = game();
  Object.values(g.deeds).forEach((d) => (d.owner = 1));
  g.deeds[39].owner = null;
  g.players[0].position = 39;
  g.phase = "buy";
  g.j!.resume = "buy";
  g.j!.round = 3;
  g = resolve(act(g, { type: "buy" }));
  assert.equal(g.j!.finalRound, 13);
  assert.equal(g.j!.round, 3);
  g.deeds[1].owner = null;
  g = act(g, { type: "end" });
  assert.equal(g.j!.finalRound, 13);
  valid(g);
  let tie = game();
  tie.phase = "manage";
  tie.j!.resume = "manage";
  tie.j!.finalRound = 1;
  tie.j!.turnsInRound = 2;
  tie = act(tie, { type: "end" });
  assert.deepEqual(tie.j!.winners, [0, 1, 2]);
  assert.equal(tie.phase, "finished");
});
test("empty decks skip draws without inventing cards and unavailable buildings do not consume cards", () => {
  let g = game();
  for (const id of g.j!.normal) {
    g.players[1].cards.push(id);
    g.j!.readyAt[id] = 2;
  }
  g.j!.normal = [];
  const held = g.players[0].cards.length;
  g.players[0].position = 9;
  g = act(g, { type: "roll" }, 0, [1, 2]);
  assert.equal(g.players[0].cards.length, held);
  valid(g);
  g = game();
  grant(g, 0, "long");
  const streets = SPACES.filter((s) => s.kind === "street");
  streets.slice(0, 12).forEach((s) => (g.deeds[s.id] = { owner: 1, level: 5, mortgaged: false }));
  const target = streets[12].id;
  g.deeds[target].owner = 0;
  const before = JSON.stringify(g);
  assert.throws(() => act(g, { type: "play", card: "long#0", tile: target }));
  assert.equal(JSON.stringify(g), before);
  valid(g);
});
test("spending a prison card permanently disqualifies returning the stay cards", () => {
  let g = game();
  g.j!.prompt = { kind: "jail", player: 0, prison: "super", sender: 1, chain: [0] };
  g.j!.deadline = 1;
  g.phase = "response";
  g = resolve(g);
  const id = g.j!.prison[0].collected[0];
  g.j!.readyAt[id] = g.j!.ownTurns[0];
  g.phase = "manage";
  g.j!.resume = "manage";
  g = act(g, { type: "offer", to: 1, cardGive: [id], cashWant: 1 });
  g = resolve(act(g, { type: "accept", id: g.offer!.id }, 1));
  assert.ok(g.j!.prison[0].broken);
  g.j!.readyAt[id] = g.j!.ownTurns[1];
  g = act(g, { type: "offer", to: 0, cardGive: [id], cashWant: 1 }, 1);
  g = resolve(act(g, { type: "accept", id: g.offer!.id }, 0));
  g.phase = "roll";
  assert.ok(g.players[0].cards.includes(id));
  assert.throws(() => act(g, { type: "bail-cards" }));
  valid(g);
});

function possibleCard(g: Game, p: number): Action | null {
  for (const card of g.players[p].cards) {
    const c = jailCard(card),
      own = SPACES.filter((s) => g.deeds[s.id]?.owner === p).map((s) => s.id);
    const candidates: Action[] = [];
    for (let to = 0; to < g.players.length; to++) {
      if (to === p) continue;
      const theirs = SPACES.filter((s) => g.deeds[s.id]?.owner === to).map((s) => s.id);
      if (c.id === "robbery") {
        candidates.push({
          type: "play",
          card,
          want: g.players.flatMap((_, i) =>
            i !== p && g.j!.prison[i]
              ? ([SPACES.find((s) => g.deeds[s.id]?.owner === i)?.id].filter(
                  (t) => t !== undefined,
                ) as number[])
              : [],
          ),
        });
        continue;
      }
      if (c.target === "swap" || c.target === "swap2") {
        const n = c.target === "swap" ? 1 : 2;
        candidates.push({
          type: "play",
          card,
          to,
          give: own.slice(0, n),
          want: theirs.slice(0, n),
        });
        continue;
      }
      for (let tile = 0; tile < 40; tile++)
        candidates.push({
          type: "play",
          card,
          to,
          tile,
          count: 1,
          give: own.slice(0, 1),
          choice: "one",
        });
    }
    for (const a of candidates) {
      try {
        validateCard(g, p, a);
        return a;
      } catch {}
    }
  }
  return null;
}
test("twelve full 2–6 player games run the real engine with active cards and invariant checks", () => {
  const reports = [];
  const used = new Set<string>();
  for (let seed = 1; seed <= 12; seed++) {
    let state = seed * 1009;
    const random = () => {
      state = (1664525 * state + 1013904223) >>> 0;
      return state / 4294967296;
    };
    const n = [2, 3, 4, 6][(seed - 1) % 4];
    let g = createJail("WSIM23456", player("s0", "p0"), n, random);
    for (let i = 1; i < n; i++) g.players.push(player(`s${i}`, `p${i}`, i));
    g.players.forEach((p) => (p.ready = true));
    g = apply(g, g.players[0].id, { type: "start" }, random);
    let actions = 0;
    while (g.phase !== "finished" && actions++ < 20000) {
      let p = g.current,
        a: Action | undefined;
      const x = g.j!;
      if (g.phase === "response") {
        const candidates = g.players.map((_, i) => i).filter((i) => !x.passed.includes(i));
        p = candidates[0];
        if (random() < 0.35) a = possibleCard(g, p) ?? undefined;
        a ??= { type: "respond-pass" };
      } else if (g.phase === "choice") {
        p = x.prompt!.player;
        a = {
          type: "choose",
          choice:
            x.prompt!.kind === "mortgage"
              ? "keep"
              : g.players[p].cash >= 100 && random() < 0.75
                ? "pay"
                : "jail",
        };
      } else if (g.phase === "discard") a = { type: "discard", cards: g.players[p].cards.slice(6) };
      else if (g.phase === "auction") {
        const au = g.auction!;
        p = g.players.findIndex((_, i) => !au.passed.includes(i) && au.leader !== i);
        a = { type: "pass" };
        if (au.leader === null && g.players[p].cash > SPACES[au.tile].price! / 3)
          a = { type: "bid", bid: Math.ceil(SPACES[au.tile].price! / 3) };
      } else if (g.phase === "debt") {
        p = g.debts[0].from;
        const build = SPACES.find((s) => g.deeds[s.id]?.owner === p && g.deeds[s.id].level > 0),
          mortgage = SPACES.find(
            (s) => g.deeds[s.id]?.owner === p && !g.deeds[s.id].mortgaged && !g.deeds[s.id].level,
          );
        a =
          g.players[p].cash >= g.debts[0].amount
            ? { type: "pay" }
            : (possibleCard(g, p) ??
              (build
                ? { type: "sell-all", tile: build.id }
                : mortgage
                  ? { type: "mortgage", tile: mortgage.id }
                  : { type: "bankrupt" }));
      } else if (g.phase === "buy")
        a = { type: g.players[p].cash >= SPACES[g.players[p].position].price! ? "buy" : "auction" };
      else if (g.phase === "card") a = { type: "event-roll" };
      else if (g.phase === "roll" && x.prison[p])
        a = {
          type:
            x.prison[p].stays < 2 && random() < 0.5
              ? "stay"
              : x.prison[p].kind === "super" &&
                  !x.prison[p].broken &&
                  x.prison[p].collected.length &&
                  x.prison[p].collected.every((id) => g.players[p].cards.includes(id))
                ? "bail-cards"
                : "bail",
        };
      else {
        if (random() < 0.45) a = possibleCard(g, p) ?? undefined;
        if (!a && g.phase === "roll") a = { type: "roll" };
        if (!a && x.build) {
          try {
            const candidate = { type: "build", tile: x.build.tile };
            apply(g, g.players[p].id, candidate, random);
            a = candidate;
          } catch {}
        }
        a ??= { type: "end" };
      }
      try {
        g = apply(g, g.players[p].id, a, random);
        if (a.card) used.add(jailCard(a.card).id);
        valid(g);
      } catch (e) {
        throw Error(`seed ${seed} action ${actions} ${g.phase} ${JSON.stringify(a)}: ${e}`);
      }
    }
    assert.equal(g.phase, "finished", `seed ${seed} did not finish`);
    reports.push({ players: n, actions, round: g.j!.round, reason: g.j!.finishReason });
  }
  console.log(
    JSON.stringify({ productionSimulations: reports, cardTypesPlayed: [...used].sort() }),
  );
  assert.ok(used.size >= 20);
});

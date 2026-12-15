import { createBalanced, player, apply, type Game, type Action } from "./game";
import { change } from "./banknotes";
import { balancedEvent } from "./balanced-cards";
import type { Lesson, LessonMove } from "./tutorial";
import { diceRng } from "./tutorial";
import { line } from "./messages";
import { practiceName, tutorialText, type WorldTutorialKey } from "./tutorial-text";
import type { Lang } from "../i18n/core";
const m = (type: string, extra: Partial<Action> = {}, actor = 0, dice?: number[]): LessonMove => ({
  actor,
  action: { type, ...extra },
  dice,
});
const passes = (except = -1) =>
  [0, 1, 2].filter((p) => p !== except).map((p) => m("respond-pass", {}, p));
function grant(g: Game, p: number, type: string) {
  const id = type + "#0";
  g.j!.normal = g.j!.normal.filter((c) => c !== id);
  g.players[p].cards.push(id);
  g.j!.readyAt[id] = g.j!.ownTurns[p];
}
function free(g: Game, p = 0) {
  const id = "chance-8";
  g.decks.chance = g.decks.chance.filter((c) => c !== id);
  g.players[p].cards.push(id);
  g.j!.readyAt[id] = 0;
  return id;
}
function cash(g: Game, p: number, n: number) {
  g.players[p].cash = n;
  g.j!.notes[p] = change(n);
}
function base(lang: Lang) {
  let g = createBalanced("WORLD-DEMO", player("demo-you", practiceName(lang, 0)), 3, diceRng());
  g.players.push(
    player("demo-1", practiceName(lang, 1), 1),
    player("demo-2", practiceName(lang, 2), 2),
  );
  g.players.forEach((p) => (p.ready = true));
  g = apply(g, g.players[0].id, { type: "start" }, diceRng([6, 2, 1]));
  // The lessons play seat 0 and call seats 1 and 2 the two friends, but the start
  // shuffle seats demo-1 first. Chinese keeps the names exactly as before; other
  // languages name the seats in order, so "you" is the seat the learner plays.
  if (lang !== "zh") g.players.forEach((p, i) => (p.name = practiceName(lang, i)));
  g.current = 0;
  g.j!.starter = 0;
  g.events = [];
  g.eventSeq = 0;
  g.log = [line("world.log.tutorialStart").text];
  g.logRefs = [{ k: "world.log.tutorialStart" }];
  return g;
}
function jailed(g: Game, attempts = 0) {
  g.players[0].jail = 1;
  g.players[0].position = 10;
  g.j!.prison[0] = { kind: "normal", sender: null, stays: attempts, collected: [] };
}
function draw(g: Game, id: string, pos?: number) {
  const deck = balancedEvent(id)!.deck;
  g.decks[deck] = [id, ...g.decks[deck].filter((c) => c !== id)];
  g.draw = deck;
  g.phase = "card";
  g.j!.resume = "card";
  g.players[0].position = pos ?? (deck === "chance" ? 7 : 2);
}
/** The lessons, with their text and practice players in the given language. */
export function balancedLessons(lang: Lang = "zh"): Lesson[] {
  const list: Lesson[] = [];
  const T = (key: string) => tutorialText(lang, key as WorldTutorialKey);
  const add = (id: string, chapter: number, setup: (g: Game) => void, moves: LessonMove[]) => {
    const g = base(lang);
    setup(g);
    list.push({
      title: T(`world.tutorial.${id}.title`),
      chapter: T(`world.tutorial.chapter.${chapter}`),
      text: T(`world.tutorial.${id}.text`),
      tip: T(`world.tutorial.${id}.tip`),
      prepare: T(`world.tutorial.${id}.prepare`),
      game: g,
      moves,
    });
  };
  add("roll", 1, () => {}, [m("roll", {}, 0, [1, 2])]);
  add(
    "buy",
    1,
    (g) => {
      g.players[0].position = 3;
      g.phase = "buy";
      g.j!.resume = "buy";
    },
    [m("buy")],
  );
  add(
    "watch",
    1,
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
    },
    [
      m("end"),
      m("roll", {}, 1, [1, 4]),
      m("buy", {}, 1),
      m("end", {}, 1),
      m("roll", {}, 2, [1, 5]),
      m("buy", {}, 2),
      m("end", {}, 2),
    ],
  );
  add(
    "auction",
    1,
    (g) => {
      g.players[0].position = 14;
      g.phase = "buy";
      g.j!.resume = "buy";
    },
    [m("auction")],
  );
  add(
    "winAuction",
    1,
    (g) => {
      g.phase = "auction";
      g.j!.resume = "auction";
      g.auction = { tile: 14, bid: 0, leader: null, passed: [] };
    },
    [m("bid", { bid: 10 }), m("pass", {}, 1), m("pass", {}, 2)],
  );
  add(
    "rent",
    1,
    (g) => {
      g.deeds[3] = { owner: 1, level: 1, mortgaged: false };
    },
    [m("roll", {}, 0, [1, 2])],
  );
  add(
    "passGo",
    1,
    (g) => {
      g.players[0].position = 38;
    },
    [m("roll", {}, 0, [1, 2])],
  );
  add(
    "upgrade",
    2,
    (g) => {
      g.deeds[3].owner = 0;
    },
    [m("roll", {}, 0, [1, 2]), m("build", { tile: 3 })],
  );
  add(
    "doubles",
    2,
    (g) => {
      g.players[0].position = 1;
      g.deeds[3].owner = 0;
    },
    [m("roll", {}, 0, [1, 1]), m("build", { tile: 3 }), m("end")],
  );
  add(
    "noRemote",
    2,
    (g) => {
      g.players[0].position = 20;
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[3].owner = 0;
    },
    [m("end")],
  );
  add(
    "hotel",
    2,
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.players[0].position = 1;
      g.deeds[1] = { owner: 0, level: 4, mortgaged: false };
      g.j!.build = { player: 0, tile: 1 };
    },
    [m("build", { tile: 1 })],
  );
  add(
    "sell",
    2,
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[1] = { owner: 0, level: 2, mortgaged: false };
    },
    [m("sell", { tile: 1 })],
  );
  add(
    "mortgage",
    2,
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[3].owner = 0;
      g.deeds[1] = { owner: 0, level: 2, mortgaged: false };
    },
    [m("mortgage", { tile: 3 })],
  );
  add(
    "redeem",
    2,
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[3] = { owner: 0, level: 0, mortgaged: true };
    },
    [m("redeem", { tile: 3 })],
  );
  add(
    "trade",
    3,
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[3] = { owner: 1, level: 1, mortgaged: false };
    },
    [m("offer", { to: 1, give: [], want: [3], cashGive: 100, cashWant: 0 }), m("accept", {}, 1)],
  );
  add(
    "offer",
    3,
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[1].owner = 0;
      g.offer = {
        id: "guide-offer",
        from: 1,
        to: 0,
        give: [],
        want: [1],
        cashGive: 120,
        cashWant: 0,
        cardGive: [],
        cardWant: [],
      };
    },
    [m("accept", { id: "guide-offer" })],
  );
  add(
    "takeMortgaged",
    3,
    (g) => {
      g.deeds[3] = { owner: 0, level: 0, mortgaged: true };
      g.phase = "choice";
      g.j!.resume = "manage";
      g.j!.prompt = { kind: "mortgage", player: 0, tile: 3 };
    },
    [m("choose", { choice: "keep" })],
  );
  add(
    "railroad",
    3,
    (g) => {
      g.deeds[5].owner = g.deeds[15].owner = 1;
    },
    [m("roll", {}, 0, [1, 4])],
  );
  add(
    "utility",
    3,
    (g) => {
      g.players[0].position = 10;
      g.deeds[12].owner = g.deeds[28].owner = 1;
    },
    [m("roll", {}, 0, [1, 1])],
  );

  add("chance", 4, (g) => draw(g, "chance-7"), [m("draw")]);
  add("fateItem", 4, (g) => draw(g, "v2-chest-item-0"), [m("draw")]);
  add(
    "back3",
    4,
    (g) => {
      draw(g, "chest-7", 33);
      draw(g, "chance-9", 36);
    },
    [m("draw"), m("draw")],
  );
  add("choice", 4, (g) => draw(g, "v2-chance-choice"), [
    m("draw"),
    m("choose", { choice: "cash" }),
  ]);
  add(
    "tax",
    4,
    (g) => {
      g.players[0].position = 1;
    },
    [m("roll", {}, 0, [1, 2])],
  );
  add(
    "repairs",
    4,
    (g) => {
      g.deeds[1] = { owner: 0, level: 2, mortgaged: false };
      g.deeds[3] = { owner: 0, level: 5, mortgaged: false };
      draw(g, "chance-11");
    },
    [m("draw")],
  );
  add(
    "goJail",
    5,
    (g) => {
      g.players[0].position = 28;
    },
    [m("roll", {}, 0, [1, 1])],
  );
  add("jailDoubles", 5, (g) => jailed(g), [m("roll", {}, 0, [2, 2])]);
  add("jailWait", 5, (g) => jailed(g), [m("roll", {}, 0, [1, 2]), m("end")]);
  add("jailThird", 5, (g) => jailed(g, 2), [m("roll", {}, 0, [1, 2])]);
  add("bail", 5, (g) => jailed(g), [m("bail")]);
  add(
    "jailCard",
    5,
    (g) => {
      jailed(g);
      free(g);
    },
    [m("jail-card", { card: "chance-8" })],
  );
  add(
    "route",
    6,
    (g) => {
      grant(g, 0, "b-lam");
      g.deeds[1].owner = 0;
    },
    [m("play", { card: "b-lam#0", tile: 1 }), ...passes(0), m("build", { tile: 1 })],
  );
  add(
    "permit",
    6,
    (g) => {
      grant(g, 0, "b-zoning");
      g.deeds[11].owner = 0;
    },
    [m("play", { card: "b-zoning#0", tile: 11 }), ...passes(0)],
  );
  add(
    "bargain",
    6,
    (g) => {
      g.players[0].position = 39;
      g.phase = "buy";
      g.j!.resume = "buy";
      grant(g, 0, "b-launder");
    },
    [m("play", { card: "b-launder#0" }), ...passes(0)],
  );
  add(
    "relief",
    6,
    (g) => {
      grant(g, 0, "b-stick");
      g.deeds[14] = { owner: 1, level: 2, mortgaged: false };
      g.phase = "response";
      g.j!.resume = "manage";
      g.j!.prompt = { kind: "rent", player: 0, owner: 1, tile: 14, amount: 300, boosted: false };
      g.j!.deadline = Date.now() + 20000;
    },
    [m("play", { card: "b-stick#0" }), ...passes(0), ...passes()],
  );
  add(
    "caught",
    6,
    (g) => {
      g.current = 1;
      grant(g, 1, "b-pocket");
      grant(g, 0, "b-arrest");
    },
    [m("play", { card: "b-pocket#0", to: 0 }, 1), m("play", { card: "b-arrest#0" }), ...passes(0)],
  );
  add(
    "handLimit",
    6,
    (g) => {
      ["b-arrest", "b-zoning", "b-launder", "b-lam", "b-pocket", "b-stick", "b-bribe"].forEach(
        (id) => grant(g, 0, id),
      );
      g.phase = "manage";
      g.j!.resume = "manage";
    },
    [m("end"), m("discard", { cards: ["b-zoning#0"] })],
  );
  add(
    "raise",
    7,
    (g) => {
      cash(g, 0, 180);
      g.deeds[3].owner = 0;
      g.debts = [{ from: 0, to: 1, amount: 200, reason: T("world.tutorial.reason.rent") }];
      g.phase = "debt";
      g.j!.resume = "manage";
    },
    [m("mortgage", { tile: 3 }), m("pay")],
  );
  add(
    "bankrupt",
    7,
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[39] = { owner: 0, level: 5, mortgaged: false };
      g.players[1].position = 36;
      cash(g, 1, 20);
    },
    [m("end"), m("roll", {}, 1, [1, 2]), m("bankrupt", {}, 1)],
  );
  add(
    "final",
    7,
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.j!.round = 11;
      g.j!.finalRound = 11;
      g.players[1].position = g.players[2].position = 17;
      Object.values(g.deeds).forEach((d, i) => (d.owner = i % 3));
    },
    [
      m("end"),
      m("roll", {}, 1, [1, 2]),
      m("end", {}, 1),
      m("roll", {}, 2, [1, 2]),
      m("end", {}, 2),
    ],
  );
  return list;
}

import { jailSpaceRef } from "./jail-spaces";
import {
  cardBodyRef,
  cardTitle,
  cardTitleRef,
  dieFaces,
  line,
  pushLog,
  reason,
  refOf,
  spaceRef,
  worldError,
  type Line,
  type WorldKey,
} from "./messages";
import * as classic from "./classic";
import type { Game, Action, Player, View, Event, Offer } from "./classic";
import type { JailState, Task, Frame } from "./jail-types";
import { SPACES, GROUPS, groupSpaces } from "./data";
import { jailCard, cardIds } from "./jail-cards";
import { secureRandom, randomIndex } from "../random";
import { startingNotes, tender, change } from "./banknotes";
import { BALANCED_EVENTS, BALANCED_ITEMS, balancedEvent, balancedItemIds } from "./balanced-cards";

const j = (g: Game) => g.j!;
const balanced = (g: Pick<Game, "j">) => g.j?.version === 2;
function must(v: unknown, k: WorldKey): asserts v {
  if (!v) throw worldError(k);
}
const other = (g: Game, p: number, to: unknown): to is number =>
  Number.isInteger(to) &&
  typeof to === "number" &&
  !!g.players[to] &&
  to !== p &&
  !g.players[to].out;
const int = (n: unknown): n is number => Number.isSafeInteger(n) && Number(n) >= 0;
function log(g: Game, l: Line) {
  pushLog(g, l, 90);
}
function event(g: Game, data: Omit<Event, "id" | "text" | "k" | "p">, l: Line) {
  g.events = [...g.events, { ...data, text: l.text, k: l.k, p: l.p, id: ++g.eventSeq }].slice(-80);
  log(g, l);
}
const dice = (rng: () => number) => 1 + randomIndex(6, rng);
function shuffle<T>(a: T[], rng: () => number) {
  for (let i = a.length - 1; i > 0; i--) {
    const k = randomIndex(i + 1, rng);
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
}
export function createJail(code: string, host: Player, capacity: number, rng = secureRandom): Game {
  const g = classic.create(code, host, capacity, rng);
  g.decks = { chance: [], chest: [] };
  g.j = {
    version: 1,
    normal: shuffle(cardIds("normal"), rng),
    super: shuffle(cardIds("super"), rng),
    counts: { normal: 32, super: 12 },
    notes: {},
    readyAt: {},
    ownTurns: [],
    prison: {},
    handCounts: [],
    build: null,
    initialRoll: true,
    resume: "roll",
    queue: [],
    prompt: null,
    stack: [],
    passed: [],
    deadline: 0,
    round: 1,
    starter: 0,
    turnsInRound: 0,
    finalRound: null,
    winners: [],
    finishReason: null,
    eventDie: null,
  };
  g.log = [line("world.log.jailStart").text];
  g.logRefs = [{ k: "world.log.jailStart" }];
  return g;
}
export function projectJail(g: Game, id: string): View {
  const view = classic.project(g, id),
    self = view.self,
    x = structuredClone(j(g));
  x.counts = { normal: x.normal.length, super: x.super.length };
  x.normal = [];
  x.super = [];
  x.handCounts = g.players.map((p) => p.cards.length);
  x.notes = self >= 0 ? { [self]: x.notes[self] ?? [] } : {};
  x.readyAt = Object.fromEntries((g.players[self]?.cards ?? []).map((id) => [id, x.readyAt[id]]));
  x.prison = Object.fromEntries(
    Object.entries(x.prison).map(([p, v]) => [
      p,
      {
        ...v,
        collectedCount: v.collected.length,
        collected: Number(p) === self ? v.collected : [],
      },
    ]),
  );
  // Queued tasks contain only public consequences; private hands and shuffle order never leave the server.
  view.players = view.players.map((p, i) => ({ ...p, cards: i === self ? p.cards : [] }));
  if (view.offer && ![view.offer.from, view.offer.to].includes(self))
    view.offer = { ...view.offer, cardGive: [], cardWant: [] };
  view.j = x;
  return view;
}
export function createBalanced(
  code: string,
  host: Player,
  capacity: number,
  rng = secureRandom,
): Game {
  const g = createJail(code, host, capacity, rng),
    x = j(g);
  x.version = 2;
  x.normal = shuffle(balancedItemIds(), rng);
  x.super = [];
  x.counts = { normal: x.normal.length, super: 0 };
  x.activeUsed = false;
  g.decks = {
    chance: shuffle(
      BALANCED_EVENTS.filter((c) => c.deck === "chance").map((c) => c.id),
      rng,
    ),
    chest: shuffle(
      BALANCED_EVENTS.filter((c) => c.deck === "chest").map((c) => c.id),
      rng,
    ),
  };
  g.log = [line("world.log.balancedStart").text];
  g.logRefs = [{ k: "world.log.balancedStart" }];
  return g;
}

function validateBalancedCard(g: Game, p: number, a: Action) {
  const x = j(g),
    id = a.card!,
    c = jailCard(id),
    t = x.prompt,
    top = x.stack.at(-1);
  must(
    BALANCED_ITEMS.some((v) => v.id === c.id),
    "world.err.notInPool",
  );
  must(mature(g, p, id), "world.err.cardNextTurn");
  if (top) {
    must(
      c.timing === "counter" && top.actor !== p && !x.passed.includes(p),
      "world.err.reportTopOnly",
    );
    return;
  }
  must(c.timing !== "counter", "world.err.noItemToCounter");
  if (c.timing === "rent") {
    must(
      g.phase === "response" &&
        t?.kind === "rent" &&
        t.player === p &&
        !t.cancelled &&
        !t.relieved &&
        !x.passed.includes(p),
      "world.err.reliefBeforeRent",
    );
    return;
  }
  must(p === g.current && !t && !x.queue.length && !x.stack.length, "world.err.waitOwnPhase");
  must(!x.activeUsed, "world.err.oneActiveItem");
  must(["roll", "manage", "buy", "debt"].includes(g.phase), "world.err.eventFirst");
  if (g.phase === "debt")
    must(
      g.debts[0]?.from === p && ["b-pocket", "b-bribe"].includes(c.id),
      "world.err.raiseOwnCards",
    );
  if (c.timing === "move")
    must(g.phase === "roll" && x.initialRoll && !x.prison[p], "world.err.moveAfterJail");
  if (c.id === "b-lam") {
    const steps = ((a.tile ?? -100) - g.players[p].position + 40) % 40;
    must(int(a.tile) && a.tile < 40 && steps >= 1 && steps <= 6, "world.err.pickAhead");
  }
  if (c.id === "b-pocket") must(other(g, p, a.to), "world.err.pickOtherPlayer");
  if (c.id === "b-launder") {
    must(
      g.phase === "buy" && g.deeds[g.players[p].position]?.owner === null,
      "world.err.bargainLanded",
    );
    must(g.players[p].cash >= SPACES[g.players[p].position].price! - 50, "world.err.bargainCash");
  }
  if (c.id === "b-zoning") {
    const d = g.deeds[a.tile!],
      s = SPACES[a.tile!];
    must(
      d?.owner === p && s.kind === "street" && !d.mortgaged && d.level < 4,
      "world.err.pickOwnStreet",
    );
    must(!x.prison[p] && g.phase !== "buy", "world.err.buyOrJailFirst");
    must(classic.stock(g).houses > 0, "world.err.housesShort");
    must(g.players[p].cash >= GROUPS[s.group!].cost - 50, "world.err.permitCash");
  }
}

function executeBalancedCard(g: Game, f: Frame) {
  const x = j(g),
    p = f.actor,
    a = f.action,
    c = jailCard(f.card),
    t = x.prompt;
  if (c.id === "b-arrest") {
    const target = x.stack.at(-1);
    if (target) target.cancelled = true;
  }
  if (c.id === "b-bribe") money(g, null, p, 50, cardTitle(c.id));
  if (c.id === "b-pocket") money(g, a.to!, p, Math.min(50, g.players[a.to!].cash), cardTitle(c.id));
  if (c.id === "b-stick" && t?.kind === "rent" && !t.relieved) {
    t.amount = Math.max(0, t.amount - 100);
    t.relieved = true;
  }
  if (c.id === "b-zoning") {
    money(g, p, null, GROUPS[SPACES[a.tile!].group!].cost - 50, cardTitle(c.id));
    g.deeds[a.tile!].level++;
    event(
      g,
      { type: "build", player: p, to: a.tile },
      line("world.log.buildPermit", { name: g.players[p].name, space: spaceRef(a.tile!) }),
    );
  }
  if (c.id === "b-launder") {
    const tile = g.players[p].position;
    money(g, p, null, SPACES[tile].price! - 50, cardTitle(c.id));
    receive(g, p, [tile], true);
    x.resume = "manage";
    x.build = null;
  }
  if (c.timing === "move") {
    x.initialRoll = false;
    g.extra = false;
    g.dice = [];
    let steps = (a.tile! - g.players[p].position + 40) % 40;
    if (c.id === "b-train") {
      steps = 1;
      while (SPACES[(g.players[p].position + steps) % 40].kind !== "rail") steps++;
    }
    move(g, p, steps);
    x.queue.push({ kind: "land", player: p });
  }
}

function drawBalancedEvent(g: Game, rng: () => number) {
  const x = j(g),
    deck = g.draw!,
    id = g.decks[deck].shift()!,
    c = balancedEvent(id),
    p = g.current;
  must(c, "world.err.badDeck");
  g.draw = null;
  g.lastCard = id;
  x.resume = "manage";
  event(
    g,
    { type: "card", player: p, card: id },
    line("world.log.cardDrawn", {
      name: g.players[p].name,
      deck: { k: deck === "chance" ? "world.jailSpace.chance" : "world.jailSpace.chest" },
      title: cardTitleRef(id),
      body: cardBodyRef(id),
    }),
  );
  if (c.effect === "free") {
    acquire(g, p, id, true);
    pump(g, rng);
    return;
  }
  g.decks[deck].push(id);
  if (c.effect === "item") drawCards(g, p, "normal", 1);
  if (c.effect === "money") {
    if (c.value > 0) money(g, null, p, c.value, cardTitle(c.id));
    else debt(g, p, null, -c.value, cardTitle(c.id));
  }
  if (c.effect === "each")
    g.players.forEach((_, i) => {
      if (i !== p)
        debt(g, c.value > 0 ? i : p, c.value > 0 ? p : i, Math.abs(c.value), cardTitle(c.id));
    });
  if (c.effect === "repairs")
    debt(
      g,
      p,
      null,
      Object.values(g.deeds).reduce(
        (n, d) => n + (d.owner === p ? (d.level === 5 ? c.hotel! : d.level * c.value) : 0),
        0,
      ),
      cardTitle(c.id),
    );
  if (c.effect === "jail")
    x.queue.push({ kind: "jail", player: p, prison: "normal", sender: null, chain: [p] });
  if (c.effect === "choice") x.queue.push({ kind: "itinerary", player: p });
  if (["move", "back", "forward", "rail", "utility"].includes(c.effect)) {
    let steps =
      c.effect === "move"
        ? (c.value - g.players[p].position + 40) % 40 || 40
        : c.effect === "back"
          ? -c.value
          : c.value;
    if (c.effect === "rail" || c.effect === "utility") {
      steps = 1;
      while (SPACES[(g.players[p].position + steps) % 40].kind !== c.effect) steps++;
    }
    move(g, p, steps);
    x.queue.push({
      kind: "land",
      player: p,
      ...(c.effect === "rail" || c.effect === "utility" ? { special: c.effect } : {}),
    });
  }
  pump(g, rng);
}
export function jailRent(g: Pick<Game, "deeds">, tile: number, total = 7) {
  const d = g.deeds[tile],
    s = SPACES[tile];
  if (!d || d.owner === null || d.mortgaged) return 0;
  return s.kind === "street"
    ? s.rent![d.level] * (classic.complete(g, d.owner, tile) ? 2 : 1)
    : classic.rent(g, tile, total);
}
export function score(
  g: { players: { cash: number; jail: number }[]; deeds: Game["deeds"]; j?: JailState },
  p: number,
) {
  return (
    classic.netWorth(g, p) -
    (g.j?.prison[p] ? (g.j.version === 2 ? 50 : g.j.prison[p].kind === "super" ? 300 : 100) : 0)
  );
}
export function mature(g: Game | View, p: number, id: string) {
  return (
    g.players[p].cards.includes(id) &&
    (j(g as Game).readyAt[id] ?? Infinity) <= j(g as Game).ownTurns[p]
  );
}
function money(g: Game, from: number | null, to: number | null, amount: number, why: Line) {
  must(int(amount), "world.err.badAmount");
  if (from !== null) {
    must(g.players[from].cash >= amount, "world.err.noCash");
    j(g).notes[from] = tender(j(g).notes[from], amount);
    g.players[from].cash -= amount;
  }
  if (to !== null) {
    g.players[to].cash += amount;
    j(g).notes[to].push(...change(amount));
  }
  if (amount)
    event(
      g,
      {
        type: "money",
        player: from ?? to!,
        from: from ?? undefined,
        to: to ?? undefined,
        amount,
      },
      why,
    );
}
function acquire(g: Game, p: number, id: string, initial = false) {
  g.players[p].cards.push(id);
  j(g).readyAt[id] =
    j(g).ownTurns[p] + (initial || (balanced(g) && balancedEvent(id)?.effect === "free") ? 0 : 1);
}
function drawCards(g: Game, p: number, deck: "normal" | "super", count: number, initial = false) {
  const gained: string[] = [];
  for (let i = 0; i < count; i++) {
    const id = j(g)[deck].shift();
    if (!id) break;
    acquire(g, p, id, initial);
    gained.push(id);
  }
  if (gained.length)
    event(
      g,
      { type: "card", player: p },
      line(initial ? "world.log.gotCardsNow" : "world.log.gotCards", {
        name: g.players[p].name,
        count: gained.length,
        deck: { k: `world.deck.${deck}` },
      }),
    );
  else log(g, line("world.log.deckEmpty"));
  return gained;
}
function markSpent(g: Game, p: number, id: string) {
  const prison = j(g).prison[p];
  if (prison?.collected.includes(id)) prison.broken = true;
}
function discard(g: Game, p: number, id: string) {
  markSpent(g, p, id);
  g.players[p].cards = g.players[p].cards.filter((c) => c !== id);
  delete j(g).readyAt[id];
  const retained = balanced(g) && balancedEvent(id);
  if (retained) g.decks[retained.deck].push(id);
  else j(g)[jailCard(id).deck].push(id);
}
function transferCard(g: Game, from: number, to: number, id: string) {
  markSpent(g, from, id);
  g.players[from].cards = g.players[from].cards.filter((c) => c !== id);
  acquire(g, to, id);
}
function finish(g: Game, why: Line) {
  const x = j(g);
  const printed = (p: number) =>
    SPACES.reduce(
      (n, s) => n + (g.deeds[s.id]?.owner === p && !g.deeds[s.id].mortgaged ? s.price! : 0),
      0,
    );
  const ranking = g.players
    .map((p, i) => i)
    .filter((i) => !g.players[i].out)
    .sort(
      (a, b) =>
        score(g, b) - score(g, a) ||
        g.players[b].cash - g.players[a].cash ||
        printed(b) - printed(a),
    );
  const first = ranking[0];
  x.winners = ranking.filter(
    (p) =>
      score(g, p) === score(g, first) &&
      g.players[p].cash === g.players[first].cash &&
      printed(p) === printed(first),
  );
  g.winner = first;
  g.phase = "finished";
  x.finishReason = why.text;
  x.finishRef = refOf(why);
  x.prompt = null;
  x.stack = [];
  x.queue = [];
  x.deadline = 0;
  g.offer = null;
  log(
    g,
    line("world.log.finished", {
      reason: refOf(why),
      names: x.winners.map((p) => g.players[p].name),
    }),
  );
}
function ownedCheck(g: Game) {
  if (j(g).finalRound === null && Object.values(g.deeds).every((d) => d.owner !== null)) {
    j(g).finalRound = j(g).round + 10;
    log(g, line("world.log.finalRound", { round: j(g).finalRound! }));
  }
}
function advance(g: Game) {
  const x = j(g);
  g.offer = null;
  x.build = null;
  g.extra = false;
  g.doubles = 0;
  g.dice = [];
  g.lastCard = null;
  x.eventDie = null;
  x.initialRoll = true;
  x.activeUsed = false;
  x.turnsInRound++;
  if (x.turnsInRound === g.players.length) {
    if (x.finalRound !== null && x.round >= x.finalRound) {
      finish(g, line("world.finish.tenRounds"));
      return;
    }
    x.round++;
    x.turnsInRound = 0;
  }
  g.current = (g.current + 1) % g.players.length;
  g.turn++;
  x.ownTurns[g.current]++;
  x.resume = "roll";
  g.phase = "roll";
}
function debt(g: Game, from: number, to: number | null, amount: number, why: Line) {
  if (amount) j(g).queue.push({ kind: "debt", player: from, to, amount, ...reason(why) });
}
function window(g: Game, task: Task) {
  const x = j(g);
  x.prompt = task;
  x.passed = [];
  x.deadline = Date.now() + 20000;
  g.phase = ["caper", "mortgage", "itinerary"].includes(task.kind) ? "choice" : "response";
}
function move(g: Game, p: number, steps: number) {
  const person = g.players[p],
    from = person.position,
    path = Array.from(
      { length: Math.abs(steps) },
      (_, i) => (from + Math.sign(steps) * (i + 1) + 80) % 40,
    );
  j(g).build = null;
  person.position = (from + steps + 80) % 40;
  event(
    g,
    { type: "move", player: p, from, to: person.position, path },
    line("world.log.moveTo", {
      name: person.name,
      space: jailSpaceRef(person.position, j(g).version),
    }),
  );
  if (steps > 0 && path.includes(0))
    money(g, null, p, 200, line("world.log.passGo", { name: person.name }));
  if (!balanced(g) && path.includes(10)) drawCards(g, p, "normal", 1);
}
function land(
  g: Game,
  p: number,
  rng: () => number,
  train = false,
  special: "rail" | "utility" | null = null,
) {
  const x = j(g),
    s = SPACES[g.players[p].position],
    d = g.deeds[s.id];
  x.resume = "manage";
  if (d) {
    if (d.owner === null) {
      if (train) {
        d.owner = p;
        ownedCheck(g);
        event(
          g,
          { type: "buy", player: p, to: s.id },
          line("world.log.freeTake", { name: g.players[p].name, space: spaceRef(s.id) }),
        );
      } else x.resume = "buy";
    } else if (d.owner === p) {
      if (s.kind === "street" && !d.mortgaged && d.level < 5) x.build = { player: p, tile: s.id };
    } else if (!d.mortgaged) {
      let total = g.dice.reduce((a, b) => a + b, 0);
      if (s.kind === "utility" && (!total || special === "utility")) {
        const values = [dice(rng), dice(rng)];
        total = values[0] + values[1];
        event(
          g,
          { type: "roll", player: p, dice: values },
          line("world.log.utilityRoll", { dice: values.join(" + ") }),
        );
      }
      x.queue.push({
        kind: "rent",
        player: p,
        owner: d.owner,
        tile: s.id,
        amount: balanced(g) ? classic.rent(g, s.id, total, special) : jailRent(g, s.id, total),
        boosted: classic.complete(g, d.owner, s.id),
        reversed: train,
      });
    }
  } else if (s.kind === "chance" || s.kind === "chest") {
    g.draw = s.kind;
    x.resume = "card";
  } else if (balanced(g) && s.kind === "tax") debt(g, p, null, s.amount!, line(spaceRef(s.id).k));
  else if (balanced(g) ? s.id === 30 : [4, 30, 38].includes(s.id))
    x.queue.push({ kind: "jail", player: p, prison: "normal", sender: null, chain: [p] });
}
function jailNow(g: Game, t: Extract<Task, { kind: "jail" }>) {
  const x = j(g),
    old = x.prison[t.player];
  if (old && (old.kind === "super" || old.kind === t.prison)) return;
  const person = g.players[t.player];
  person.jail = 1;
  person.position = t.prison === "normal" ? 10 : 30;
  x.prison[t.player] = { kind: t.prison, sender: t.sender, stays: 0, collected: [] };
  if (!balanced(g)) x.prison[t.player].collected = drawCards(g, t.player, t.prison, 1);
  if (t.player === g.current) {
    g.extra = false;
    g.doubles = 0;
    x.build = null;
    x.resume = "manage";
  }
  event(
    g,
    { type: "jail", player: t.player, to: person.position },
    line(t.prison === "normal" ? "world.log.toJailNormal" : "world.log.toJailSuper", {
      name: person.name,
    }),
  );
}
function pump(g: Game, rng: () => number) {
  const x = j(g);
  if (g.phase === "finished") return;
  if (x.stack.length) {
    g.phase = "response";
    return;
  }
  if (x.prompt) {
    g.phase = ["caper", "mortgage", "itinerary"].includes(x.prompt.kind) ? "choice" : "response";
    return;
  }
  while (g.debts.length) {
    const d = g.debts[0];
    if (g.players[d.from].cash < d.amount) {
      g.phase = "debt";
      return;
    }
    money(
      g,
      d.from,
      d.to,
      d.amount,
      line("world.log.paid", {
        name: g.players[d.from].name,
        amount: d.amount,
        reason: d.reasonRef ?? d.reason,
      }),
    );
    g.debts.shift();
  }
  while (x.queue.length) {
    const t = x.queue.shift()!;
    if (t.kind === "debt") {
      g.debts.push({
        from: t.player,
        to: t.to,
        amount: t.amount,
        reason: t.reason,
        ...(t.reasonRef ? { reasonRef: t.reasonRef } : {}),
      });
      pump(g, rng);
      return;
    }
    if (t.kind === "land") {
      land(g, t.player, rng, t.train, t.special);
      continue;
    }
    if (t.kind === "move") {
      move(g, t.player, t.steps);
      land(g, t.player, rng);
      continue;
    }
    if (balanced(g) && t.kind === "purchase") continue;
    if (balanced(g) && t.kind === "jail") {
      jailNow(g, t);
      continue;
    }
    if (
      balanced(g) &&
      t.kind === "rent" &&
      !g.players[t.player].cards.some(
        (id) => jailCard(id).timing === "rent" && mature(g, t.player, id),
      )
    ) {
      g.debts.push({
        from: t.player,
        to: t.owner,
        amount: t.amount,
        ...reason(line("world.reason.rent", { space: spaceRef(t.tile) })),
      });
      pump(g, rng);
      return;
    }
    if (t.kind === "exit") {
      delete x.prison[t.player];
      g.players[t.player].jail = 0;
      if (t.player === g.current) x.resume = "roll";
      log(g, line("world.log.released", { name: g.players[t.player].name }));
      continue;
    }
    if (
      t.kind === "jail" &&
      x.prison[t.player] &&
      (x.prison[t.player].kind === "super" || x.prison[t.player].kind === t.prison)
    )
      continue;
    window(g, t);
    return;
  }
  g.phase = x.resume;
  x.deadline = 0;
  ownedCheck(g);
}
function receive(g: Game, p: number, tiles: number[], paid = false) {
  for (const tile of tiles) {
    g.deeds[tile].owner = p;
    if (g.deeds[tile].mortgaged) j(g).queue.push({ kind: "mortgage", player: p, tile });
  }
  if (j(g).build && tiles.includes(j(g).build!.tile)) j(g).build = null;
  ownedCheck(g);
  if (paid) for (const tile of tiles) j(g).queue.push({ kind: "purchase", player: p, tile });
}
function windowDone(g: Game, rng: () => number) {
  const x = j(g),
    t = x.prompt;
  x.prompt = null;
  x.passed = [];
  x.deadline = 0;
  if (!t) {
    pump(g, rng);
    return;
  }
  const pending = x.queue;
  x.queue = [];
  if (t.kind === "rent" && !t.cancelled)
    debt(
      g,
      t.reversed ? t.owner : t.player,
      t.reversed ? t.player : t.owner,
      t.amount,
      line(t.reversed ? "world.reason.rentReversed" : "world.reason.rent", {
        space: spaceRef(t.tile),
      }),
    );
  if (t.kind === "jail") jailNow(g, t);
  x.queue.push(...pending);
  pump(g, rng);
}
function ownTiles(g: Game, p: number, tiles: number[], n?: number) {
  must(
    Array.isArray(tiles) &&
      new Set(tiles).size === tiles.length &&
      (n === undefined || tiles.length === n),
    "world.err.pickCount",
  );
  for (const t of tiles) must(int(t) && g.deeds[t]?.owner === p, "world.err.ownerChanged");
}
function costForTransfer(g: Game, tiles: number[]) {
  return tiles.reduce((s, t) => s + (g.deeds[t].mortgaged ? classic.mortgageCost(t, false) : 0), 0);
}

export function validateCard(g: Game, p: number, a: Action) {
  if (balanced(g)) {
    validateBalancedCard(g, p, a);
    return;
  }
  const x = j(g),
    id = a.card;
  must(typeof id === "string" && mature(g, p, id), "world.err.cardReady");
  const c = jailCard(id),
    t = x.prompt,
    top = x.stack.at(-1);
  if (top) {
    must(c.timing === "counter", "world.err.answerTopCard");
    must(
      c.id === "obstruct" || jailCard(top.card).deck === "normal",
      "world.err.reportRegularOnly",
    );
    must(top.actor !== p, "world.err.counterOwn");
    must(!x.passed.includes(p), "world.err.alreadyPassed");
    return;
  }
  if (c.timing === "counter") throw worldError("world.err.nothingToCounter");
  if (c.timing === "active" || c.timing === "move") {
    must(
      p === g.current && !t && !x.queue.length && ["roll", "manage", "debt"].includes(g.phase),
      "world.err.waitOwnPhase",
    );
    if (g.phase === "debt")
      must(
        g.debts[0]?.from === p &&
          ["bribe", "pocket", "blackmail", "cook", "identity", "auction"].includes(c.id),
        "world.err.raiseLegalCards",
      );
    if (c.timing === "move")
      must(g.phase === "roll" && x.initialRoll && !x.prison[p], "world.err.moveFirstRoll");
  } else {
    must(t && g.phase === "response" && !x.passed.includes(p), "world.err.noWindow");
    if (c.timing === "rent") {
      must(t.kind === "rent" && !t.cancelled, "world.err.noRent");
      if (c.id === "hike") must(t.owner === p && !t.boosted, "world.err.hikeOnlyOwner");
      else must(t.player === p && !t.reversed, "world.err.reliefOnlyTenant");
    }
    if (c.timing === "jail") must(t.kind === "jail" && t.player === p, "world.err.blameOnlyJailed");
    if (c.timing === "purchase")
      must(
        t.kind === "purchase" && t.player !== p && !t.stolen && g.deeds[t.tile].owner === t.player,
        "world.err.noFreshPurchase",
      );
    if (c.timing === "release")
      must(t.kind === "release" && t.player !== p && !t.loaned?.includes(p), "world.err.noRelease");
  }
  const tile = a.tile,
    ds = tile === undefined ? undefined : g.deeds[tile];
  if (c.target === "player" && !(c.id === "blackmail" && a.choice === "all"))
    must(other(g, p, a.to), "world.err.pickOtherPlayer");
  if (c.id === "framed") {
    must(t?.kind === "jail" && !t.chain.includes(a.to!), "world.err.blameRepeat");
  }
  if (c.target === "space") must(int(tile) && tile < 40, "world.err.pickSpace");
  if (c.target === "own") {
    must(
      ds?.owner === p && SPACES[tile!].kind === "street" && !ds.mortgaged,
      "world.err.pickOwnColor",
    );
    if (c.id === "zoning") {
      must(
        int(a.count) && a.count >= 1 && a.count <= 2 && ds.level + a.count <= 4,
        "world.err.permitHouses",
      );
      must(classic.stock(g).houses >= a.count, "world.err.housesShort");
    } else must(ds.level < 5 && classic.stock(g).hotels > 0, "world.err.hotelTarget");
  }
  if (c.target === "unowned") must(ds?.owner === null, "world.err.pickUnowned");
  if (c.target === "other" && c.id !== "robbery") {
    must(ds && ds.owner !== null && ds.owner !== p, "world.err.pickTheirProperty");
    if (["fraud", "scam"].includes(c.id))
      must(!classic.complete(g, ds.owner, tile!), "world.err.breakGroup");
  }
  if (c.target === "swap" || c.target === "swap2") {
    const n = c.target === "swap" ? 1 : 2;
    must(other(g, p, a.to), "world.err.chooseTradePartner");
    ownTiles(g, p, a.give ?? [], n);
    ownTiles(g, a.to!, a.want ?? [], n);
    for (const v of [...a.give!, ...a.want!])
      must(!classic.complete(g, g.deeds[v].owner!, v), "world.err.swapFullGroup");
  }
  if (c.target === "bank-swap") {
    ownTiles(g, p, a.give ?? [], 1);
    const d = g.deeds[a.give![0]];
    must(d.level === 0 && !d.mortgaged && ds?.owner === null, "world.err.landSwapUnmortgaged");
  }
  if (c.target === "group")
    must(
      ds && ds.owner !== null && ds.owner !== p && classic.complete(g, ds.owner, tile!),
      "world.err.pickFullGroup",
    );
  if (c.id === "robbery") {
    const targets = g.players
      .map((_, i) => i)
      .filter((i) => i !== p && x.prison[i] && Object.values(g.deeds).some((d) => d.owner === i));
    const tiles = a.want ?? [];
    must(
      targets.length > 0 &&
        tiles.length === targets.length &&
        new Set(tiles).size === tiles.length &&
        targets.every((i) => tiles.filter((t) => g.deeds[t]?.owner === i).length === 1),
      "world.err.pickJailedEach",
    );
  }
  if (c.id === "trespass")
    must(
      Object.values(g.deeds).some((d) => d.owner === null),
      "world.err.noOpenLand",
    );
  let price = 0,
    fees = 0;
  if (c.id === "cook") price = 1;
  if (c.id === "launder") price = 50;
  if (c.id === "fraud") price = SPACES[tile!].price! / 2;
  if (c.id === "scam") price = 1;
  if (c.id === "greasy") price = 500;
  if (["fraud", "scam", "greasy"].includes(c.id))
    fees = costForTransfer(g, c.id === "greasy" ? groupSpaces(tile!).map((s) => s.id) : [tile!]);
  must(g.players[p].cash >= price + fees, "world.err.buyoutCash");
}

function executeCard(g: Game, f: Frame, rng: () => number) {
  if (balanced(g)) {
    executeBalancedCard(g, f);
    return;
  }
  const x = j(g),
    p = f.actor,
    a = f.action,
    c = jailCard(f.card),
    id = c.id,
    t = x.prompt,
    tile = a.tile!,
    to = a.to!;
  if (id === "arrest" || id === "obstruct") {
    const target = x.stack.at(-1);
    if (target) {
      target.cancelled = true;
      if (id === "arrest")
        x.queue.push({
          kind: "jail",
          player: target.actor,
          prison: "super",
          sender: p,
          chain: [target.actor],
        });
    }
    return;
  }
  if (id === "bait" || id === "insider") {
    receive(g, p, a.want!);
    receive(g, to, a.give!);
  }
  if (id === "fraud" || id === "scam" || id === "greasy") {
    const owner = g.deeds[tile].owner!,
      tiles = id === "greasy" ? groupSpaces(tile).map((s) => s.id) : [tile];
    money(
      g,
      p,
      owner,
      id === "fraud" ? SPACES[tile].price! / 2 : id === "scam" ? 1 : 500,
      cardTitle(c.id),
    );
    receive(g, p, tiles, true);
  }
  if (id === "bribe")
    for (let i = 0; i < g.players.length; i++)
      if (i !== p)
        debt(
          g,
          i,
          p,
          Object.values(g.deeds).filter((d) => d.owner === p).length * 10,
          cardTitle(c.id),
        );
  if (id === "zoning" || id === "long") {
    g.deeds[tile].level = id === "long" ? 5 : g.deeds[tile].level + a.count!;
    if (g.deeds[tile].level === 5 && x.build?.tile === tile) x.build = null;
    event(
      g,
      { type: "build", player: p, to: tile },
      id === "long"
        ? line("world.log.freeHotel", { name: g.players[p].name, space: spaceRef(tile) })
        : line("world.log.freeHouses", {
            name: g.players[p].name,
            space: spaceRef(tile),
            count: a.count!,
          }),
    );
  }
  if (id === "evict" && t?.kind === "rent") {
    t.cancelled = true;
    x.queue.push({ kind: "jail", player: t.owner, prison: "super", sender: p, chain: [t.owner] });
  }
  if (id === "framed" && t?.kind === "jail") {
    t.player = to;
    t.chain.push(to);
  }
  if (id === "loan" && t?.kind === "release") {
    t.loaned = [...(t.loaned ?? []), p];
    x.queue.unshift({
      kind: "debt",
      player: t.player,
      to: p,
      amount: 150,
      ...reason(cardTitle(c.id)),
    });
  }
  if (id === "launder" || id === "auction") {
    if (id === "launder") money(g, p, null, 50, cardTitle(c.id));
    else money(g, null, p, SPACES[tile].price!, cardTitle(c.id));
    receive(g, p, [tile], id === "launder");
  }
  if (c.timing === "move") {
    x.initialRoll = false;
    g.extra = false;
    g.dice = [];
    let steps = 1;
    if (id === "lam") steps = (tile - g.players[p].position + 40) % 40 || 40;
    else
      while (
        !(id === "train"
          ? SPACES[(g.players[p].position + steps) % 40].kind === "rail"
          : g.deeds[(g.players[p].position + steps) % 40]?.owner === null)
      )
        steps++;
    move(g, p, steps);
    x.queue.push({ kind: "land", player: p, train: id === "train" });
  }
  if (id === "petty" && t?.kind === "purchase") {
    t.stolen = true;
    receive(g, p, [t.tile]);
  }
  if (id === "pocket")
    for (let from = 0; from < g.players.length; from++) {
      if (from === p) continue;
      const notes = x.notes[from];
      if (!notes.length) continue;
      const n = notes.splice(randomIndex(notes.length, rng), 1)[0];
      g.players[from].cash -= n;
      g.players[p].cash += n;
      x.notes[p].push(n);
      event(
        g,
        { type: "money", player: from, from, to: p, amount: n },
        line("world.log.pickBill", {
          name: g.players[p].name,
          from: g.players[from].name,
          bill: n,
        }),
      );
    }
  if (id === "hike" && t?.kind === "rent") {
    t.amount *= 2;
    t.boosted = true;
  }
  if (id === "stick" && t?.kind === "rent") t.reversed = true;
  if (id === "snitch")
    x.queue.push({ kind: "jail", player: to, prison: "super", sender: p, chain: [to] });
  if (id === "swindle") {
    if (x.build?.tile === a.give![0]) x.build = null;
    g.deeds[a.give![0]].owner = null;
    receive(g, p, [tile]);
  }
  if (id === "blackmail")
    for (let i = 0; i < g.players.length; i++)
      if (i !== p && (a.choice === "all" || i === to))
        debt(g, i, p, a.choice === "all" ? 50 : 150, cardTitle(c.id));
  if (id === "caper")
    for (let i = 0; i < g.players.length; i++)
      if (i !== p) x.queue.push({ kind: "caper", player: i, sender: p });
  if (id === "cook") {
    money(g, p, null, 1, cardTitle(c.id));
    money(g, null, p, 500, cardTitle(c.id));
  }
  if (id === "forgery") receive(g, p, [tile]);
  if (id === "identity") {
    const cash = g.players[p].cash;
    g.players[p].cash = g.players[to].cash;
    g.players[to].cash = cash;
    [x.notes[p], x.notes[to]] = [x.notes[to], x.notes[p]];
    event(
      g,
      { type: "trade", player: p, to },
      line("world.log.walletSwap", { name: g.players[p].name, to: g.players[to].name }),
    );
  }
  if (id === "robbery") receive(g, p, a.want!);
  if (id === "shoplift")
    for (let from = 0; from < g.players.length; from++) {
      if (from === p) continue;
      const cards = g.players[from].cards.filter((id) => jailCard(id).deck === "normal");
      if (cards.length) {
        transferCard(g, from, p, cards[randomIndex(cards.length, rng)]);
        log(
          g,
          line("world.log.cardTaken", { name: g.players[p].name, from: g.players[from].name }),
        );
      }
    }
}
function resolveStack(g: Game, rng: () => number) {
  const x = j(g),
    pending = x.queue;
  x.queue = [];
  while (x.stack.length) {
    const f = x.stack.pop()!;
    if (f.cancelled) log(g, line("world.log.cancelled", { title: cardTitleRef(f.card) }));
    else executeCard(g, f, rng);
    x[jailCard(f.card).deck].push(f.card);
    delete x.readyAt[f.card];
  }
  x.queue.push(...pending);
  x.passed = [];
  if (x.prompt) x.deadline = Date.now() + 20000;
  pump(g, rng);
}
function passResponse(g: Game, p: number, rng: () => number) {
  const x = j(g);
  must(g.phase === "response", "world.err.noResponse");
  must(!x.passed.includes(p), "world.err.alreadyWaiting");
  x.passed.push(p);
  if (x.passed.length === g.players.length) {
    if (x.stack.length) resolveStack(g, rng);
    else windowDone(g, rng);
  }
}
export function tickJail(source: Game, now = Date.now(), rng = secureRandom) {
  if (!source.j || source.phase !== "response" || !source.j.deadline || source.j.deadline > now)
    return null;
  const g = structuredClone(source);
  if (j(g).stack.length) resolveStack(g, rng);
  else windowDone(g, rng);
  return g;
}

function validateOffer(g: Game, o: Offer) {
  must(other(g, o.from, o.to), "world.err.pickOtherPlayer");
  ownTiles(g, o.from, o.give);
  ownTiles(g, o.to, o.want);
  for (const amount of [o.cashGive, o.cashWant])
    must(int(amount) && amount <= 10000000, "world.err.badAmount");
  for (const [p, cards] of [
    [o.from, o.cardGive],
    [o.to, o.cardWant],
  ] as [number, string[]][]) {
    must(
      Array.isArray(cards) &&
        cards.length <= 44 &&
        new Set(cards).size === cards.length &&
        cards.every((id) => mature(g, p, id)),
      "world.err.tradeCards",
    );
  }
  must(
    g.players[o.from].cash >= o.cashGive && g.players[o.to].cash >= o.cashWant,
    "world.err.offerorCashShort",
  );
  must(
    g.players[o.from].cash - o.cashGive + o.cashWant >= costForTransfer(g, o.want) &&
      g.players[o.to].cash - o.cashWant + o.cashGive >= costForTransfer(g, o.give),
    "world.err.tradeInterest",
  );
  must(
    o.give.length +
      o.want.length +
      o.cashGive +
      o.cashWant +
      o.cardGive.length +
      o.cardWant.length >
      0,
    "world.err.fillTrade",
  );
}
function completeAuction(g: Game) {
  const a = g.auction!;
  if (a.leader !== null) {
    money(
      g,
      a.leader,
      null,
      a.bid,
      line("world.log.auctionWon", {
        name: g.players[a.leader].name,
        bid: a.bid,
        space: spaceRef(a.tile),
      }),
    );
    receive(g, a.leader, [a.tile], true);
  } else log(g, line("world.log.auctionUnsold", { space: spaceRef(a.tile) }));
  g.auction = null;
  j(g).resume = "manage";
}

export function applyJail(source: Game, actor: string, a: Action, rng = secureRandom): Game {
  must(a && typeof a.type === "string", "world.err.actionInvalid");
  const g = structuredClone(source),
    p = g.players.findIndex((v) => v.id === actor);
  must(p >= 0, "world.err.noSeat");
  const x = j(g),
    me = g.players[p];
  if (a.type === "chat") {
    const text = typeof a.text === "string" ? a.text.trim() : "";
    must(text.length > 0 && text.length <= 180, "world.err.chatLength");
    g.chat = [...g.chat, { name: me.name, text, time: Date.now() }].slice(-60);
    return g;
  }
  if (g.phase === "lobby") {
    if (a.type !== "start") return classic.apply(g, actor, a, rng);
    must(
      g.host === actor && g.players.length >= 2 && g.players.every((p) => p.ready),
      "world.err.waitReadyHost",
    );
    g.players = shuffle(g.players, rng);
    x.ownTurns = g.players.map(() => 1);
    g.players.forEach((v, i) => {
      x.notes[i] = startingNotes();
      if (!balanced(g)) drawCards(g, i, "normal", 2, true);
    });
    let candidates = g.players.map((_, i) => i);
    for (let tries = 0; candidates.length > 1 && tries < 100; tries++) {
      const rolls = candidates.map((player) => ({ player, n: dice(rng) })),
        high = Math.max(...rolls.map((r) => r.n));
      log(
        g,
        line("world.log.firstRolls", {
          rolls: rolls.map((r) => `${g.players[r.player].name} ${r.n}`).join(" · "),
        }),
      );
      candidates = rolls.filter((r) => r.n === high).map((r) => r.player);
    }
    g.current = candidates[randomIndex(candidates.length, rng)];
    x.starter = g.current;
    g.phase = "roll";
    x.resume = "roll";
    log(g, line("world.log.order", { name: g.players[g.current].name }));
    return g;
  }
  if (a.type === "rematch") {
    must(g.phase === "finished" && g.host === actor, "world.err.rematchHost");
    const next = createBalanced(
      g.code,
      { ...g.players[0], cash: 1500, position: 0, jail: 0, out: false, ready: false, cards: [] },
      g.capacity,
      rng,
    );
    next.players = g.players.map((v) => ({
      ...v,
      cash: 1500,
      position: 0,
      jail: 0,
      out: false,
      ready: false,
      cards: [],
    }));
    next.host = g.host;
    next.revision = g.revision;
    next.receipts = g.receipts;
    return next;
  }
  must(g.phase !== "finished" && !me.out, "world.err.finished");
  if (a.type === "play") {
    validateCard(g, p, a);
    if (balanced(g) && ["active", "move"].includes(jailCard(a.card!).timing)) x.activeUsed = true;
    if (g.phase === "debt") {
      x.queue.unshift(
        ...g.debts.map((d) => ({
          kind: "debt" as const,
          player: d.from,
          to: d.to,
          amount: d.amount,
          reason: d.reason,
          ...(d.reasonRef ? { reasonRef: d.reasonRef } : {}),
        })),
      );
      g.debts = [];
    }
    const id = a.card!;
    markSpent(g, p, id);
    me.cards = me.cards.filter((c) => c !== id);
    x.stack.push({ actor: p, card: id, action: a });
    x.passed = [p];
    x.deadline = Date.now() + 20000;
    g.phase = "response";
    g.offer = null;
    g.lastCard = id;
    event(
      g,
      { type: "card", player: p, card: id },
      line("world.log.played", { name: me.name, title: cardTitleRef(id) }),
    );
    return g;
  }
  if (a.type === "respond-pass") {
    passResponse(g, p, rng);
    return g;
  }
  if (a.type === "choose") {
    const t = x.prompt;
    must(g.phase === "choice" && t?.player === p, "world.err.waitChooser");
    const pending = x.queue;
    x.queue = [];
    x.prompt = null;
    x.deadline = 0;
    if (t.kind === "itinerary") {
      must(a.choice === "cash" || ["1", "2", "3"].includes(a.choice ?? ""), "world.err.cashOrMove");
      if (a.choice === "cash") money(g, null, p, 25, line("world.reason.itinerary"));
      else {
        move(g, p, Number(a.choice));
        x.queue.push({ kind: "land", player: p });
      }
    } else if (t.kind === "caper") {
      must(a.choice === "pay" || a.choice === "jail", "world.err.payOrJailChoice");
      if (a.choice === "pay") {
        must(me.cash >= 100, "world.err.payOrJail");
        money(g, p, t.sender, 100, line("world.item.caper.title"));
      } else
        x.queue.push({ kind: "jail", player: p, prison: "super", sender: t.sender, chain: [p] });
    } else if (t.kind === "mortgage") {
      must(g.deeds[t.tile].owner === p, "world.err.titleChanged");
      must(a.choice === "keep" || a.choice === "redeem", "world.err.keepOrRedeem");
      const amount = classic.mortgageCost(t.tile, a.choice === "redeem");
      if (a.choice === "redeem") must(me.cash >= amount, "world.err.redeemCash");
      debt(g, p, null, amount, line("world.reason.receiveMortgage"));
      if (a.choice === "redeem") g.deeds[t.tile].mortgaged = false;
    } else throw worldError("world.err.badChoice");
    x.queue.push(...pending);
    pump(g, rng);
    return g;
  }
  if (a.type === "discard") {
    must(p === g.current && g.phase === "discard", "world.err.noDiscard");
    const cards = a.cards ?? [];
    must(
      Array.isArray(cards) &&
        cards.length === me.cards.length - 6 &&
        new Set(cards).size === cards.length &&
        cards.every((c) => me.cards.includes(c)),
      "world.err.pickDiscard",
    );
    cards.forEach((id) => discard(g, p, id));
    advance(g);
    return g;
  }
  if (a.type === "bid" || a.type === "pass") {
    const au = g.auction;
    must(g.phase === "auction" && au && !au.passed.includes(p), "world.err.bidOutOrOver");
    if (a.type === "bid") {
      must(int(a.bid) && a.bid > au.bid && a.bid <= me.cash, "world.err.bidRangeItem");
      au.bid = a.bid;
      au.leader = p;
      log(g, line("world.log.bid", { name: me.name, bid: a.bid! }));
    } else {
      must(au.leader !== p, "world.err.leaderCantPass");
      au.passed.push(p);
    }
    if (au.passed.length >= g.players.length - (au.leader === null ? 0 : 1)) completeAuction(g);
    else return g;
    pump(g, rng);
    return g;
  }
  if (
    [
      "build",
      "sell",
      "sell-all",
      "mortgage",
      "redeem",
      "offer",
      "accept",
      "reject",
      "pay",
      "bankrupt",
    ].includes(a.type)
  ) {
    must(
      ["roll", "manage", "buy", "card", "debt"].includes(g.phase) && !x.prompt && !x.stack.length,
      "world.err.responseOrEvent",
    );
    if (g.phase === "debt" && !["offer", "accept", "reject"].includes(a.type))
      must(g.debts[0].from === p, "world.err.waitDebtorShort");
    if (a.type === "offer") {
      must(!g.offer, "world.err.offerPending");
      const o: Offer = {
        id: crypto.randomUUID(),
        from: p,
        to: a.to!,
        give: a.give ?? [],
        want: a.want ?? [],
        cashGive: a.cashGive ?? 0,
        cashWant: a.cashWant ?? 0,
        cardGive: a.cardGive ?? [],
        cardWant: a.cardWant ?? [],
      };
      validateOffer(g, o);
      g.offer = o;
      log(g, line("world.log.offer", { name: me.name, to: g.players[o.to].name }));
      return g;
    }
    if (a.type === "accept" || a.type === "reject") {
      const o = g.offer;
      must(o && o.id === a.id, "world.err.thisOfferExpired");
      if (a.type === "reject") {
        must(p === o.from || p === o.to, "world.err.notTradeParty");
        g.offer = null;
        return g;
      }
      must(o.to === p, "world.err.offerReceiverOnly");
      validateOffer(g, o);
      money(g, o.from, o.to, o.cashGive, line("world.reason.tradeCash"));
      money(g, o.to, o.from, o.cashWant, line("world.reason.tradeCash"));
      receive(g, o.from, o.want);
      receive(g, o.to, o.give);
      o.cardGive.forEach((id) => transferCard(g, o.from, o.to, id));
      o.cardWant.forEach((id) => transferCard(g, o.to, o.from, id));
      g.offer = null;
      event(
        g,
        { type: "trade", player: o.from, to: o.to },
        line("world.log.trade", { from: g.players[o.from].name, to: me.name }),
      );
      pump(g, rng);
      return g;
    }
    if (a.type === "pay") {
      must(g.phase === "debt" && g.debts[0]?.from === p, "world.err.noDebt");
      must(me.cash >= g.debts[0].amount, "world.err.raiseFirst");
      pump(g, rng);
      return g;
    }
    if (a.type === "bankrupt") {
      const d = g.debts[0];
      must(
        g.phase === "debt" && d?.from === p && classic.liquidValue(g, p) < d.amount,
        "world.err.canStillRaise",
      );
      money(g, p, d.to, Math.min(me.cash, d.amount), line("world.reason.finalCash"));
      me.out = true;
      g.debts = [];
      finish(g, line("world.finish.firstBankrupt", { name: me.name }));
      return g;
    }
    const tile = a.tile!,
      s = SPACES[tile],
      d = g.deeds[tile];
    must(d && d.owner === p, "world.err.manageOwnOnly");
    if (a.type === "build") {
      must(
        p === g.current &&
          g.phase === "manage" &&
          x.build?.player === p &&
          x.build.tile === tile &&
          !x.prison[p],
        "world.err.upgradeLanded",
      );
      must(s.kind === "street" && !d.mortgaged && d.level < 5, "world.err.cantBuild");
      must(
        d.level === 4 ? classic.stock(g).hotels > 0 : classic.stock(g).houses > 0,
        "world.err.stockShort",
      );
      money(
        g,
        p,
        null,
        GROUPS[s.group!].cost,
        line("world.log.paidUpgrade", { name: me.name, space: spaceRef(s.id) }),
      );
      d.level++;
      x.build = null;
      event(
        g,
        { type: "build", player: p, to: tile },
        d.level === 5
          ? line("world.log.upHotel", { space: spaceRef(s.id) })
          : line("world.log.upHouses", { space: spaceRef(s.id), count: d.level }),
      );
    }
    if (a.type === "sell" || a.type === "sell-all") {
      must(s.kind === "street" && d.level > 0, "world.err.nothingToSell");
      const n = a.type === "sell-all" ? d.level : 1;
      if (d.level === 5 && n === 1) must(classic.stock(g).houses >= 4, "world.err.fourHousesLot");
      d.level -= n;
      money(
        g,
        null,
        p,
        (n * GROUPS[s.group!].cost) / 2,
        line("world.log.sellBack", { name: me.name, space: spaceRef(s.id) }),
      );
    }
    if (a.type === "mortgage") {
      must(!d.mortgaged && d.level === 0, "world.err.sellAllFirstNoRepeat");
      d.mortgaged = true;
      money(
        g,
        null,
        p,
        s.price! / 2,
        line("world.log.mortgage", { name: me.name, space: spaceRef(s.id) }),
      );
      if (x.build?.tile === tile) x.build = null;
    }
    if (a.type === "redeem") {
      must(d.mortgaged, "world.err.notMortgaged");
      money(
        g,
        p,
        null,
        classic.mortgageCost(tile),
        line("world.log.redeem", { name: me.name, space: spaceRef(s.id) }),
      );
      d.mortgaged = false;
    }
    return g;
  }
  must(p === g.current, "world.err.notYourTurn");
  if (balanced(g) && a.type === "draw") {
    must(g.phase === "card" && g.draw, "world.err.noEventCard");
    drawBalancedEvent(g, rng);
    return g;
  }
  if (balanced(g) && ["bail", "jail-card", "roll"].includes(a.type) && x.prison[p]) {
    must(g.phase === "roll", "world.err.jailAtStart");
    const prison = x.prison[p];
    x.resume = "manage";
    g.extra = false;
    g.doubles = 0;
    if (a.type === "bail") {
      debt(g, p, null, 50, line("world.reason.jailFee"));
      x.queue.push({ kind: "exit", player: p });
    } else if (a.type === "jail-card") {
      must(
        typeof a.card === "string" &&
          me.cards.includes(a.card) &&
          balancedEvent(a.card)?.effect === "free",
        "world.err.pickJailCard",
      );
      discard(g, p, a.card);
      x.queue.push({ kind: "exit", player: p });
    } else {
      g.dice = [dice(rng), dice(rng)];
      event(
        g,
        { type: "roll", player: p, dice: g.dice },
        line("world.log.tryDoubles", { name: me.name, dice: g.dice.join(" + ") }),
      );
      prison.stays++;
      if (g.dice[0] === g.dice[1] || prison.stays === 3) {
        if (g.dice[0] !== g.dice[1]) debt(g, p, null, 50, line("world.reason.thirdFail"));
        x.queue.push(
          { kind: "exit", player: p },
          { kind: "move", player: p, steps: g.dice[0] + g.dice[1] },
        );
        x.initialRoll = false;
      } else log(g, line("world.log.stay"));
    }
    pump(g, rng);
    return g;
  }
  if (a.type === "stay" || a.type === "bail" || a.type === "bail-cards") {
    must(!balanced(g), "world.err.newJailRules");
    const prison = x.prison[p];
    must(g.phase === "roll" && prison, "world.err.jailOnOwnTurn");
    if (a.type === "stay") {
      must(prison.stays < 2, "world.err.mustLeaveJail");
      prison.stays++;
      prison.collected.push(...drawCards(g, p, prison.kind, 1));
      x.resume = "manage";
      g.phase = "manage";
      g.extra = false;
      return g;
    }
    if (a.type === "bail-cards") {
      must(
        prison.kind === "super" &&
          !prison.broken &&
          prison.collected.length > 0 &&
          prison.collected.every((id) => me.cards.includes(id)),
        "world.err.jailCardsKept",
      );
      for (const id of prison.collected) {
        if (prison.sender === null) discard(g, p, id);
        else transferCard(g, p, prison.sender, id);
      }
    } else
      debt(
        g,
        p,
        prison.kind === "super" ? prison.sender : null,
        prison.kind === "super" ? 300 : 100,
        line("world.reason.jailFee"),
      );
    x.queue.push({ kind: "release", player: p }, { kind: "exit", player: p });
    pump(g, rng);
    return g;
  }
  if (a.type === "roll") {
    must(g.phase === "roll" && !x.prison[p], "world.err.landingOrJail");
    x.build = null;
    x.initialRoll = false;
    x.eventDie = null;
    g.dice = [dice(rng), dice(rng)];
    g.extra = g.dice[0] === g.dice[1];
    g.doubles = g.extra ? g.doubles + 1 : 0;
    event(
      g,
      { type: "roll", player: p, dice: g.dice },
      line("world.log.roll", { name: me.name, dice: g.dice.join(" + ") }),
    );
    x.resume = "manage";
    if (g.doubles === 3)
      x.queue.push({ kind: "jail", player: p, prison: "normal", sender: null, chain: [p] });
    else {
      move(g, p, g.dice[0] + g.dice[1]);
      x.queue.push({ kind: "land", player: p });
    }
    pump(g, rng);
    return g;
  }
  if (a.type === "event-roll") {
    must(!balanced(g), "world.err.drawEvent");
    must(g.phase === "card" && g.draw, "world.err.noEventDie");
    const escape = g.draw === "chance",
      face = dice(rng),
      label = line(dieFaces(escape)[face - 1]);
    x.eventDie = { kind: escape ? "escape" : "heist", face, label: label.text };
    event(
      g,
      { type: "card", player: p },
      line("world.log.eventDie", {
        die: { k: escape ? "world.jailSpace.escape" : "world.jailSpace.heist" },
        label: refOf(label),
      }),
    );
    g.draw = null;
    x.resume = "manage";
    if (escape ? face >= 4 : face >= 5)
      x.queue.push({ kind: "jail", player: p, prison: "normal", sender: null, chain: [p] });
    else if (escape) drawCards(g, p, "normal", face === 3 ? 2 : 1);
    else money(g, null, p, [100, 200, 50, 50][face - 1], line("world.reason.heistBonus"));
    pump(g, rng);
    return g;
  }
  if (a.type === "buy" || a.type === "auction") {
    must(g.phase === "buy" && g.deeds[me.position]?.owner === null, "world.err.nothingToBuy");
    x.build = null;
    g.offer = null;
    if (a.type === "auction") {
      g.auction = { tile: me.position, bid: 0, leader: null, passed: [] };
      g.phase = "auction";
      x.resume = "auction";
      return g;
    }
    money(
      g,
      p,
      null,
      SPACES[me.position].price!,
      line("world.log.boughtLanded", { name: me.name, space: spaceRef(me.position) }),
    );
    receive(g, p, [me.position], true);
    x.resume = "manage";
    pump(g, rng);
    return g;
  }
  if (a.type === "end") {
    must(
      g.phase === "manage" && !g.debts.length && !x.prompt && !x.stack.length,
      "world.err.completeEvent",
    );
    x.build = null;
    g.offer = null;
    if (g.extra && !x.prison[p]) {
      g.phase = "roll";
      x.resume = "roll";
    } else if (me.cards.length > 6) g.phase = "discard";
    else advance(g);
    return g;
  }
  throw worldError("world.err.unknownAction");
}

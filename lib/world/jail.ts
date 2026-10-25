import { jailSpaceName } from "./jail-spaces";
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
function must(v: unknown, message: string): asserts v {
  if (!v) throw Error(message);
}
const other = (g: Game, p: number, to: unknown): to is number =>
  Number.isInteger(to) &&
  typeof to === "number" &&
  !!g.players[to] &&
  to !== p &&
  !g.players[to].out;
const int = (n: unknown): n is number => Number.isSafeInteger(n) && Number(n) >= 0;
function log(g: Game, text: string) {
  g.log = [...g.log, text].slice(-90);
}
function event(g: Game, data: Omit<Event, "id">) {
  g.events = [...g.events, { ...data, id: ++g.eventSeq }].slice(-80);
  log(g, data.text);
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
  g.log = ["世界巡游 · 踩地建设与监狱道具牌。"];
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
  g.log = ["世界巡游 · 机会与命运。每人 1500，开局不发道具。"];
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
    "这张牌不属于当前普通道具牌池。",
  );
  must(mature(g, p, id), "这张牌须在手中，且已到下个正常回合。");
  if (top) {
    must(
      c.timing === "counter" && top.actor !== p && !x.passed.includes(p),
      "只能由尚未放弃响应的其他玩家举报栈顶道具。",
    );
    return;
  }
  must(c.timing !== "counter", "当前没有可反制的道具。");
  if (c.timing === "rent") {
    must(
      g.phase === "response" &&
        t?.kind === "rent" &&
        t.player === p &&
        !t.cancelled &&
        !t.relieved &&
        !x.passed.includes(p),
      "只能在自己尚未减免的租金结算前使用。",
    );
    return;
  }
  must(p === g.current && !t && !x.queue.length && !x.stack.length, "请等自己的行动阶段。");
  must(!x.activeUsed, "本正常回合已使用一张主动道具；双骰加掷不重置。");
  must(["roll", "manage", "buy", "debt"].includes(g.phase), "先处理当前事件。");
  if (g.phase === "debt")
    must(
      g.debts[0]?.from === p && ["b-pocket", "b-bribe"].includes(c.id),
      "筹款时只能使用自己的收款道具。",
    );
  if (c.timing === "move")
    must(g.phase === "roll" && x.initialRoll && !x.prison[p], "移动牌只能替代出狱后的首次掷骰。");
  if (c.id === "b-lam") {
    const steps = ((a.tile ?? -100) - g.players[p].position + 40) % 40;
    must(int(a.tile) && a.tile < 40 && steps >= 1 && steps <= 6, "请选择前方 1–6 格。");
  }
  if (c.id === "b-pocket") must(other(g, p, a.to), "请选择另一位玩家。");
  if (c.id === "b-launder") {
    must(
      g.phase === "buy" && g.deeds[g.players[p].position]?.owner === null,
      "只能优惠购买本次踩中的无主地产。",
    );
    must(
      g.players[p].cash >= SPACES[g.players[p].position].price! - 50,
      "现金不足以支付优惠后的地价。",
    );
  }
  if (c.id === "b-zoning") {
    const d = g.deeds[a.tile!],
      s = SPACES[a.tile!];
    must(
      d?.owner === p && s.kind === "street" && !d.mortgaged && d.level < 4,
      "请选择自己的未抵押街道，最多建到四房。",
    );
    must(!x.prison[p] && g.phase !== "buy", "先处理买地或出狱。");
    must(classic.stock(g).houses > 0, "银行房屋不足。");
    must(g.players[p].cash >= GROUPS[s.group!].cost - 50, "现金不足以支付建造费减 50。");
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
  if (c.id === "b-bribe") money(g, null, p, 50, c.title);
  if (c.id === "b-pocket") money(g, a.to!, p, Math.min(50, g.players[a.to!].cash), c.title);
  if (c.id === "b-stick" && t?.kind === "rent" && !t.relieved) {
    t.amount = Math.max(0, t.amount - 100);
    t.relieved = true;
  }
  if (c.id === "b-zoning") {
    money(g, p, null, GROUPS[SPACES[a.tile!].group!].cost - 50, c.title);
    g.deeds[a.tile!].level++;
    event(g, {
      type: "build",
      player: p,
      to: a.tile,
      text: `${g.players[p].name} 在${SPACES[a.tile!].name} 建造一栋房屋（减免 50）。`,
    });
  }
  if (c.id === "b-launder") {
    const tile = g.players[p].position;
    money(g, p, null, SPACES[tile].price! - 50, c.title);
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
  must(c, "事件牌堆无效。");
  g.draw = null;
  g.lastCard = id;
  x.resume = "manage";
  event(g, {
    type: "card",
    player: p,
    card: id,
    text: `${g.players[p].name} 抽到${deck === "chance" ? "机会" : "命运"} · ${c.title}：${c.body}`,
  });
  if (c.effect === "free") {
    acquire(g, p, id, true);
    pump(g, rng);
    return;
  }
  g.decks[deck].push(id);
  if (c.effect === "item") drawCards(g, p, "normal", 1);
  if (c.effect === "money") {
    if (c.value > 0) money(g, null, p, c.value, c.title);
    else debt(g, p, null, -c.value, c.title);
  }
  if (c.effect === "each")
    g.players.forEach((_, i) => {
      if (i !== p) debt(g, c.value > 0 ? i : p, c.value > 0 ? p : i, Math.abs(c.value), c.title);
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
      c.title,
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
function money(g: Game, from: number | null, to: number | null, amount: number, reason: string) {
  must(int(amount), "金额无效。");
  if (from !== null) {
    must(g.players[from].cash >= amount, "现金不足。");
    j(g).notes[from] = tender(j(g).notes[from], amount);
    g.players[from].cash -= amount;
  }
  if (to !== null) {
    g.players[to].cash += amount;
    j(g).notes[to].push(...change(amount));
  }
  if (amount)
    event(g, {
      type: "money",
      player: from ?? to!,
      from: from ?? undefined,
      to: to ?? undefined,
      amount,
      text: reason,
    });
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
    event(g, {
      type: "card",
      player: p,
      text: `${g.players[p].name} 获得 ${gained.length} 张${deck === "normal" ? "普通" : "超级"}道具牌${initial ? "" : "（下一正常回合可用）"}。`,
    });
  else log(g, "该牌堆暂时抽空，本次没有获得新牌。");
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
function finish(g: Game, reason: string) {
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
  x.finishReason = reason;
  x.prompt = null;
  x.stack = [];
  x.queue = [];
  x.deadline = 0;
  g.offer = null;
  log(g, `${reason}。${x.winners.map((p) => g.players[p].name).join("、")} 获胜。`);
}
function ownedCheck(g: Game) {
  if (j(g).finalRound === null && Object.values(g.deeds).every((d) => d.owner !== null)) {
    j(g).finalRound = j(g).round + 10;
    log(
      g,
      `所有地产首次有主：本轮结束后再进行 10 个完整轮次，于第 ${j(g).finalRound} 轮结束时结算。`,
    );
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
      finish(g, "十个完整轮次已完成");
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
function debt(g: Game, from: number, to: number | null, amount: number, reason: string) {
  if (amount) j(g).queue.push({ kind: "debt", player: from, to, amount, reason });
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
  event(g, {
    type: "move",
    player: p,
    from,
    to: person.position,
    path,
    text: `${person.name} 前往${jailSpaceName(person.position, j(g).version)}。`,
  });
  if (steps > 0 && path.includes(0))
    money(g, null, p, 200, `${person.name} 经过启程广场，领取 200。`);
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
        event(g, {
          type: "buy",
          player: p,
          to: s.id,
          text: `${g.players[p].name} 免费取得${s.name}。`,
        });
      } else x.resume = "buy";
    } else if (d.owner === p) {
      if (s.kind === "street" && !d.mortgaged && d.level < 5) x.build = { player: p, tile: s.id };
    } else if (!d.mortgaged) {
      let total = g.dice.reduce((a, b) => a + b, 0);
      if (s.kind === "utility" && (!total || special === "utility")) {
        const values = [dice(rng), dice(rng)];
        total = values[0] + values[1];
        event(g, {
          type: "roll",
          player: p,
          dice: values,
          text: `公共事业租金骰：${values.join(" + ")}。`,
        });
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
  } else if (balanced(g) && s.kind === "tax") debt(g, p, null, s.amount!, s.name);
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
  event(g, {
    type: "jail",
    player: t.player,
    to: person.position,
    text: `${person.name} 进入${t.prison === "normal" ? "普通" : "超级"}监狱。`,
  });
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
    money(g, d.from, d.to, d.amount, `${g.players[d.from].name} 支付 ${d.amount} · ${d.reason}`);
    g.debts.shift();
  }
  while (x.queue.length) {
    const t = x.queue.shift()!;
    if (t.kind === "debt") {
      g.debts.push({ from: t.player, to: t.to, amount: t.amount, reason: t.reason });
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
        reason: SPACES[t.tile].name + "租金",
      });
      pump(g, rng);
      return;
    }
    if (t.kind === "exit") {
      delete x.prison[t.player];
      g.players[t.player].jail = 0;
      if (t.player === g.current) x.resume = "roll";
      log(g, `${g.players[t.player].name} 已出狱，可以正常掷骰。`);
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
      `${SPACES[t.tile].name}租金${t.reversed ? "（反向）" : ""}`,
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
    "请选择正确数量且不重复的地产。",
  );
  for (const t of tiles) must(int(t) && g.deeds[t]?.owner === p, "地产所有权已变化。");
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
  must(typeof id === "string" && mature(g, p, id), "这张牌须在手中，且已到可使用回合。");
  const c = jailCard(id),
    t = x.prompt,
    top = x.stack.at(-1);
  if (top) {
    must(c.timing === "counter", "当前先回应栈顶的出牌。");
    must(c.id === "obstruct" || jailCard(top.card).deck === "normal", "当场举报只能反制普通牌。");
    must(top.actor !== p, "不能反制自己刚出的牌。");
    must(!x.passed.includes(p), "已经放弃本次响应。");
    return;
  }
  if (c.timing === "counter") throw Error("当前没有可反制的牌。");
  if (c.timing === "active" || c.timing === "move") {
    must(
      p === g.current && !t && !x.queue.length && ["roll", "manage", "debt"].includes(g.phase),
      "请等自己的行动阶段。",
    );
    if (g.phase === "debt")
      must(
        g.debts[0]?.from === p &&
          ["bribe", "pocket", "blackmail", "cook", "identity", "auction"].includes(c.id),
        "筹款时只能使用合法的收款牌。",
      );
    if (c.timing === "move")
      must(
        g.phase === "roll" && x.initialRoll && !x.prison[p],
        "移动牌只能替代本回合首次掷骰，须先出狱。",
      );
  } else {
    must(t && g.phase === "response" && !x.passed.includes(p), "当前没有这张牌的响应窗口。");
    if (c.timing === "rent") {
      must(t.kind === "rent" && !t.cancelled, "当前没有租金可响应。");
      if (c.id === "hike") must(t.owner === p && !t.boosted, "只有收租者能涨租，且倍率不能叠加。");
      else must(t.player === p && !t.reversed, "只有原租客能免租或反向，已反向的租金不能再改变。");
    }
    if (c.timing === "jail")
      must(t.kind === "jail" && t.player === p, "只有即将入狱的玩家可以转移嫌疑。");
    if (c.timing === "purchase")
      must(
        t.kind === "purchase" && t.player !== p && !t.stolen && g.deeds[t.tile].owner === t.player,
        "没有别人刚买下的地产。",
      );
    if (c.timing === "release")
      must(
        t.kind === "release" && t.player !== p && !t.loaned?.includes(p),
        "没有其他玩家正在出狱。",
      );
  }
  const tile = a.tile,
    ds = tile === undefined ? undefined : g.deeds[tile];
  if (c.target === "player" && !(c.id === "blackmail" && a.choice === "all"))
    must(other(g, p, a.to), "请选择另一位玩家。");
  if (c.id === "framed") {
    must(t?.kind === "jail" && !t.chain.includes(a.to!), "不能在同一转移链中重复选择。");
  }
  if (c.target === "space") must(int(tile) && tile < 40, "请选择棋盘上的落点。");
  if (c.target === "own") {
    must(
      ds?.owner === p && SPACES[tile!].kind === "street" && !ds.mortgaged,
      "请选择自己的未抵押彩色地产。",
    );
    if (c.id === "zoning") {
      must(
        int(a.count) && a.count >= 1 && a.count <= 2 && ds.level + a.count <= 4,
        "本牌免费建一或两栋房，最多四房。",
      );
      must(classic.stock(g).houses >= a.count, "银行房屋不足。");
    } else must(ds.level < 5 && classic.stock(g).hotels > 0, "目标已有酒店或银行没有酒店。");
  }
  if (c.target === "unowned") must(ds?.owner === null, "请选择一块无主地产。");
  if (c.target === "other" && c.id !== "robbery") {
    must(ds && ds.owner !== null && ds.owner !== p, "请选择另一位玩家的地产。");
    if (["fraud", "scam"].includes(c.id))
      must(!classic.complete(g, ds.owner, tile!), "这张牌不能拆完整同色组。");
  }
  if (c.target === "swap" || c.target === "swap2") {
    const n = c.target === "swap" ? 1 : 2;
    must(other(g, p, a.to), "请选择交易对手。");
    ownTiles(g, p, a.give ?? [], n);
    ownTiles(g, a.to!, a.want ?? [], n);
    for (const v of [...a.give!, ...a.want!])
      must(!classic.complete(g, g.deeds[v].owner!, v), "不能交换完整同色组中的地产。");
  }
  if (c.target === "bank-swap") {
    ownTiles(g, p, a.give ?? [], 1);
    const d = g.deeds[a.give![0]];
    must(d.level === 0 && !d.mortgaged && ds?.owner === null, "只能用未抵押空地交换无主地产。");
  }
  if (c.target === "group")
    must(
      ds && ds.owner !== null && ds.owner !== p && classic.complete(g, ds.owner, tile!),
      "请选择对手完整同色组中的一块地产。",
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
      "请从每位有地产的在押对手各选择一块。",
    );
  }
  if (c.id === "trespass")
    must(
      Object.values(g.deeds).some((d) => d.owner === null),
      "没有无主地产可前往。",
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
  must(g.players[p].cash >= price + fees, "现金不足以支付收购价与抵押接收利息。");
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
    money(g, p, owner, id === "fraud" ? SPACES[tile].price! / 2 : id === "scam" ? 1 : 500, c.title);
    receive(g, p, tiles, true);
  }
  if (id === "bribe")
    for (let i = 0; i < g.players.length; i++)
      if (i !== p)
        debt(g, i, p, Object.values(g.deeds).filter((d) => d.owner === p).length * 10, c.title);
  if (id === "zoning" || id === "long") {
    g.deeds[tile].level = id === "long" ? 5 : g.deeds[tile].level + a.count!;
    if (g.deeds[tile].level === 5 && x.build?.tile === tile) x.build = null;
    event(g, {
      type: "build",
      player: p,
      to: tile,
      text: `${g.players[p].name} 在${SPACES[tile].name}${id === "long" ? "免费建成酒店" : `免费建造 ${a.count} 栋房屋`}。`,
    });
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
    x.queue.unshift({ kind: "debt", player: t.player, to: p, amount: 150, reason: c.title });
  }
  if (id === "launder" || id === "auction") {
    if (id === "launder") money(g, p, null, 50, c.title);
    else money(g, null, p, SPACES[tile].price!, c.title);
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
      event(g, {
        type: "money",
        player: from,
        from,
        to: p,
        amount: n,
        text: `${g.players[p].name} 从${g.players[from].name} 抽到一张 ${n} 纸钞。`,
      });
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
        debt(g, i, p, a.choice === "all" ? 50 : 150, c.title);
  if (id === "caper")
    for (let i = 0; i < g.players.length; i++)
      if (i !== p) x.queue.push({ kind: "caper", player: i, sender: p });
  if (id === "cook") {
    money(g, p, null, 1, c.title);
    money(g, null, p, 500, c.title);
  }
  if (id === "forgery") receive(g, p, [tile]);
  if (id === "identity") {
    const cash = g.players[p].cash;
    g.players[p].cash = g.players[to].cash;
    g.players[to].cash = cash;
    [x.notes[p], x.notes[to]] = [x.notes[to], x.notes[p]];
    event(g, {
      type: "trade",
      player: p,
      to,
      text: `${g.players[p].name} 与${g.players[to].name} 交换全部现金。`,
    });
  }
  if (id === "robbery") receive(g, p, a.want!);
  if (id === "shoplift")
    for (let from = 0; from < g.players.length; from++) {
      if (from === p) continue;
      const cards = g.players[from].cards.filter((id) => jailCard(id).deck === "normal");
      if (cards.length) {
        transferCard(g, from, p, cards[randomIndex(cards.length, rng)]);
        log(g, `${g.players[p].name} 从${g.players[from].name} 取得一张普通牌。`);
      }
    }
}
function resolveStack(g: Game, rng: () => number) {
  const x = j(g),
    pending = x.queue;
  x.queue = [];
  while (x.stack.length) {
    const f = x.stack.pop()!;
    if (f.cancelled) log(g, `${jailCard(f.card).title} 被取消。`);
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
  must(g.phase === "response", "当前没有响应窗口。");
  must(!x.passed.includes(p), "已经确认等待。");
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
  must(other(g, o.from, o.to), "请选择另一位玩家。");
  ownTiles(g, o.from, o.give);
  ownTiles(g, o.to, o.want);
  for (const amount of [o.cashGive, o.cashWant])
    must(int(amount) && amount <= 10000000, "金额无效。");
  for (const [p, cards] of [
    [o.from, o.cardGive],
    [o.to, o.cardWant],
  ] as [number, string[]][]) {
    must(
      Array.isArray(cards) &&
        cards.length <= 44 &&
        new Set(cards).size === cards.length &&
        cards.every((id) => mature(g, p, id)),
      "请重新选择交易卡牌；只能交易已可用且属于对应玩家的牌。",
    );
  }
  must(
    g.players[o.from].cash >= o.cashGive && g.players[o.to].cash >= o.cashWant,
    "报价方现金不足。",
  );
  must(
    g.players[o.from].cash - o.cashGive + o.cashWant >= costForTransfer(g, o.want) &&
      g.players[o.to].cash - o.cashWant + o.cashGive >= costForTransfer(g, o.give),
    "交易后无法支付抵押接收利息。",
  );
  must(
    o.give.length +
      o.want.length +
      o.cashGive +
      o.cashWant +
      o.cardGive.length +
      o.cardWant.length >
      0,
    "请填写交易内容。",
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
      `${g.players[a.leader].name} 以 ${a.bid} 拍下${SPACES[a.tile].name}。`,
    );
    receive(g, a.leader, [a.tile], true);
  } else log(g, `${SPACES[a.tile].name} 无人竞价。`);
  g.auction = null;
  j(g).resume = "manage";
}

export function applyJail(source: Game, actor: string, a: Action, rng = secureRandom): Game {
  must(a && typeof a.type === "string", "操作无效。");
  const g = structuredClone(source),
    p = g.players.findIndex((v) => v.id === actor);
  must(p >= 0, "没有这个座位。");
  const x = j(g),
    me = g.players[p];
  if (a.type === "chat") {
    const text = typeof a.text === "string" ? a.text.trim() : "";
    must(text.length > 0 && text.length <= 180, "消息请输入 1–180 字。");
    g.chat = [...g.chat, { name: me.name, text, time: Date.now() }].slice(-60);
    return g;
  }
  if (g.phase === "lobby") {
    if (a.type !== "start") return classic.apply(g, actor, a, rng);
    must(
      g.host === actor && g.players.length >= 2 && g.players.every((p) => p.ready),
      "请等所有玩家准备，由房主开始。",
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
      log(g, `争先骰：${rolls.map((r) => `${g.players[r.player].name} ${r.n}`).join(" · ")}`);
      candidates = rolls.filter((r) => r.n === high).map((r) => r.player);
    }
    g.current = candidates[randomIndex(candidates.length, rng)];
    x.starter = g.current;
    g.phase = "roll";
    x.resume = "roll";
    log(g, `座位顺序已随机，${g.players[g.current].name} 先行。`);
    return g;
  }
  if (a.type === "rematch") {
    must(g.phase === "finished" && g.host === actor, "对局结束后由房主再开一局。");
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
  must(g.phase !== "finished" && !me.out, "对局已结束。");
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
    event(g, {
      type: "card",
      player: p,
      card: id,
      text: `${me.name} 打出「${jailCard(id).title}」，等待回应。`,
    });
    return g;
  }
  if (a.type === "respond-pass") {
    passResponse(g, p, rng);
    return g;
  }
  if (a.type === "choose") {
    const t = x.prompt;
    must(g.phase === "choice" && t?.player === p, "请等待需要选择的玩家。");
    const pending = x.queue;
    x.queue = [];
    x.prompt = null;
    x.deadline = 0;
    if (t.kind === "itinerary") {
      must(
        a.choice === "cash" || ["1", "2", "3"].includes(a.choice ?? ""),
        "请选择领取 25 或前进 1–3 格。",
      );
      if (a.choice === "cash") money(g, null, p, 25, "临时行程补贴");
      else {
        move(g, p, Number(a.choice));
        x.queue.push({ kind: "land", player: p });
      }
    } else if (t.kind === "caper") {
      must(a.choice === "pay" || a.choice === "jail", "请选择支付或入狱。");
      if (a.choice === "pay") {
        must(me.cash >= 100, "现金不足，可选择入狱。");
        money(g, p, t.sender, 100, "全桌通牒");
      } else
        x.queue.push({ kind: "jail", player: p, prison: "super", sender: t.sender, chain: [p] });
    } else if (t.kind === "mortgage") {
      must(g.deeds[t.tile].owner === p, "产权已变化。");
      must(a.choice === "keep" || a.choice === "redeem", "请选择保留抵押或赎回。");
      const amount = classic.mortgageCost(t.tile, a.choice === "redeem");
      if (a.choice === "redeem") must(me.cash >= amount, "赎回需足够现金；也可先保留抵押。");
      debt(g, p, null, amount, "接收抵押地产");
      if (a.choice === "redeem") g.deeds[t.tile].mortgaged = false;
    } else throw Error("无效的选择。");
    x.queue.push(...pending);
    pump(g, rng);
    return g;
  }
  if (a.type === "discard") {
    must(p === g.current && g.phase === "discard", "现在不需要弃牌。");
    const cards = a.cards ?? [];
    must(
      Array.isArray(cards) &&
        cards.length === me.cards.length - 6 &&
        new Set(cards).size === cards.length &&
        cards.every((c) => me.cards.includes(c)),
      "请选择超出的手牌，保留六张。",
    );
    cards.forEach((id) => discard(g, p, id));
    advance(g);
    return g;
  }
  if (a.type === "bid" || a.type === "pass") {
    const au = g.auction;
    must(g.phase === "auction" && au && !au.passed.includes(p), "你已退出，或拍卖已结束。");
    if (a.type === "bid") {
      must(int(a.bid) && a.bid > au.bid && a.bid <= me.cash, "出价须高于当前价，且不超过现金。");
      au.bid = a.bid;
      au.leader = p;
      log(g, `${me.name} 出价 ${a.bid}。`);
    } else {
      must(au.leader !== p, "最高出价者不能退出。");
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
      "请先完成响应或事件。",
    );
    if (g.phase === "debt" && !["offer", "accept", "reject"].includes(a.type))
      must(g.debts[0].from === p, "请等欠款玩家处理。");
    if (a.type === "offer") {
      must(!g.offer, "先处理现有报价。");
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
      log(g, `${me.name} 向${g.players[o.to].name} 提出交易。`);
      return g;
    }
    if (a.type === "accept" || a.type === "reject") {
      const o = g.offer;
      must(o && o.id === a.id, "这份报价已失效。");
      if (a.type === "reject") {
        must(p === o.from || p === o.to, "你不是交易方。");
        g.offer = null;
        return g;
      }
      must(o.to === p, "只有报价接收者可以接受。");
      validateOffer(g, o);
      money(g, o.from, o.to, o.cashGive, "交易现金");
      money(g, o.to, o.from, o.cashWant, "交易现金");
      receive(g, o.from, o.want);
      receive(g, o.to, o.give);
      o.cardGive.forEach((id) => transferCard(g, o.from, o.to, id));
      o.cardWant.forEach((id) => transferCard(g, o.to, o.from, id));
      g.offer = null;
      event(g, {
        type: "trade",
        player: o.from,
        to: o.to,
        text: `${g.players[o.from].name} 与${me.name} 完成交易。`,
      });
      pump(g, rng);
      return g;
    }
    if (a.type === "pay") {
      must(g.phase === "debt" && g.debts[0]?.from === p, "没有待支付的欠款。");
      must(me.cash >= g.debts[0].amount, "现金不足，请先筹款。");
      pump(g, rng);
      return g;
    }
    if (a.type === "bankrupt") {
      const d = g.debts[0];
      must(
        g.phase === "debt" && d?.from === p && classic.liquidValue(g, p) < d.amount,
        "仍有足够资产可变现，请先卖房或抵押。",
      );
      money(g, p, d.to, Math.min(me.cash, d.amount), "破产前结清剩余现金");
      me.out = true;
      g.debts = [];
      finish(g, `${me.name} 无力偿付，首位破产触发结算`);
      return g;
    }
    const tile = a.tile!,
      s = SPACES[tile],
      d = g.deeds[tile];
    must(d && d.owner === p, "只能管理自己的地产。");
    if (a.type === "build") {
      must(
        p === g.current &&
          g.phase === "manage" &&
          x.build?.player === p &&
          x.build.tile === tile &&
          !x.prison[p],
        "本次须踩中自己的地产，才能付费升级一次。",
      );
      must(s.kind === "street" && !d.mortgaged && d.level < 5, "该地产不能建设。");
      must(
        d.level === 4 ? classic.stock(g).hotels > 0 : classic.stock(g).houses > 0,
        "银行建筑库存不足。",
      );
      money(g, p, null, GROUPS[s.group!].cost, `${me.name} 付费升级${s.name}。`);
      d.level++;
      x.build = null;
      event(g, {
        type: "build",
        player: p,
        to: tile,
        text: `${s.name} 升至${d.level === 5 ? "酒店" : `${d.level} 栋房屋`}。`,
      });
    }
    if (a.type === "sell" || a.type === "sell-all") {
      must(s.kind === "street" && d.level > 0, "这里没有可售回的建筑。");
      const n = a.type === "sell-all" ? d.level : 1;
      if (d.level === 5 && n === 1)
        must(classic.stock(g).houses >= 4, "银行不足四栋房屋，请选择售回本地全部建筑。");
      d.level -= n;
      money(g, null, p, (n * GROUPS[s.group!].cost) / 2, `${me.name} 售回${s.name}的建筑。`);
    }
    if (a.type === "mortgage") {
      must(!d.mortgaged && d.level === 0, "先售回这块地的全部建筑，且不可重复抵押。");
      d.mortgaged = true;
      money(g, null, p, s.price! / 2, `${me.name} 抵押${s.name}。`);
      if (x.build?.tile === tile) x.build = null;
    }
    if (a.type === "redeem") {
      must(d.mortgaged, "地产没有抵押。");
      money(g, p, null, classic.mortgageCost(tile), `${me.name} 赎回${s.name}。`);
      d.mortgaged = false;
    }
    return g;
  }
  must(p === g.current, "还未轮到你。");
  if (balanced(g) && a.type === "draw") {
    must(g.phase === "card" && g.draw, "当前没有事件牌需要翻开。");
    drawBalancedEvent(g, rng);
    return g;
  }
  if (balanced(g) && ["bail", "jail-card", "roll"].includes(a.type) && x.prison[p]) {
    must(g.phase === "roll", "请在自己回合开始时处理出狱。");
    const prison = x.prison[p];
    x.resume = "manage";
    g.extra = false;
    g.doubles = 0;
    if (a.type === "bail") {
      debt(g, p, null, 50, "出狱费");
      x.queue.push({ kind: "exit", player: p });
    } else if (a.type === "jail-card") {
      must(
        typeof a.card === "string" &&
          me.cards.includes(a.card) &&
          balancedEvent(a.card)?.effect === "free",
        "请选择持有的免费出狱卡。",
      );
      discard(g, p, a.card);
      x.queue.push({ kind: "exit", player: p });
    } else {
      g.dice = [dice(rng), dice(rng)];
      event(g, {
        type: "roll",
        player: p,
        dice: g.dice,
        text: `${me.name} 尝试掷对子出狱：${g.dice.join(" + ")}。`,
      });
      prison.stays++;
      if (g.dice[0] === g.dice[1] || prison.stays === 3) {
        if (g.dice[0] !== g.dice[1]) debt(g, p, null, 50, "第三次未掷出对子，支付出狱费");
        x.queue.push(
          { kind: "exit", player: p },
          { kind: "move", player: p, steps: g.dice[0] + g.dice[1] },
        );
        x.initialRoll = false;
      } else log(g, "未掷出对子，本回合留在监狱；不领取道具。");
    }
    pump(g, rng);
    return g;
  }
  if (a.type === "stay" || a.type === "bail" || a.type === "bail-cards") {
    must(!balanced(g), "新版使用支付 50、免费出狱卡或掷对子出狱。");
    const prison = x.prison[p];
    must(g.phase === "roll" && prison, "先在自己回合处理出狱。");
    if (a.type === "stay") {
      must(prison.stays < 2, "已留狱两次，本回合必须出狱。");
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
        "本次关押所得牌必须全部仍在手中。",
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
        "出狱费",
      );
    x.queue.push({ kind: "release", player: p }, { kind: "exit", player: p });
    pump(g, rng);
    return g;
  }
  if (a.type === "roll") {
    must(g.phase === "roll" && !x.prison[p], "请先处理落点或出狱。");
    x.build = null;
    x.initialRoll = false;
    x.eventDie = null;
    g.dice = [dice(rng), dice(rng)];
    g.extra = g.dice[0] === g.dice[1];
    g.doubles = g.extra ? g.doubles + 1 : 0;
    event(g, {
      type: "roll",
      player: p,
      dice: g.dice,
      text: `${me.name} 掷出 ${g.dice.join(" + ")}。`,
    });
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
    must(!balanced(g), "请翻开机会或命运牌。");
    must(g.phase === "card" && g.draw, "没有事件骰需要投掷。");
    const escape = g.draw === "chance",
      face = dice(rng),
      labels = escape
        ? ["普通牌 ×1", "普通牌 ×1", "普通牌 ×2", "进入普通监狱", "进入普通监狱", "进入普通监狱"]
        : ["领取 100", "领取 200", "领取 50", "领取 50", "进入普通监狱", "进入普通监狱"];
    x.eventDie = { kind: escape ? "escape" : "heist", face, label: labels[face - 1] };
    event(g, {
      type: "card",
      player: p,
      text: `${escape ? "逃脱骰" : "抢劫骰"}：${labels[face - 1]}。`,
    });
    g.draw = null;
    x.resume = "manage";
    if (escape ? face >= 4 : face >= 5)
      x.queue.push({ kind: "jail", player: p, prison: "normal", sender: null, chain: [p] });
    else if (escape) drawCards(g, p, "normal", face === 3 ? 2 : 1);
    else money(g, null, p, [100, 200, 50, 50][face - 1], "抢劫骰银行奖励");
    pump(g, rng);
    return g;
  }
  if (a.type === "buy" || a.type === "auction") {
    must(g.phase === "buy" && g.deeds[me.position]?.owner === null, "当前没有可购买地产。");
    x.build = null;
    g.offer = null;
    if (a.type === "auction") {
      g.auction = { tile: me.position, bid: 0, leader: null, passed: [] };
      g.phase = "auction";
      x.resume = "auction";
      return g;
    }
    money(g, p, null, SPACES[me.position].price!, `${me.name} 买下${SPACES[me.position].name}。`);
    receive(g, p, [me.position], true);
    x.resume = "manage";
    pump(g, rng);
    return g;
  }
  if (a.type === "end") {
    must(
      g.phase === "manage" && !g.debts.length && !x.prompt && !x.stack.length,
      "请先完成当前事件。",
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
  throw Error("无法识别这个操作。");
}

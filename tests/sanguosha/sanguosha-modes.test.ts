import test from "node:test";
import assert from "node:assert/strict";
import {
  createGame,
  startPreparedGame,
  project,
  assertConservation,
  type Game,
  type EngineSetup,
  MODE_RULESET,
} from "../../src/lib/sanguosha/engine";
import { identityRoles } from "../../src/lib/sanguosha/modes";
import type { GeneralId } from "../../src/lib/sanguosha/skills";
import { act, equip, give, nullPass, putJudgment, rescuePass, top } from "./sanguosha-fixtures";

const generals: GeneralId[] = ["guanyu", "zhangfei", "zhaoyun", "lvbu", "sunquan", "ganning"];
const seats = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    id: `p${i}`,
    name: `模式${i}`,
    general: generals[i],
  }));
const fixed = () => 0;
function duel(first = "p0", current: GeneralId = "guanyu") {
  const players = seats(2);
  players[0].general = current;
  return createGame(players, true, fixed, {
    mode: "duel",
    roles: ["lord", "rebel"],
    first,
    reserves: { p0: ["zhaoyun", "lvbu"], p1: ["sunquan", "ganning"] },
    teams: { p0: "warm", p1: "cool" },
  });
}
function team(mode: "two-v-two" | "three-v-three") {
  const six = mode === "three-v-three";
  return createGame(
    seats(six ? 6 : 4),
    true,
    fixed,
    six
      ? {
          mode,
          roles: ["loyalist", "lord", "loyalist", "rebel", "renegade", "rebel"],
          teams: { p0: "warm", p1: "warm", p2: "warm", p3: "cool", p4: "cool", p5: "cool" },
          leaders: { warm: "p1", cool: "p4" },
          first: "p1",
        }
      : {
          mode,
          roles: ["lord", "rebel", "rebel", "loyalist"],
          teams: { p0: "warm", p1: "cool", p2: "cool", p3: "warm" },
          first: "p0",
        },
  );
}
function clear(g: Game) {
  g.players.forEach((p) => {
    p.hand = [];
    p.equipment = {};
    p.judging = [];
  });
  g.deck = Object.keys(g.cards);
  g.processing = [];
  g.discard = [];
  g.market = [];
  g.virtual = {};
  g.tasks = [];
  g.pending = null;
  g.phase = "play";
  g.slashUsed = 0;
  if (g.modeState) g.modeState.firstDrawPending = false;
  return g;
}
function kill(g: Game, source: string, target: string) {
  g.turn = source;
  g.phase = "play";
  g.slashUsed = 0;
  g.players.find((p) => p.id === target)!.hp = 1;
  equip(g, source, "kylin_bow", "weapon");
  const slash = give(g, source, "slash");
  g = act(g, source, { type: "play", card: slash, targets: [target] });
  assert.equal(g.pending?.kind, "respond");
  g = act(g, target, { type: "pass" });
  return rescuePass(g);
}

test("Identity four through ten seats retain their standard counts and alternate six/eight counts", () => {
  for (let count = 4; count <= 10; count++) {
    const players = Array.from({ length: count }, (_, i) => ({ id: `p${i}`, name: `身份${i}` }));
    for (const dual of [false, ...([6, 8].includes(count) ? [true] : [])]) {
      const roles = identityRoles(count, dual),
        g = createGame(players, true, fixed, { roles, mode: "identity", dualRenegade: dual });
      assert.deepEqual(
        g.players.map((p) => p.role),
        roles,
      );
      assert.equal(
        g.players.filter((p) => p.role === "renegade").length,
        dual || count === 10 ? 2 : 1,
      );
      assert.equal(project(g, "p1").players.find((p) => p.id === "p2")!.role, null);
      assertConservation(g);
    }
  }
});

test("Alternate identity roles are accepted from a trusted historical setup without changing the default", () => {
  const players = Array.from({ length: 6 }, (_, i) => ({ id: `p${i}`, name: `身份${i}` }));
  const g = createGame(players, true, fixed, { roles: identityRoles(6, true) });
  assert.equal(g.players.filter((p) => p.role === "renegade").length, 2);
  assert.equal(
    createGame(players, true, fixed).players.filter((p) => p.role === "renegade").length,
    1,
  );
  assert.throws(() => identityRoles(5, true));
});

test("Original duel has four starting cards, no lord HP bonus, and only the first player's first draw is reduced", () => {
  let g = duel("p1");
  assert.equal(g.turn, "p1");
  assert.equal(g.players[0].maxHp, 4);
  assert.equal(g.players[0].hand.length, 4);
  assert.equal(g.players[1].hand.length, 5);
  // Avoid an automatic discard while advancing to the other player's ordinary draw.
  for (const p of g.players) {
    g.deck.push(...p.hand);
    p.hand = [];
  }
  g = act(g, "p1", { type: "end" });
  assert.equal(g.turn, "p0");
  assert.equal(g.players[0].hand.length, 2);
  assertConservation(g);
});

test("Duel replacement is immediate, private, full HP with four cards, while the opponent keeps its turn", () => {
  let g = clear(duel());
  const opponentReserve = project(g, "p0").modeState!.reserves!;
  assert.deepEqual(Object.keys(opponentReserve), ["p0"]);
  assert.equal(project(g, "p0").modeState!.remaining!.p1, 2);
  g = kill(g, "p0", "p1");
  const replacement = g.players[1];
  assert.equal(replacement.general, "sunquan");
  assert.equal(replacement.alive, true);
  assert.equal(replacement.hp, replacement.maxHp);
  assert.equal(replacement.hand.length, 4);
  assert.equal(g.turn, "p0");
  assert.equal(g.phase, "play");
  assert.deepEqual(g.modeState!.reserves!.p1, ["ganning"]);
  assert.deepEqual(project(g, "p0").modeState!.defeated!.p1, ["zhangfei"]);
  assertConservation(g);
});

test("Duel loses after the third general and never uses identity lord-death victory", () => {
  let g = clear(duel());
  for (let i = 0; i < 3; i++) {
    // Reuse a real weapon only after returning the previous equipped instance to the supply.
    const weapon = g.players[0].equipment.weapon;
    if (weapon) {
      delete g.players[0].equipment.weapon;
      g.deck.push(weapon);
    }
    g = kill(g, "p0", "p1");
    assert.equal(g.status, i === 2 ? "finished" : "active");
  }
  assert.equal(g.winner, "warm");
  assertConservation(g);
});

test("Duel self-death terminates the old turn without drawing old Kurou cards for the successor", () => {
  let g = clear(duel("p0", "huanggai"));
  g.players[0].hp = 1;
  g = rescuePass(act(g, "p0", { type: "skill", skill: "kurou" }));
  assert.equal(g.players[0].general, "zhaoyun");
  assert.equal(g.players[0].hand.length, 4);
  assert.equal(g.turn, "p1");
  assert.equal(g.players[1].hand.length, 2);
  assertConservation(g);
});

test("Duel old general's damage triggers cannot be inherited by the replacement", () => {
  let g = clear(duel());
  g.players[1].general = "guojia";
  g = kill(g, "p0", "p1");
  assert.equal(g.players[1].general, "sunquan");
  assert.notEqual(g.pending?.kind, "yiji");
  assert.notEqual(g.pending?.kind, "fankui");
  assertConservation(g);
});

test("Duel reserve order survives JSON but only the owning player can see it", () => {
  const g = JSON.parse(JSON.stringify(duel())) as Game;
  assert.deepEqual(project(g, "p0").modeState!.reserves, { p0: ["zhaoyun", "lvbu"] });
  assert.deepEqual(project(g, "p1").modeState!.reserves, { p1: ["sunquan", "ganning"] });
  assert.equal("incarnations" in project(g, "p0").modeState!, false);
  assert.throws(() =>
    createGame(seats(2), true, fixed, {
      mode: "duel",
      roles: ["lord", "rebel"],
      reserves: { p0: ["zhaoyun", "lvbu"], p1: ["zhaoyun", "ganning"] },
    }),
  );
});

test("2v2 preserves teams 1+4 versus 2+3, first draw -1 and fourth initial hand +1", () => {
  const g = team("two-v-two");
  assert.deepEqual(
    g.players.map((p) => p.hand.length),
    [5, 4, 4, 5],
  );
  assert.deepEqual(
    g.players.map((p) => p.maxHp),
    [4, 4, 4, 4],
  );
  assert.deepEqual(project(g, "p0").modeState!.teams, {
    p0: "warm",
    p1: "cool",
    p2: "cool",
    p3: "warm",
  });
  assertConservation(g);
});

test("2v2 a single teammate's death is not defeat, and only elimination of both teammates ends the game", () => {
  let g = clear(team("two-v-two"));
  g = kill(g, "p1", "p0");
  assert.equal(g.status, "active");
  assert.equal(g.winner, null);
  const weapon = g.players[1].equipment.weapon!;
  delete g.players[1].equipment.weapon;
  g.deck.push(weapon);
  g = kill(g, "p1", "p3");
  assert.equal(g.status, "finished");
  assert.equal(g.winner, "cool");
  assertConservation(g);
});

test("3v3 has two stronger commanders, no Lightning, and the chosen commander starts", () => {
  const g = team("three-v-three");
  assert.equal(g.turn, "p1");
  assert.equal(g.players[1].maxHp, 5);
  assert.equal(g.players[4].maxHp, 5);
  assert.ok(Object.values(g.cards).every((c) => c.name !== "lightning"));
  assert.deepEqual(
    g.players.map((p) => p.hand.length),
    [4, 6, 4, 4, 4, 4],
  );
  assertConservation(g);
});

test("3v3 alternates commander units and ordered paired frontliners, then resets only after all living seats acted", () => {
  let g = clear(team("three-v-three"));
  g = act(g, "p1", { type: "end" });
  assert.equal(g.pending?.kind, "teamTurn");
  if (g.pending?.kind !== "teamTurn") throw Error("missing turn choice");
  assert.equal(g.pending.actor, "p4");
  assert.deepEqual(g.pending.choices, ["p3", "p4", "p5"]);
  assert.throws(() => act(g, "p4", { type: "team-turn", player: "p0" }));
  g = act(g, "p4", { type: "team-turn", player: "p5" });
  assert.equal(g.turn, "p5");
  g = act(g, "p5", { type: "end" });
  assert.equal(g.turn, "p3");
  assert.equal(g.pending, null);
  g = act(g, "p3", { type: "end" });
  assert.equal(g.pending?.actor, "p1");
  g = act(g, "p1", { type: "team-turn", player: "p2" });
  assert.equal(g.turn, "p2");
  g = act(g, "p2", { type: "end" });
  assert.equal(g.turn, "p0");
  g = act(g, "p0", { type: "end" });
  assert.equal(g.pending?.actor, "p4");
  if (g.pending?.kind !== "teamTurn") throw Error("missing commander choice");
  assert.deepEqual(g.pending.choices, ["p4"]);
  g = act(g, "p4", { type: "team-turn", player: "p4" });
  // Remove normal draws before ending this commander's turn.
  g.deck.push(...g.players[4].hand);
  g.players[4].hand = [];
  g = act(g, "p4", { type: "end" });
  assert.equal(g.pending?.actor, "p1");
  assert.deepEqual(g.modeState!.acted, []);
  if (g.pending?.kind !== "teamTurn") throw Error("missing new round");
  assert.deepEqual(g.pending.choices, ["p0", "p1", "p2"]);
  assert.equal("pair" in project(g, "p0").modeState!, false);
  assertConservation(g);
});

test("3v3 frontline kills reward three cards even for a teammate, and commander death ends immediately", () => {
  let g = clear(team("three-v-three"));
  g = kill(g, "p0", "p2");
  assert.equal(g.status, "active");
  assert.equal(g.players[0].hand.length, 3);
  const weapon = g.players[0].equipment.weapon!;
  delete g.players[0].equipment.weapon;
  g.deck.push(weapon);
  g = kill(g, "p0", "p4");
  assert.equal(g.status, "finished");
  assert.equal(g.winner, "warm");
  assertConservation(g);
});

test("3v3 group tricks keep the user's clockwise/counterclockwise effect order", () => {
  for (const direction of ["clockwise", "counterclockwise"] as const) {
    let g = clear(team("three-v-three"));
    g.turn = "p0";
    const aoe = give(g, "p0", "archery_attack");
    g = nullPass(act(g, "p0", { type: "play", card: aoe, direction }));
    assert.equal(g.pending?.kind, "respond");
    assert.equal(g.pending?.actor, direction === "clockwise" ? "p1" : "p5");
    const targets = project(g, "p0").presentation.events.at(-1)!.targets;
    assert.deepEqual(
      targets,
      direction === "clockwise" ? ["p1", "p2", "p3", "p4", "p5"] : ["p5", "p4", "p3", "p2", "p1"],
    );
    assertConservation(g);
  }
});

test("First-draw reduction composes with classic Yingzi and Luoyi rather than replacing their base with two", () => {
  for (const [general, skill, drawn] of [
    ["zhouyu", "yingzi", 2],
    ["xuchu", "luoyi", 0],
  ] as const) {
    const players = seats(4);
    players[0].general = general;
    let g = createGame(players, true, fixed, {
      mode: "two-v-two",
      roles: ["lord", "rebel", "rebel", "loyalist"],
      teams: { p0: "warm", p1: "cool", p2: "cool", p3: "warm" },
      first: "p0",
    });
    assert.equal(g.pending?.kind, "drawSkill");
    if (g.pending?.kind !== "drawSkill") throw Error("missing draw choice");
    assert.equal(g.pending.skill, skill);
    assert.equal(g.pending.drawCount, 1);
    g = act(g, "p0", { type: "invoke" });
    assert.equal(g.players[0].hand.length, 4 + drawn);
    assertConservation(g);
  }
});

test("A newly entered Duel Sun Shangxiang does not inherit equipment-loss triggers from the defeated general", () => {
  let g = clear(duel());
  g.modeState!.reserves!.p1 = ["sunshangxiang", "ganning"];
  equip(g, "p1", "crossbow", "weapon");
  g = kill(g, "p0", "p1");
  assert.equal(g.players[1].general, "sunshangxiang");
  assert.notEqual(g.pending?.kind, "lossSkill");
  assert.equal(g.players[1].hand.length, 4);
  assertConservation(g);
});

test("A 3v3 frontliner dying during its own turn still passes to the surviving paired frontliner", () => {
  let g = clear(team("three-v-three"));
  g.players[5].general = "huanggai";
  g = act(g, "p1", { type: "end" });
  g = act(g, "p4", { type: "team-turn", player: "p5" });
  g.players[5].hp = 1;
  g = rescuePass(act(g, "p5", { type: "skill", skill: "kurou" }));
  assert.equal(g.players[5].alive, false);
  assert.equal(g.turn, "p3");
  assert.equal(g.phase, "play");
  assert.equal(g.pending, null);
  assertConservation(g);
});

test("3v3 deals four private cards before first-team choice and starts from that same prepared deck", () => {
  const setup: EngineSetup = {
    mode: "three-v-three",
    roles: ["loyalist", "lord", "loyalist", "rebel", "renegade", "rebel"],
    teams: { p0: "warm", p1: "warm", p2: "warm", p3: "cool", p4: "cool", p5: "cool" },
    leaders: { warm: "p1", cool: "p4" },
    deferStart: true,
  };
  const prepared = createGame(seats(6), true, fixed, setup);
  assert.deepEqual(
    prepared.players.map((p) => p.hand.length),
    [4, 4, 4, 4, 4, 4],
  );
  assert.equal(prepared.phase, "resolving");
  assert.equal(prepared.pending, null);
  assert.equal(prepared.tasks.length, 0);
  const before = JSON.stringify(prepared),
    hands = prepared.players.map((p) => [...p.hand]);
  assert.throws(() => startPreparedGame(prepared, "p0", fixed));
  assert.equal(JSON.stringify(prepared), before);
  const begun = startPreparedGame(JSON.parse(JSON.stringify(prepared)), "p4", fixed);
  assert.equal(begun.turn, "p4");
  assert.equal(begun.players[4].hand.length, 6);
  begun.players.forEach((p, i) => assert.deepEqual(p.hand.slice(0, 4), hands[i]));
  assert.deepEqual(begun.deck, prepared.deck.slice(2));
  assert.throws(() => startPreparedGame(begun, "p1", fixed));
  assert.equal(begun.revision, 0);
  assert.equal("prepared" in project(begun, "p0").modeState!, false);
  assertConservation(prepared);
  assertConservation(begun);
});

test("New standalone modes use v6 and reject identity-v5 saves rather than silently changing rules", () => {
  for (const g of [duel(), team("two-v-two"), team("three-v-three")]) {
    assert.equal(g.ruleset, MODE_RULESET);
    const bad = { ...g, ruleset: "classic-standard-turn-skills-v5" as const };
    const before = JSON.stringify(bad);
    assert.throws(() => act(bad, bad.pending?.actor ?? bad.turn, { type: "end" }), /规则版本/);
    assert.equal(JSON.stringify(bad), before);
  }
});

test("2v2 teammate death grants exactly one optional-free compensation draw, without a kill reward", () => {
  let g = clear(team("two-v-two"));
  g = kill(g, "p1", "p0");
  assert.equal(g.players[3].hand.length, 1);
  assert.equal(g.players[1].hand.length, 0);
  assert.equal(g.pending, null);
  assertConservation(g);
});

test("2v2 teammates can inspect only their teammate's cards through a separate projection field", () => {
  const g = clear(team("two-v-two"));
  const own = give(g, "p0", "slash"),
    ally = give(g, "p3", "peach"),
    enemy = give(g, "p1", "duel");
  const view = project(g, "p0");
  assert.deepEqual(Object.keys(view.teamHand!), ["p3"]);
  assert.deepEqual(
    view.teamHand!.p3.map((c) => c.id),
    [ally],
  );
  assert.deepEqual(
    view.players[0].hand!.map((c) => c.id),
    [own],
  );
  assert.equal(view.players[3].hand, null);
  assert.ok(!JSON.stringify(view).includes(enemy));
  view.teamHand!.p3[0].name = "changed";
  assert.equal(g.cards[ally].name, "peach");
  assert.deepEqual(Object.keys(project(g, "p1").teamHand!), ["p2"]);
  assert.equal(project(duel(), "p0").teamHand, undefined);
});

function savedIdentity(general: GeneralId = "sunquan") {
  return createGame(
    [general, "ganning", "guanyu", "zhaoyun", "lvbu"].map((general, i) => ({
      id: `p${i}`,
      name: `身份${i}`,
      general: general as GeneralId,
    })),
    true,
    fixed,
    { roles: ["lord", "rebel", "loyalist", "rebel", "renegade"] },
  );
}
function saveV5(g: Game): Game {
  const saved: Game = JSON.parse(JSON.stringify(g));
  assert.equal(saved.ruleset, "classic-standard-turn-skills-v5");
  const legacyKinds = new Set([
    "endTurn",
    "equip",
    "damage",
    "jianxiong",
    "fankui",
    "yiji",
    "turnPhases",
    "ganglie",
    "effect",
    "finish",
    "begin",
    "draw",
    "play",
    "kurouDraw",
    "fanjianGive",
    "graceStart",
    "graceEnd",
  ]);
  for (const task of saved.tasks)
    assert.ok(legacyKinds.has(task.kind), `v5 save cannot require the new ${task.kind} task`);
  return saved;
}

test("identity Biyue saves queue the legacy next-player begin task before either continuation", () => {
  let g = savedIdentity("diaochan");
  g.discard.push(...g.players[0].hand.splice(0));
  g = act(g, "p0", { type: "end" });
  assert.equal(g.pending?.kind, "biyue");
  assert.deepEqual(g.tasks, [{ kind: "begin", player: "p1" }]);
  for (const type of ["pass", "invoke"] as const) {
    const resumed = act(saveV5(g), "p0", { type });
    assert.equal(resumed.turn, "p1");
    assert.equal(resumed.phase, "play");
    assert.equal(resumed.pending, null);
    assert.equal(resumed.players[0].hand.length, type === "invoke" ? 1 : 0);
    assertConservation(saveV5(resumed));
  }
});

test("identity preparation and draw-skill pauses retain v5 task boundaries after serialization", () => {
  for (const general of ["zhugeliang", "zhenji", "zhangliao", "xuchu", "zhouyu"] as const) {
    let g = saveV5(savedIdentity(general));
    assert.ok(g.pending);
    assert.deepEqual(g.tasks, [
      {
        kind: general === "zhugeliang" || general === "zhenji" ? "turnPhases" : "play",
        player: "p0",
      },
    ]);
    if (general === "zhugeliang") {
      g = act(g, "p0", { type: "invoke" });
      assert.equal(g.pending?.kind, "guanxingArrange");
      g = saveV5(g);
      assert.equal(g.pending?.kind, "guanxingArrange");
      if (g.pending?.kind !== "guanxingArrange") throw new Error("Missing Guanxing arrangement");
      g = act(g, "p0", { type: "arrange", top: g.pending.cards, bottom: [] });
    } else g = act(g, "p0", { type: "pass" });
    assert.equal(g.turn, "p0");
    assert.equal(g.phase, "play");
    assert.equal(g.pending, null);
    assertConservation(saveV5(g));
  }
});

test("identity judgment and card-response saves contain only v5 settlement tasks", () => {
  let g = clear(savedIdentity());
  putJudgment(g, "p1", "indulgence");
  top(g, (card) => card.suit === "heart");
  g = act(g, "p0", { type: "end" });
  assert.equal(g.pending?.kind, "nullify");
  g = nullPass(saveV5(g));
  assert.equal(g.turn, "p1");
  assertConservation(saveV5(g));

  g = clear(savedIdentity());
  const slash = give(g, "p0", "slash"),
    jink = give(g, "p1", "jink");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  assert.equal(g.pending?.kind, "respond");
  assert.deepEqual(g.tasks, [{ kind: "finish", card: slash }]);
  g = act(saveV5(g), "p1", { type: "respond", card: jink });
  assert.equal(g.players[1].hp, g.players[1].maxHp);
  assert.equal(g.turn, "p0");
  assertConservation(saveV5(g));
});

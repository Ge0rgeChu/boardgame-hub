import test from "node:test";
import assert from "node:assert/strict";
import {
  create,
  player,
  apply,
  project,
  roleDeck,
  ROLES,
  SIZES,
  EVIL,
  threshold,
  type Game,
  type Role,
} from "../../src/lib/avalon/game";
import { training } from "../../src/lib/avalon/tutorial";
function game(n = 5) {
  const g = create("ATESTROOM", player("secret0", "P0"), n);
  for (let i = 1; i < n; i++) g.players.push(player("secret" + i, "P" + i));
  g.players.forEach((p) => (p.ready = true));
  return apply(g, g.host, { type: "start" }, () => 0.42);
}
function act(g: Game, p: number, a: Parameters<typeof apply>[2]) {
  return apply(g, g.players[p].id, a, () => 0.42);
}
function ready(n = 5) {
  let g = game(n);
  for (let i = 0; i < n; i++) g = act(g, i, { type: "ack" });
  return g;
}
function discuss(g: Game) {
  while (g.phase === "discussion" || g.phase === "team-discussion")
    g = act(g, g.speech!.order[g.speech!.index], { type: "end-speech" });
  return g;
}
function mission(g: Game, team: number[], fails = 0) {
  g = discuss(g);
  g = act(g, g.leader, { type: "propose", team });
  g = discuss(g);
  for (let p = 0; p < g.capacity; p++) g = act(g, p, { type: "vote", choice: true });
  g = act(g, g.leader, { type: "continue" });
  for (const p of team) {
    const fail = ROLES[g.roles[p]].evil && fails-- > 0;
    g = act(g, p, { type: "quest", choice: !fail });
  }
  return g;
}
test("all seat counts deal exact teams and one Merlin/Assassin", () => {
  for (let n = 5; n <= 10; n++) {
    const g = game(n);
    assert.equal(g.roles.length, n);
    assert.equal(g.roles.filter((r) => ROLES[r].evil).length, EVIL[n]);
    assert.equal(g.roles.filter((r) => r === "merlin").length, 1);
    assert.equal(g.roles.filter((r) => r === "assassin").length, 1);
    assert.equal(g.phase, "reveal");
  }
});
test("role options validate counts and five-person Percival pairing", () => {
  assert.throws(() => roleDeck(5, ["morgana", "mordred"]));
  assert.throws(() => roleDeck(5, ["percival"]));
  assert.throws(() => roleDeck(7, ["oberon", "oberon"]));
  assert.equal(roleDeck(10, ["percival", "morgana", "mordred", "oberon"]).length, 10);
});
test("exact visibility matrix including Oberon and Mordred; no keys or hidden roles", () => {
  const g = game(10);
  g.roles = [
    "merlin",
    "percival",
    "assassin",
    "morgana",
    "mordred",
    "oberon",
    "loyal",
    "loyal",
    "loyal",
    "loyal",
  ];
  const expect = [[2, 3, 5], [0, 3], [3, 4], [2, 4], [2, 3], [], [], [], [], []];
  g.players.forEach((p, i) => {
    const v = project(g, p.id);
    assert.deepEqual(v.known, expect[i]);
    assert.equal(v.role, g.roles[i]);
    assert.equal(v.revealed, null);
    assert(!("roles" in v));
    assert(!JSON.stringify(v).includes("secret"));
    assert(!("receipts" in v));
  });
});
test("role acknowledgments required and outsiders rejected", () => {
  const g = game();
  assert.throws(() => apply(g, "outsider", { type: "ack" }));
  assert.throws(() => act(g, g.leader, { type: "propose", team: [0, 1] }));
  assert.equal(act(act(g, 0, { type: "ack" }), 0, { type: "ack" }).ack.length, 1);
});
test("votes remain secret until all submitted, then public; tie rejects", () => {
  let g = ready(6);
  g = discuss(g);
  g = act(g, g.leader, { type: "propose", team: [0, 1] });
  g = discuss(g);
  g = act(g, 0, { type: "vote", choice: false });
  const other = project(g, g.players[1].id);
  assert.equal(other.ownChoice, null);
  assert.equal(other.history.length, 0);
  assert(!("votes" in other));
  assert.throws(() => act(g, 0, { type: "vote", choice: true }));
  for (let p = 1; p < 6; p++) g = act(g, p, { type: "vote", choice: p < 4 });
  assert.equal(g.phase, "vote-result");
  assert.equal(g.rejects, 1);
  assert.equal(g.history[0].approved, false);
  const leader = g.leader;
  g = act(g, leader, { type: "continue" });
  assert.equal(g.leader, (leader + 1) % 6);
  assert.equal(g.quests.length, 0);
});
test("five consecutive rejected teams end immediately", () => {
  let g = ready();
  for (let i = 0; i < 5; i++) {
    g = discuss(g);
    g = act(g, g.leader, { type: "propose", team: [0, 1] });
    g = discuss(g);
    for (let p = 0; p < 5; p++) g = act(g, p, { type: "vote", choice: false });
    if (i < 4) g = act(g, g.leader, { type: "continue" });
  }
  assert.equal(g.winner, "evil");
  assert.equal(g.history.length, 5);
});
test("good cannot fail; nonmembers cannot play; results erase individual cards", () => {
  let g = ready();
  const good = g.roles.findIndex((r) => !ROLES[r].evil),
    evil = g.roles.findIndex((r) => ROLES[r].evil);
  g = discuss(g);
  g = act(g, g.leader, { type: "propose", team: [good, evil] });
  g = discuss(g);
  for (let p = 0; p < 5; p++) g = act(g, p, { type: "vote", choice: true });
  g = act(g, g.leader, { type: "continue" });
  assert.throws(() => act(g, good, { type: "quest", choice: false }));
  assert.throws(() =>
    act(
      g,
      [0, 1, 2, 3, 4].find((p) => p !== good && p !== evil)!,
      { type: "quest", choice: true },
    ),
  );
  g = act(g, evil, { type: "quest", choice: false });
  assert(!("cards" in project(g, g.players[good].id)));
  g = act(g, good, { type: "quest", choice: true });
  assert.equal(g.quests[0].fails, 1);
  assert.deepEqual(g.cards, {});
  assert.equal(g.quests[0].success, false);
});
test("only fourth quest at seven plus requires two fails", () => {
  for (let n = 5; n <= 10; n++)
    for (let q = 0; q < 5; q++) assert.equal(threshold(n, q), n >= 7 && q === 3 ? 2 : 1);
});
test("complete games reach assassination, both outcomes, and evil three failures", () => {
  for (let n = 5; n <= 10; n++)
    for (const hit of [false, true]) {
      let g = ready(n);
      for (let q = 0; q < 3; q++) {
        g = mission(
          g,
          Array.from({ length: SIZES[n][q] }, (_, i) => i),
        );
        if (q < 2) g = act(g, g.leader, { type: "continue" });
      }
      assert.equal(g.phase, "assassinate");
      assert.equal(project(g, g.players[0].id).revealed, null);
      const assassin = g.roles.indexOf("assassin"),
        target = hit ? g.roles.indexOf("merlin") : g.roles.findIndex((r) => r === "loyal");
      g = act(g, assassin, { type: "assassinate", target });
      assert.equal(g.winner, hit ? "evil" : "good");
      assert.deepEqual(project(g, g.players[0].id).revealed, g.roles);
      assert.equal(
        act(
          g,
          g.players.findIndex((p) => p.id === g.host),
          { type: "rematch" },
        ).roles.length,
        0,
      );
    }
  let g = ready();
  const bad = g.roles.findIndex((r) => ROLES[r].evil);
  for (let q = 0; q < 3; q++) {
    const team = [bad, ...g.players.map((_, i) => i).filter((i) => i !== bad)].slice(
      0,
      SIZES[5][q],
    );
    g = mission(g, team, 1);
    if (q < 2) g = act(g, g.leader, { type: "continue" });
  }
  assert.equal(g.winner, "evil");
});
test("all guided lessons use the real engine and valid role counts", () => {
  const scenes = training();
  assert(scenes.length >= 20);
  for (const s of scenes) {
    let g = s.g;
    assert.equal(g.roles.filter((r) => ROLES[r].evil).length, EVIL[g.capacity], s.title);
    for (const m of s.moves) g = act(g, m.who, m.a);
    assert(!JSON.stringify(project(g, g.players[0].id)).includes("NaN"));
  }
});

test("fourth mission resolves one versus two fails and fifth needs one again", () => {
  for (const fails of [1, 2]) {
    let g = ready(7);
    const bad = g.roles.flatMap((r, i) => (ROLES[r].evil ? [i] : [])),
      team = [...bad, ...g.players.map((_, i) => i).filter((i) => !bad.includes(i))];
    for (let q = 0; q < 3; q++) {
      g = mission(g, team.slice(0, SIZES[7][q]), q === 0 ? 1 : 0);
      g = act(g, g.leader, { type: "continue" });
    }
    g = mission(g, team.slice(0, 4), fails);
    assert.equal(g.quests[3].success, fails === 1);
    if (fails === 2) {
      g = act(g, g.leader, { type: "continue" });
      g = mission(g, team.slice(0, 4), 1);
      assert.equal(g.winner, "evil");
      assert.equal(g.quests[4].success, false);
    }
  }
});

test("only the current speaker may hand off; every seat speaks before voting and timers only remind", () => {
  for (let n = 5; n <= 10; n++) {
    let g = ready(n);
    g.discussionSeconds = 60;
    g = discuss(g);
    delete g.discussionBeforeTeam;
    g = act(g, g.leader, { type: "propose", team: [0, 1].concat(n >= 8 ? [2] : []) });
    const order = g.players.map((_, i) => (g.leader + i) % n);
    assert.deepEqual(g.speech!.order, order);
    for (let i = 0; i < n; i++) {
      assert.equal(g.phase, "discussion");
      const who = order[i];
      assert.throws(() => act(g, (who + 1) % n, { type: "end-speech" }));
      assert.throws(() => act(g, who, { type: "vote", choice: true }));
      const v = project(g, g.players[who].id);
      assert.equal(v.speech!.index, i);
      assert(!("votes" in v));
      assert(!("cards" in v));
      assert.throws(() =>
        apply(
          g,
          g.players[(who + 1) % n].id,
          { type: "end-speech" },
          () => 0.42,
          Date.now() + 600000,
        ),
      );
      g = apply(g, g.players[who].id, { type: "end-speech" }, () => 0.42, 1000 + i);
      assert.equal(g.discussionStarted, 1000 + i);
    }
    assert.equal(g.phase, "vote");
    assert.equal(g.speech, undefined);
    assert.equal(g.rejects, 0);
  }
});
test("old active rooms keep their voting flow; rematches opt into ordered discussion", () => {
  let g = ready();
  g = discuss(g);
  delete g.discussionBeforeTeam;
  delete g.orderedDiscussion;
  g = act(g, g.leader, { type: "propose", team: [0, 1] });
  assert.equal(g.phase, "vote");
  g.phase = "finished";
  const host = g.players.findIndex((p) => p.id === g.host);
  g = act(g, host, { type: "rematch" });
  assert.equal(g.orderedDiscussion, true);
  assert.equal(g.host, g.players[host].id);
});

test("new games discuss before selection on every proposal; handoff survives serialization", () => {
  for (let n = 5; n <= 10; n++) {
    let g = ready(n);
    const original = g,
      order = g.players.map((_, i) => (g.leader + i) % n);
    assert.equal(g.phase, "team-discussion");
    assert.deepEqual(g.team, []);
    assert.deepEqual(g.speech!.order, order);
    assert.throws(() =>
      act(g, g.leader, { type: "propose", team: Array.from({ length: SIZES[n][0] }, (_, i) => i) }),
    );
    assert.throws(() => act(g, g.leader, { type: "vote", choice: true }));
    for (let i = 0; i < n; i++) {
      const speaker = order[i];
      assert.throws(() => act(g, (speaker + 1) % n, { type: "end-speech" }));
      assert.equal(project(g, g.players[speaker].id).speech!.index, i);
      g = apply(
        JSON.parse(JSON.stringify(g)),
        g.players[speaker].id,
        { type: "end-speech" },
        () => 0.42,
        1000 + i,
      );
      assert.equal(g.discussionStarted, 1000 + i);
    }
    assert.equal(original.phase, "team-discussion");
    assert.equal(original.speech!.index, 0);
    assert.equal(g.phase, "team");
    assert.equal(g.speech, undefined);
    const team = Array.from({ length: SIZES[n][0] }, (_, i) => i);
    assert.throws(() => act(g, (g.leader + 1) % n, { type: "propose", team }));
    g = act(g, g.leader, { type: "propose", team });
    assert.equal(g.phase, "vote");
    assert.equal(g.speech, undefined);
    assert.throws(() => act(g, g.leader, { type: "end-speech" }));
    for (let i = 0; i < n; i++) g = act(g, i, { type: "vote", choice: false });
    g = act(g, g.leader, { type: "continue" });
    assert.equal(g.phase, "team-discussion");
    assert.deepEqual(g.team, []);
    assert.equal(g.rejects, 1);
    g = mission(g, team);
    g = act(g, g.leader, { type: "continue" });
    assert.equal(g.phase, "team-discussion");
    assert.equal(g.quests.length, 1);
  }
});
test("existing ordered rooms retain post-selection discussion until rematch", () => {
  let g = game();
  delete g.discussionBeforeTeam;
  for (let i = 0; i < g.capacity; i++) g = act(g, i, { type: "ack" });
  assert.equal(g.phase, "team");
  g = act(g, g.leader, { type: "propose", team: [0, 1] });
  assert.equal(g.phase, "discussion");
  g = discuss(g);
  for (let i = 0; i < 5; i++) g = act(g, i, { type: "vote", choice: false });
  g = act(g, g.leader, { type: "continue" });
  assert.equal(g.phase, "team");
  g.phase = "finished";
  g = act(
    g,
    g.players.findIndex((p) => p.id === g.host),
    { type: "rematch" },
  );
  assert.equal(g.discussionBeforeTeam, true);
});

test("v36 rooms already discussing finish that round, then nominate directly into voting", () => {
  let g = ready();
  g = discuss(g);
  g.team = [0, 1];
  g.phase = "discussion";
  g.speech = { order: g.players.map((_, i) => (g.leader + i) % g.capacity), index: 2 };
  g = discuss(g);
  assert.equal(g.phase, "vote");
  for (let i = 0; i < 5; i++) g = act(g, i, { type: "vote", choice: false });
  g = act(g, g.leader, { type: "continue" });
  assert.equal(g.phase, "team-discussion");
  g = discuss(g);
  g = act(g, g.leader, { type: "propose", team: [0, 1] });
  assert.equal(g.phase, "vote");
});

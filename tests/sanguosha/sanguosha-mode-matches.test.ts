// Full deterministic games driven only by each current actor's public/private projection.
// This controller exercises legal actions; it is neither product AI nor a balance study.
import test from "node:test";
import assert from "node:assert/strict";
import { applyAction, createGame, project, type Game } from "../../src/lib/sanguosha/engine";
import { shuffled } from "../../src/lib/sanguosha/deck";
import {
  identityRoles,
  type EngineSetup,
  type GameMode,
  type Team,
} from "../../src/lib/sanguosha/modes";
import { ENABLED_GENERALS } from "../../src/lib/sanguosha/skills";
import {
  randomSource,
  checkPrivacy,
  chooseAction,
  type Controller,
} from "./sanguosha-match-driver";

interface Scenario {
  mode: GameMode;
  count: number;
  dual?: boolean;
}
const scenarios: Scenario[] = [
  ...[4, 5, 6, 7, 8, 9, 10].map((count) => ({ mode: "identity" as const, count })),
  { mode: "identity", count: 6, dual: true },
  { mode: "identity", count: 8, dual: true },
  { mode: "duel", count: 2 },
  { mode: "landlord", count: 3 },
  { mode: "two-v-two", count: 4 },
  { mode: "three-v-three", count: 6 },
];
function setupFor(scenario: Scenario): EngineSetup {
  if (scenario.mode === "identity")
    return {
      mode: "identity",
      roles: identityRoles(scenario.count, scenario.dual),
      dualRenegade: scenario.dual,
    };
  const teams: Record<string, Team> = Object.fromEntries(
    Array.from({ length: scenario.count }, (_, index) => [
      `p${index}`,
      scenario.mode === "two-v-two"
        ? index === 0 || index === 3
          ? "warm"
          : "cool"
        : index < (scenario.mode === "three-v-three" ? 3 : 1)
          ? "warm"
          : "cool",
    ]),
  );
  return {
    mode: scenario.mode,
    roles: Array.from({ length: scenario.count }, (_, index) =>
      index === 0 ? "lord" : teams[`p${index}`] === "warm" ? "loyalist" : "rebel",
    ),
    teams,
    first: "p0",
    ...(scenario.mode === "three-v-three" ? { leaders: { warm: "p0", cool: "p3" } } : {}),
  };
}

for (const [index, scenario] of scenarios.entries())
  for (const seed of [163, 811])
    test(`complete projected ${scenario.mode} ${scenario.count} seats${scenario.dual ? " dual renegade" : ""} seed${seed}`, (t) => {
      const random = randomSource(seed + index * 2179),
        generals = shuffled(ENABLED_GENERALS, random),
        setup = setupFor(scenario),
        bot: Controller = { lastTurn: "", aidTried: false, random };
      if (scenario.mode === "duel")
        setup.reserves = { p0: generals.slice(2, 4), p1: generals.slice(4, 6) };
      let g = createGame(
          Array.from({ length: scenario.count }, (_, seat) => ({
            id: `p${seat}`,
            name: `玩家${seat}`,
            general: generals[seat],
          })),
          true,
          random,
          setup,
        ),
        steps = 0,
        cardActions = 0,
        injuries = 0,
        teamTurns = 0;
      const seenPending = new Set<string>(),
        directions = new Set<string>();
      checkPrivacy(g);
      while (g.status === "active" && steps < 6000) {
        const actor = g.pending?.actor ?? g.turn,
          view = project(g, actor);
        if (view.pending) seenPending.add(view.pending.kind);
        if (bot.lastTurn !== view.turn) {
          bot.lastTurn = view.turn;
          bot.aidTried = false;
        }
        const action = chooseAction(view, actor, bot),
          revision = g.revision,
          previousHP = new Map(g.players.map((p) => [p.id, p.hp]));
        if (["play", "convert", "spear", "skill"].includes(action.type)) cardActions++;
        if (action.type === "team-turn") teamTurns++;
        if ("direction" in action && action.direction) directions.add(action.direction);
        assert.doesNotThrow(
          () => {
            g = applyAction(
              g,
              actor,
              action,
              { revision, requestId: `mode-match-${index}-${seed}-${++steps}` },
              random,
            );
          },
          JSON.stringify({
            scenario,
            seed,
            steps,
            actor,
            phase: view.phase,
            pending: view.pending,
            action,
          }),
        );
        assert.equal(g.revision, revision + 1);
        injuries += g.players.filter((p) => p.hp < previousHP.get(p.id)!).length;
        // Persist and reload after every transition, as the real room does.
        g = JSON.parse(JSON.stringify(g)) as Game;
        checkPrivacy(g);
      }
      assert.equal(g.status, "finished", `stalled after ${steps} transitions`);
      assert.ok(cardActions >= 5, "must exercise actual card/skill play, not end-only timeouts");
      assert.ok(injuries > 0, "must resolve actual damage");
      assert.equal(g.pending, null);
      if (scenario.mode === "identity") {
        assert.ok(["lord", "rebel", "renegade"].includes(g.winner ?? ""));
        if (g.winner === "renegade") {
          const alive = g.players.filter((p) => p.alive);
          assert.equal(alive.length, 1);
          assert.equal(alive[0].role, "renegade");
        }
      } else if (scenario.mode === "landlord")
        assert.ok(["landlord", "farmers"].includes(g.winner ?? ""));
      else {
        assert.ok(["warm", "cool"].includes(g.winner ?? ""));
        if (scenario.mode === "duel") {
          const defeated = Object.values(g.modeState?.defeated ?? {}).flat();
          assert.ok(defeated.length >= 3, "duel must replace and defeat the reserve lineup");
        }
      }
      if (scenario.mode === "three-v-three") {
        assert.ok(teamTurns > 0, "must pass through the real team-turn scheduler");
        assert.ok(seenPending.has("teamTurn"));
        assert.equal(directions.size, 2, "exercise both effect-direction choices");
      }
      t.diagnostic(
        `${steps} transitions, ${cardActions} plays, ${injuries} injuries, ${teamTurns} team decisions, winner ${g.winner}; pending ${[...seenPending].sort().join(",")}`,
      );
    });

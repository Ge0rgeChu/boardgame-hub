// This is a bounded regression driver, not product AI or balance evaluation.
import test from "node:test";
import assert from "node:assert/strict";
import {
  createGame,
  applyAction,
  project,
  assertConservation,
  type Game,
} from "../../src/lib/sanguosha/engine";
import { ENABLED_GENERALS } from "../../src/lib/sanguosha/skills";
import { applyTimeout } from "../../src/lib/sanguosha/timeout";
import {
  randomSource,
  checkPrivacy,
  chooseAction,
  type Controller,
} from "./sanguosha-match-driver";

// Fixed roles make the two lord fixtures exercise their faction's public aid
// windows. The deck and all random choices remain deterministic. These are
// regression fixtures, not product AI, strategy quality or balance evaluation.
const groups = [
  ["liubei", "guanyu", "zhangfei", "zhaoyun", "machao"],
  ["caocao", "simayi", "guojia", "zhenji", "zhangliao"],
  ["sunquan", "zhouyu", "ganning", "huanggai", "daqiao"],
  ["luxun", "sunshangxiang", "zhugeliang", "huangyueying", "diaochan"],
  ["lvbu", "huatuo", "lvmeng", "xuchu", "xiahoudun"],
] as const;
assert.deepEqual(
  [...groups.flat()].sort(),
  [...ENABLED_GENERALS].sort(),
  "all classic generals must be covered exactly once",
);
for (const [group, generals] of groups.entries())
  for (const seed of [181, 947]) {
    test(`classic five-seat projected match group${group + 1} seed${seed}`, (t) => {
      const random = randomSource(seed + group * 5045),
        bot: Controller = { lastTurn: "", aidTried: false, random };
      let g = createGame(
          generals.map((general, i) => ({ id: `p${i}`, name: `玩家${i}`, general })),
          true,
          random,
          { roles: ["lord", "loyalist", "rebel", "rebel", "renegade"] },
        ),
        steps = 0;
      const seenPending = new Set<string>();
      checkPrivacy(g);
      while (g.status === "active" && steps < 2500) {
        const actor = g.pending?.actor ?? g.turn,
          view = project(g, actor);
        if (view.pending) seenPending.add(view.pending.kind);
        if (bot.lastTurn !== view.turn) {
          bot.lastTurn = view.turn;
          bot.aidTried = false;
        }
        const action = chooseAction(view, actor, bot),
          beforeRevision = g.revision;
        // Deliberately no catch: a supposedly valid UI choice rejected by the engine,
        // invariant failure, unexpected pending or runtime error must fail the test.
        assert.doesNotThrow(
          () => {
            g = applyAction(
              g,
              actor,
              action,
              { revision: g.revision, requestId: `projected-match-${group}-${seed}-${++steps}` },
              random,
            );
          },
          JSON.stringify({
            group: group + 1,
            seed,
            steps,
            actor,
            phase: view.phase,
            pending: view.pending,
            action,
          }),
        );
        assert.equal(g.revision, beforeRevision + 1);
        // Each next action resumes JSON state as persisted by the real room layer.
        g = JSON.parse(JSON.stringify(g)) as Game;
        checkPrivacy(g);
      }
      assert.equal(
        g.status,
        "finished",
        `group${group + 1}/seed${seed} stalled after ${steps} transitions`,
      );
      assert(g.winner);
      if (group < 2)
        assert(seenPending.has("lordAid"), "lord fixture must reach a faction aid window");
      t.diagnostic(
        `${steps} transitions, winner ${g.winner}, pending ${[...seenPending].sort().join(",")}`,
      );
    });
  }

// Same matches with seats randomly letting the room timer expire: every pending
// window the bots reach must accept one of the conservative timeout defaults.
for (const [group, generals] of groups.entries())
  test(`classic five-seat match with timeouts group${group + 1}`, (t) => {
    const random = randomSource(7331 + group * 101),
      bot: Controller = { lastTurn: "", aidTried: false, random };
    let g = createGame(
        generals.map((general, i) => ({ id: `p${i}`, name: `玩家${i}`, general })),
        true,
        random,
        { roles: ["lord", "loyalist", "rebel", "rebel", "renegade"] },
      ),
      steps = 0,
      timeouts = 0;
    const timedOut = new Set<string>();
    while (g.status === "active" && steps < 3000) {
      const actor = g.pending?.actor ?? g.turn,
        view = project(g, actor),
        before = g.revision,
        requestId = `timeout-match-${group}-${++steps}`;
      if (bot.lastTurn !== view.turn) {
        bot.lastTurn = view.turn;
        bot.aidTried = false;
      }
      if (random(3) === 0) {
        timedOut.add(g.pending?.kind ?? g.phase);
        timeouts++;
        g = applyTimeout(g, requestId, random);
      } else
        g = applyAction(
          g,
          actor,
          chooseAction(view, actor, bot),
          { revision: g.revision, requestId },
          random,
        );
      assert.equal(g.revision, before + 1);
      assertConservation(g);
      g = JSON.parse(JSON.stringify(g)) as Game;
    }
    assert.ok(timeouts > 0);
    t.diagnostic(
      `${steps} transitions, ${timeouts} timeouts over ${[...timedOut].sort().join(",")}`,
    );
  });

// Renders Catan screens to static HTML for the Chinese identity check
// (tests/i18n/fixtures/catan-zh.json). Needs the test-only state patches in
// scripts/test-i18n.mjs, which set the starting state of a few screens.
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { seeded } from "../../lib/board";
import {
  applyAction,
  createGame,
  createPlayer,
  projectGame,
  type Action,
  type Game,
} from "../../lib/game";
import { applyTimedAction } from "../../lib/turn-clock";
import { initSeafarers } from "../../lib/seafarers";
import { SEA_SCENARIOS, type SeaScenario } from "../../lib/seafarers-maps";
import { legalPortEdges } from "../../lib/seafarers-advanced";
import { buildTutorialGuide, guideMove, type GuideScene } from "../../lib/tutorial-guide";
import { buildPairedTutorialGuide } from "../../lib/paired-guide";
import { buildSeaLesson, SEA_LESSON_IDS } from "../../lib/seafarers-tutorial";
import { chooseAction } from "../simulation";
import { chooseSeaAction } from "../seafarers-simulation";
import Isle from "../../components/isle";
import Rules from "../../components/rulebook";
import { SeaManual, ScenarioPicker } from "../../components/seafarers";
import GameTable, { Lobby } from "../../components/game-table";
import Tutorial, * as tutorialModule from "../../components/tutorial";
import SeafarersTutorial from "../../components/seafarers-tutorial";

type Wrap = (node: ReactNode) => ReactNode;
type Overrides = {
  isleModal?: string;
  isleLoading?: boolean;
  isleVariant?: string;
  isleManual?: string;
  rulePage?: number;
  seaSection?: number;
  tableDialog?: string;
};
const T0 = 1_700_000_000_000;
const noop = () => {};
const send = async () => true;
// The tutorial helpers are exported only in the test build (see scripts/test-i18n.mjs).
const { __taskFor: taskFor, __friendSays: friendSays } = tutorialModule as unknown as {
  __taskFor: (scene: GuideScene, move: GuideScene["moves"][number] | undefined, g: Game) => string;
  __friendSays: (move: GuideScene["moves"][number], g: Game) => string;
};

function lobby(n: number, random: () => number, scenario?: SeaScenario) {
  const g = createGame("SCENE234", createPlayer("0", "甲"), n, random);
  for (let i = 1; i < n; i++) {
    const p = createPlayer(String(i), "乙丙丁戊己"[i - 1], i);
    p.ready = i % 2 === 1;
    g.players.push(p);
  }
  if (scenario) initSeafarers(g, scenario, n, random);
  return g;
}

/** Plays a seeded game and keeps every `every`-th position. */
function positions(start: Game, sea: boolean, random: () => number, every: number, clock = false) {
  start.players.forEach((x, i) => (x.ready = i > 0));
  let g = applyAction(start, start.host, { type: "start" }, random);
  const kept: Game[] = [];
  for (let step = 0; g.phase !== "finished" && step < 4000; step++) {
    if (step % every === 0) kept.push(g);
    const { action, player } =
      g.phase === "place-port" || g.phase === "setup-port"
        ? {
            action: {
              type: "place-port",
              at: legalPortEdges(g, g.phase === "setup-port" ? undefined : g.current)[0],
              from: 0,
            } as Action,
            player: g.current,
          }
        : (sea ? chooseSeaAction : chooseAction)(g, random);
    try {
      g = clock
        ? applyTimedAction(g, g.players[player].id, action, T0 + step * 1000, random)
        : applyAction(g, g.players[player].id, action, random);
    } catch {
      try {
        g = applyAction(g, g.players[g.current].id, { type: "end" }, random);
      } catch {
        break;
      }
    }
  }
  kept.push(g);
  return kept;
}

export function renderCatan(wrap: Wrap): Record<string, string> {
  const out: Record<string, string> = {};
  const g0 = globalThis as unknown as { __i18n?: Overrides };
  const render = (name: string, node: ReactNode, overrides: Overrides = {}) => {
    g0.__i18n = overrides;
    try {
      out[name] = renderToStaticMarkup(<>{wrap(node)}</>);
    } finally {
      g0.__i18n = undefined;
    }
  };
  const view = (g: Game, p: number) => projectGame(g, g.players[p].id);

  // Entry page, its dialogs and both manuals.
  render("isle/loading", <Isle onExit={noop} />);
  render("isle/home", <Isle onExit={noop} />, { isleLoading: false });
  for (const modal of ["create", "join", "rules"])
    for (const variant of ["base", "sea"])
      render(`isle/${modal}/${variant}`, <Isle onExit={noop} />, {
        isleLoading: false,
        isleModal: modal,
        isleVariant: variant,
        isleManual: variant,
      });
  for (let page = 0; page < 11; page++) render(`rules/${page}`, <Rules />, { rulePage: page });
  // The manual's chapter list isn't exported; render sections until one doesn't exist.
  for (let section = 0; section < 40; section++) {
    try {
      render(`sea-manual/${section}`, <SeaManual />, { seaSection: section });
    } catch {
      break;
    }
  }
  for (const id of Object.keys(SEA_SCENARIOS) as SeaScenario[])
    render(`scenario-picker/${id}`, <ScenarioPicker value={id} onChange={noop} />);

  // Lobbies.
  for (const [name, n, scenario] of [
    ["base-3", 3],
    ["base-6", 6],
    ["sea-shores-4", 4, "shores"],
    ["sea-world-5", 5, "world"],
  ] as [string, number, SeaScenario?][]) {
    const g = lobby(n, seeded(n * 11), scenario);
    for (let p = 0; p < 2; p++)
      render(`lobby/${name}/${p}`, <Lobby g={view(g, p)} send={send} busy={false} onHome={noop} />);
  }
  {
    let g = lobby(4, seeded(5));
    g = applyAction(
      g,
      g.host,
      { type: "configure-clock", turnSeconds: 90, stepSeconds: 45 },
      seeded(5),
    );
    render("lobby/clock/0", <Lobby g={view(g, 0)} send={send} busy={false} onHome={noop} />);
  }

  // The table at positions from seeded games, from two seats, with each dialog.
  const games: [string, Game[]][] = [
    ["base-3", positions(lobby(3, seeded(723)), false, seeded(723), 37)],
    ["base-6", positions(lobby(6, seeded(2066)), false, seeded(2066), 61)],
    ["base-4-clock", positions(lobby(4, seeded(4321)), false, seeded(4321), 23, true)],
    ...(Object.keys(SEA_SCENARIOS) as SeaScenario[]).map(
      (s) =>
        [`sea-${s}-4`, positions(lobby(4, seeded(7204), s), true, seeded(7204), 53)] as [
          string,
          Game[],
        ],
    ),
  ];
  for (const [name, list] of games)
    list.forEach((g, i) => {
      for (const p of new Set([g.current, (g.current + 1) % g.players.length])) {
        const v = view(g, p);
        render(
          `table/${name}/${i}/${p}`,
          <GameTable g={v} send={send} busy={false} onHome={noop} />,
        );
        if (i % 3 === 1)
          for (const dialog of ["trade", "dev"])
            render(
              `table/${name}/${i}/${p}/${dialog}`,
              <GameTable g={v} send={send} busy={false} onHome={noop} />,
              { tableDialog: dialog },
            );
      }
    });

  // Tutorials: every step of every lesson, as the tutorial shows it.
  render("tutorial/base", <Tutorial onExit={noop} />);
  render("tutorial/paired", <Tutorial onExit={noop} variant="paired" />);
  for (const id of SEA_LESSON_IDS)
    render(`tutorial/sea/${id}`, <Tutorial onExit={noop} variant="sea" seaLesson={id} />);
  render("tutorial/seafarers-menu", <SeafarersTutorial onExit={noop} onCreate={noop} />);
  // The steps below are built outside React, so they take the language the
  // wrapped tutorial above rendered in (its English label marks English).
  const lang: "zh" | "en" = out["tutorial/base"].includes(
    'aria-label="Guided tutorial on the real table"',
  )
    ? "en"
    : "zh";
  const stepTask = taskFor as (...args: [...Parameters<typeof taskFor>, typeof lang]) => string,
    stepFriend = friendSays as (...args: [...Parameters<typeof friendSays>, typeof lang]) => string;
  const lessons: [string, GuideScene[]][] = [
    ["base", buildTutorialGuide(lang)],
    ["paired", buildPairedTutorialGuide(lang)],
    ...SEA_LESSON_IDS.map(
      (id) => [`sea-${id}`, buildSeaLesson(id, lang)] as [string, GuideScene[]],
    ),
  ];
  for (const [lesson, scenes] of lessons)
    scenes.forEach((scene, s) => {
      let game = structuredClone(scene.game);
      for (let m = 0; m <= scene.moves.length; m++) {
        const move = scene.moves[m],
          task = stepTask(scene, move, game, lang);
        const g = { ...projectGame(game, game.players[0].id), code: "GUIDE-0" };
        render(
          `guide/${lesson}/${s}/${m}`,
          <>
            <p data-task>{task}</p>
            <GameTable
              g={g}
              send={send}
              busy={false}
              onHome={noop}
              guide={{ action: move?.actor === 0 ? move.action : undefined, instruction: task }}
            />
          </>,
        );
        if (!move) break;
        try {
          const next = guideMove(game, move);
          if (move.actor !== 0)
            out[`guide/${lesson}/${s}/${m}/friend`] = stepFriend(move, next, lang);
          game = next;
        } catch (e) {
          out[`guide/${lesson}/${s}/${m}/error`] = e instanceof Error ? e.message : String(e);
          break;
        }
      }
    });
  return out;
}

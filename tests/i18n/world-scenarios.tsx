// Renders World Tour screens to static HTML for the Chinese identity check
// (tests/i18n/fixtures/world-zh.json). Needs the test-only state patches in
// scripts/test/test-i18n.mjs, which set the starting state of a few screens.
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  apply,
  create,
  createBalanced,
  createJail,
  player,
  project,
  type Action,
  type Game,
  type View,
} from "../../src/lib/world/game";
import { balancedLessons } from "../../src/lib/world/balanced-guide";
import { stepLesson } from "../../src/lib/world/tutorial";
import WorldApp from "../../src/components/world/app";
import WorldTable from "../../src/components/world/table";
import WorldManual from "../../src/components/world/manual";
import WorldTutorial from "../../src/components/world/tutorial";
import { classicBot, itemBot } from "./world-trace";

type Wrap = (node: ReactNode) => ReactNode;
type Version = "classic" | "jail" | "balanced";
type Overrides = {
  worldView?: View | null;
  worldLoading?: boolean;
  worldModal?: string;
  worldTrade?: boolean;
  worldCard?: string | null;
  manualTab?: number;
  manualDeck?: string;
  tutorialIndex?: number;
  tutorialGame?: Game;
  tutorialAt?: number;
};
const noop = () => {};
const send = () => true;
const SEATS = "甲乙丙丁戊己";

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function lobby(version: Version, n: number, random: () => number) {
  const make = version === "classic" ? create : version === "jail" ? createJail : createBalanced;
  const g = make("WSCENE234", player("k0", SEATS[0]), n, random);
  for (let i = 1; i < n; i++) {
    const p = player(`k${i}`, SEATS[i], i);
    p.token = i;
    p.ready = i % 2 === 1;
    g.players.push(p);
  }
  return g;
}

/** Plays a seeded game with the trace bots and keeps every `every`-th position. */
function positions(version: Version, n: number, seed: number, every: number, develop: boolean) {
  const random = seeded(seed);
  let g = lobby(version, n, random);
  g.players.forEach((x) => (x.ready = true));
  g = apply(g, g.players[0].id, { type: "start" }, random);
  if (develop)
    for (const [id, d] of Object.entries(g.deeds)) d.owner = Number(id) % g.players.length;
  const bot = version === "classic" ? classicBot : itemBot(version === "balanced");
  const kept: Game[] = [];
  for (let step = 0; g.phase !== "finished" && step < 1500; step++) {
    if (step % every === 0) kept.push(g);
    const { p, a } = bot(g, random, []);
    try {
      g = apply(g, g.players[p].id, a, random);
    } catch {
      try {
        g = apply(g, g.players[g.current].id, { type: "end" } as Action, random);
      } catch {
        break;
      }
    }
  }
  kept.push(g);
  return kept;
}

export function renderWorld(wrap: Wrap, lang: "zh" | "en" = "zh") {
  const out: Record<string, string> = {};
  const g = globalThis as unknown as { __i18n?: Overrides };
  const render = (name: string, node: ReactNode, overrides: Overrides = {}) => {
    g.__i18n = overrides;
    try {
      out[name] = renderToStaticMarkup(wrap(node));
    } catch (e) {
      out[name] = `ERROR ${e instanceof Error ? e.message : String(e)}`;
    } finally {
      g.__i18n = undefined;
    }
  };

  // Entry page, its dialogs and the loading state.
  render("app/entry", <WorldApp onExit={noop} />, { worldLoading: false, worldView: null });
  render("app/loading", <WorldApp onExit={noop} />, { worldLoading: true });
  for (const modal of ["create", "join", "manual"])
    render(`app/${modal}`, <WorldApp onExit={noop} />, {
      worldLoading: false,
      worldView: null,
      worldModal: modal,
    });

  // Manuals: each version's tabs and deck filters.
  const manuals: [string, { classic?: boolean; legacy?: boolean }, number, string[]][] = [
    ["classic", { classic: true }, 3, ["all"]],
    ["jail", { legacy: true }, 3, ["all", "normal", "super"]],
    ["balanced", {}, 4, ["all", "chance", "chest"]],
  ];
  for (const [name, props, tabs, decks] of manuals)
    for (let tab = 0; tab < tabs; tab++)
      for (const deck of tab === 1 ? decks : ["all"])
        render(`manual/${name}/${tab}/${deck}`, <WorldManual {...props} />, {
          manualTab: tab,
          manualDeck: deck,
        });

  // Lobbies for each rule version, seen by the host and by a guest.
  for (const version of ["classic", "jail", "balanced"] as const)
    for (const n of [2, 4, 6]) {
      const room = lobby(version, n, seeded(n * 7));
      for (const seat of [0, 1])
        render(`lobby/${version}/${n}/${seat}`, <WorldApp onExit={noop} />, {
          worldLoading: false,
          worldView: project(room, room.players[seat].id),
        });
    }

  // Tables: seeded games, seen by the current player and by the next seat.
  const games: [Version, number, number, number, boolean][] = [
    ["classic", 2, 11, 40, false],
    ["classic", 3, 12, 37, true],
    ["classic", 6, 13, 61, true],
    ["jail", 2, 21, 31, false],
    ["jail", 4, 22, 29, true],
    ["jail", 6, 23, 43, true],
    ["balanced", 2, 31, 23, false],
    ["balanced", 3, 32, 4, true],
    ["balanced", 4, 34, 17, false],
    ["balanced", 5, 33, 5, true],
    ["balanced", 6, 35, 29, false],
  ];
  for (const [version, n, seed, every, develop] of games) {
    const list = positions(version, n, seed, every, develop);
    list.forEach((state, i) => {
      for (const seat of [state.current, (state.current + 1) % n]) {
        const v = project(state, state.players[seat].id),
          key = `table/${version}-${n}/${String(i).padStart(3, "0")}/${seat}`;
        render(key, <WorldTable g={v} send={send} busy={false} />);
        if (i % 4 === 1)
          render(`${key}/trade`, <WorldTable g={v} send={send} busy={false} />, {
            worldTrade: true,
          });
        if (state.j && v.players[seat].cards.length)
          render(`${key}/card`, <WorldTable g={v} send={send} busy={false} />, {
            worldCard: v.players[seat].cards[0],
          });
      }
      if (i === Math.floor(list.length / 2))
        render(`app/table/${version}-${n}`, <WorldApp onExit={noop} />, {
          worldLoading: false,
          worldView: project(state, state.players[0].id),
        });
    });
  }

  // The tutorial: every lesson at every step.
  // English screens play the lessons built in English, as the tutorial does.
  const lessons = balancedLessons(lang);
  lessons.forEach((lesson, index) => {
    let state = structuredClone(lesson.game);
    for (let at = 0; at <= lesson.moves.length; at++) {
      render(`tutorial/${String(index).padStart(2, "0")}/${at}`, <WorldTutorial onExit={noop} />, {
        tutorialIndex: index,
        tutorialGame: state,
        tutorialAt: at,
      });
      if (at < lesson.moves.length) state = stepLesson(state, lesson.moves[at]);
    }
  });
  return out;
}

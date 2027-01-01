// Renders Sanguosha screens to static HTML for the Chinese identity check
// (tests/i18n/fixtures/sanguosha-zh.json): the home page, every mode's lobby and
// general selection, tables along seeded games in every mode with each control
// mode and dialog, finished tables, and the preview page. Needs the test-only
// state patches in scripts/test/test-i18n.mjs.
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  applyRoom,
  createRoom,
  joinRoom,
  newSeat,
  projectRoom,
  type Room,
  type RoomAction,
  type RoomSettings,
} from "../../src/lib/sanguosha/room";
import { project, type Action } from "../../src/lib/sanguosha/engine";
import type { Mode } from "../../src/lib/sanguosha/controls";
import { availableModes, cardState } from "../../src/lib/sanguosha/interaction";
import { applyTimeout } from "../../src/lib/sanguosha/timeout";
import { GENERALS, CARDS } from "../../src/lib/sanguosha/catalog";
import {
  createPreview,
  previewReducer,
  type PreviewAction,
  type PreviewState,
} from "../../src/lib/sanguosha/preview";
import Sanguosha from "../../src/components/sanguosha/online";
import Preview from "../../src/components/sanguosha/preview";
import { randomSource, chooseAction, type Controller } from "../sanguosha/sanguosha-match-driver";

type Wrap = (node: ReactNode) => ReactNode;
type Overrides = Record<string, unknown>;
const SEATS = "甲乙丙丁戊己庚辛壬癸";
const T0 = 1_700_000_000_000;

// Seat ids come from crypto.randomUUID; number them so the screens are stable.
let uuid = 0;
Object.defineProperty(globalThis.crypto, "randomUUID", {
  configurable: true,
  value: () => `00000000-0000-4000-8000-${String(++uuid).padStart(12, "0")}`,
});

let requestNo = 0;
function act(
  room: Room,
  actor: string,
  action: RoomAction,
  random: (n: number) => number,
  now = T0,
) {
  return applyRoom(
    room,
    actor,
    action,
    { revision: room.revision, requestId: `scene-request-${++requestNo}` },
    random,
    now,
  );
}
function table(settings: RoomSettings, count: number) {
  let room = createRoom("SGSCENE23", newSeat("scene-key-0", SEATS[0]), settings);
  for (let i = 1; i < count; i++) room = joinRoom(room, newSeat(`scene-key-${i}`, SEATS[i]));
  return room;
}

export function renderSanguosha(
  wrap: Wrap = (n) => n,
  lang: "zh" | "en" = "zh",
): Record<string, string> {
  // Messages the scenarios put straight into the page state, in the language being rendered.
  const say = (zh: string, en: string) => (lang === "zh" ? zh : en);
  uuid = 0;
  requestNo = 0;
  const g = globalThis as unknown as { __i18n?: Overrides };
  const out: Record<string, string> = {};
  const render = (key: string, node: ReactNode, o: Overrides = {}) => {
    g.__i18n = { sgsInit: true, ...o };
    try {
      out[key] = renderToStaticMarkup(<>{wrap(node)}</>);
    } finally {
      g.__i18n = undefined;
    }
  };
  const view = (room: Room, viewer: string) => projectRoom(room, viewer, T0);

  // Home page.
  render("home/loading", <Sanguosha />, { sgsInit: false });
  render("home/empty", <Sanguosha />);
  render("home/filled", <Sanguosha />, { sgsName: "甲", sgsCode: "SABCDEFGH" });
  render("home/saved", <Sanguosha />, { sgsName: "甲", sgsSaved: "SABCDEFGH" });
  render("home/error", <Sanguosha />, { sgsError: say("房间不存在。", "Room not found.") });
  render("home/help", <Sanguosha />, { sgsHelp: true });
  render("home/create", <Sanguosha />, { sgsEntry: "create", sgsName: "甲" });
  render("home/join", <Sanguosha />, { sgsEntry: "join", sgsName: "甲", sgsCode: "SABCDEFGH" });

  const settingsList: [string, RoomSettings, number][] = [
    ["identity-5", {}, 5],
    ["identity-4", { mode: "identity", playerCount: 4 }, 4],
    ["identity-8-dual", { mode: "identity", playerCount: 8, dualRenegade: true }, 8],
    ["duel", { mode: "duel" }, 2],
    ["landlord", { mode: "landlord" }, 3],
    ["two-v-two", { mode: "two-v-two" }, 4],
    ["three-v-three", { mode: "three-v-three" }, 6],
  ];
  for (const [index, [name, settings, count]] of settingsList.entries()) {
    const random = randomSource(31 + index * 977);
    let room = table(settings, Math.max(1, count - 1));
    const host = room.players[0].id;
    render(`${name}/lobby-host-partial`, <Sanguosha />, { sgsRoom: view(room, host) });
    room = joinRoom(room, newSeat(`scene-key-${count - 1}`, SEATS[count - 1]));
    room = act(room, host, { type: "settings", turnSeconds: 30 }, random);
    for (const s of room.players.slice(1, 3))
      room = act(room, s.id, { type: "ready", ready: true }, random);
    render(`${name}/lobby-host`, <Sanguosha />, { sgsRoom: view(room, host) });
    render(`${name}/lobby-guest`, <Sanguosha />, { sgsRoom: view(room, room.players[1].id) });
    render(`${name}/lobby-leave`, <Sanguosha />, {
      sgsRoom: view(room, room.players[1].id),
      lobbyLeave: true,
    });
    render(`${name}/lobby-notice`, <Sanguosha />, {
      sgsRoom: view(room, host),
      sgsNotice: say("已复制邀请链接。", "Invite link copied."),
      sgsError: say("还有玩家未准备。", "Some players aren't ready yet."),
    });
    for (const s of room.players)
      if (!s.ready) room = act(room, s.id, { type: "ready", ready: true }, random);
    render(`${name}/lobby-ready`, <Sanguosha />, { sgsRoom: view(room, host) });
    room = act(room, host, { type: "start" }, random);

    // General selection, stepped forward by the room timer.
    for (let step = 0; room.phase === "selecting" && step < 40; step++) {
      for (const s of room.players.slice(0, 3))
        render(`${name}/select-${step}-${s.name}`, <Sanguosha />, { sgsRoom: view(room, s.id) });
      const m = room.modeSelection;
      // Timed-out bids are all passes, which re-deals forever; bid 1, pass, then 3.
      if (m?.kind === "landlord" && m.stage === "bid")
        room = act(
          room,
          m.draft[m.cursor],
          { type: "bid", score: [1, 0, 3][m.bids.length] ?? 3 },
          random,
        );
      else room = act(room, host, { type: "timeout" }, random, room.deadline ?? T0);
    }

    // The table, along a seeded game.
    const bot: Controller = { lastTurn: "", aidTried: false, random };
    const every = name.startsWith("identity-8") ? 14 : 9;
    for (let step = 0; room.phase === "active" && room.game && step < 900; step++) {
      const game = room.game;
      const actor = game.pending?.actor ?? game.turn;
      if (step % every === 0) {
        const v = view(room, actor);
        const k = `${name}/table-${step}`;
        render(`${k}-actor`, <Sanguosha />, { sgsRoom: v });
        const other = room.players.find((s) => s.id !== actor)!;
        render(`${k}-other`, <Sanguosha />, { sgsRoom: view(room, other.id) });
        const tv = project(game, actor);
        for (const [mode] of availableModes(tv, actor).slice(1)) {
          const me = tv.players.find((p) => p.id === actor)!;
          const own = [...(me.hand ?? []), ...Object.values(me.equipment).filter((c) => !!c)];
          const pick = own.find((c) => cardState(tv, actor, mode as Mode, c!.id).selectable);
          render(`${k}-mode-${mode}`, <Sanguosha />, {
            sgsRoom: v,
            sgsMode: mode,
            sgsCards: pick ? [pick.id] : [],
          });
        }
        if (step % (every * 3) === 0) {
          const hand = tv.players.find((p) => p.id === actor)!.hand ?? [];
          render(`${k}-identity`, <Sanguosha />, { sgsRoom: v, sgsIdentity: true });
          render(`${k}-help`, <Sanguosha />, { sgsRoom: v, sgsHelp: true });
          render(`${k}-player`, <Sanguosha />, { sgsRoom: v, sgsPlayer: other.id });
          if (hand[0])
            render(`${k}-card`, <Sanguosha />, {
              sgsRoom: v,
              sgsInspect: hand[0].id,
              sgsCardDetails: true,
            });
          if (room.mode === "two-v-two")
            render(`${k}-team`, <Sanguosha />, { sgsRoom: v, sgsTeam: true });
          render(`${k}-offline`, <Sanguosha />, {
            sgsRoom: v,
            sgsOffline: true,
            sgsError: say("连接失败。", "Connection failed."),
          });
        }
        if (game.pending?.kind === "fanjian")
          render(`${k}-suit`, <Sanguosha />, { sgsRoom: v, sgsSuit: "heart" });
      }
      if (bot.lastTurn !== game.turn) {
        bot.lastTurn = game.turn;
        bot.aidTried = false;
      }
      let action: Action;
      try {
        action = chooseAction(project(game, actor), actor, bot);
        room = act(room, actor, { type: "game", action }, random);
      } catch {
        const next = applyTimeout(game, `scene-timeout-${++requestNo}`, random);
        room = {
          ...room,
          revision: room.revision + 1,
          game: next,
          phase: next.status === "finished" ? "finished" : room.phase,
        };
      }
    }
    for (const s of room.players.slice(0, 2))
      render(`${name}/finished-${s.name}`, <Sanguosha />, { sgsRoom: view(room, s.id) });
  }

  // Preview page.
  render("preview/table", <Preview />);
  // Walk the practice demo from start to finish.
  const steps: PreviewAction[] = [
    { type: "card", card: "slash" },
    { type: "target", target: "neighbor" },
    { type: "confirm" },
    { type: "card", card: "jink" },
    { type: "confirm" },
    { type: "card", card: "peach" },
    { type: "confirm" },
  ];
  const states: PreviewState[] = [];
  steps.reduce((st, a) => {
    const next = previewReducer(st, a);
    states.push(next);
    return next;
  }, createPreview());
  states.forEach((s, i) => render(`preview/table-${i}`, <Preview />, { previewState: s }));
  render("preview/generals", <Preview />, { previewTab: "generals" });
  for (const f of [1, 2, 3, 4])
    render(`preview/generals-${f}`, <Preview />, { previewTab: "generals", previewFaction: f });
  render("preview/generals-search", <Preview />, { previewTab: "generals", previewQuery: "刘" });
  render("preview/cards", <Preview />, { previewTab: "cards" });
  for (const k of [1, 2, 3])
    render(`preview/cards-${k}`, <Preview />, { previewTab: "cards", previewKind: k });
  render("preview/roles", <Preview />, { previewTab: "roles" });
  for (const x of GENERALS)
    render(`preview/general-${x.id}`, <Preview />, { previewTab: "generals", previewDetail: x });
  for (const x of CARDS)
    render(`preview/card-${x.id}`, <Preview />, { previewTab: "cards", previewDetail: x });
  return out;
}

import { uniformIndex } from "../random";
import { type Role, type RandomIndex } from "./deck";
import { type GeneralId } from "./skills";
import { applyAction, project, type Game, type Action, type Envelope } from "./engine";
import { TURN_SECONDS, applyTimeout, waitMs } from "./timeout";
import type { GameMode, Team } from "./modes";
import { MODE_INFO, GAME_MODES } from "./mode-info";
import {
  startSelection,
  selectIdentity,
  applySelection,
  timeoutSelection,
  projectSelection,
  roomCount,
  type ModeSelection,
} from "./room-selection";

export interface Seat {
  id: string;
  key: string;
  name: string;
  ready: boolean;
  role: Role | null;
  general: GeneralId | null;
  offers: GeneralId[];
  team?: Team;
}
export interface Room {
  kind: "sanguosha-room";
  version: 1 | 2;
  code: string;
  host: string;
  revision: number;
  phase: "lobby" | "selecting" | "active" | "finished";
  includeEx: boolean;
  players: Seat[];
  game: Game | null;
  receipts: { actor: string; id: string }[];
  /** Host-chosen response timer in seconds; absent or 0 keeps the original untimed table. */
  turnSeconds?: number;
  /** Server time (ms) after which any seated player may apply the conservative default. */
  deadline?: number | null;
  /** Missing fields preserve existing five-player identity rooms. */
  mode?: GameMode;
  playerCount?: number;
  dualRenegade?: boolean;
  modeSelection?: ModeSelection;
}
export type RoomAction =
  | { type: "ready"; ready: boolean }
  | {
      type: "settings";
      includeEx?: boolean;
      turnSeconds?: number;
      mode?: GameMode;
      playerCount?: number;
      dualRenegade?: boolean;
    }
  | { type: "team"; team: Team }
  | { type: "draft"; index: number }
  | { type: "lineup"; generals: GeneralId[] }
  | { type: "bid"; score: number }
  | { type: "first-team"; team: Team }
  | { type: "timeout" }
  | { type: "start" }
  | { type: "select"; general: GeneralId }
  | { type: "leave" }
  | { type: "rematch" }
  | { type: "game"; action: Action };
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
export function newSeat(key: string, name: string): Seat {
  check(
    typeof name === "string" && name.trim().length > 0 && name.trim().length <= 16,
    "昵称请输入 1–16 个字。",
  );
  return {
    id: crypto.randomUUID(),
    key,
    name: name.trim(),
    ready: false,
    role: null,
    general: null,
    offers: [],
  };
}
export interface RoomSettings {
  mode?: GameMode;
  playerCount?: number;
  dualRenegade?: boolean;
}
export function settingsFor(settings: RoomSettings = {}, current?: Room) {
  check(settings.mode === undefined || GAME_MODES.includes(settings.mode), "玩法无效。");
  check(
    settings.playerCount === undefined || Number.isSafeInteger(settings.playerCount),
    "玩法人数无效。",
  );
  const mode = settings.mode ?? current?.mode ?? "identity";
  check(GAME_MODES.includes(mode), "玩法无效。");
  const count =
    settings.playerCount ??
    (settings.mode && settings.mode !== (current?.mode ?? "identity")
      ? MODE_INFO[mode].players[0]
      : current?.playerCount) ??
    (mode === "identity" ? 5 : MODE_INFO[mode].players[0]);
  check(Number.isSafeInteger(count) && MODE_INFO[mode].players.includes(count), "玩法人数无效。");
  check(
    settings.dualRenegade === undefined || typeof settings.dualRenegade === "boolean",
    "内奸配置无效。",
  );
  const dual =
    settings.dualRenegade ??
    (mode === "identity" && [6, 8].includes(count) ? (current?.dualRenegade ?? false) : false);
  check(!dual || (mode === "identity" && [6, 8].includes(count)), "仅六人、八人身份局可选双内奸。");
  return { mode, playerCount: count, dualRenegade: dual };
}
function assignTeams(r: Room) {
  if (r.mode !== "two-v-two" && r.mode !== "three-v-three") {
    r.players.forEach((s) => delete s.team);
    return;
  }
  const capacity = roomCount(r) / 2;
  for (const s of r.players) delete s.team;
  r.players.forEach((s, i) => (s.team = i < capacity ? "warm" : "cool"));
}
export function createRoom(code: string, host: Seat, settings?: RoomSettings): Room {
  const config = settingsFor(settings);
  const room: Room = {
    kind: "sanguosha-room",
    version: config.mode === "identity" && config.playerCount === 5 && !config.dualRenegade ? 1 : 2,
    code,
    host: host.id,
    revision: 0,
    phase: "lobby",
    includeEx: true,
    players: [host],
    game: null,
    receipts: [],
    ...config,
  };
  assignTeams(room);
  return room;
}
export function joinRoom(room: Room, seat: Seat): Room {
  if (room.players.some((p) => p.key === seat.key)) return room;
  check(room.phase === "lobby", "对局已经开始，仅原玩家可恢复座位。");
  check(room.players.length < roomCount(room), "房间已满。");
  check(!room.players.some((p) => p.name === seat.name), "房间中已有这个昵称。");
  const next = structuredClone(room);
  next.players.push(seat);
  if (next.mode === "two-v-two" || next.mode === "three-v-three") {
    const warm = next.players.filter((s) => s.team === "warm").length;
    next.players[next.players.length - 1].team = warm < roomCount(next) / 2 ? "warm" : "cool";
  }
  if (next.players.length === 1) next.host = seat.id;
  next.players.forEach((p) => (p.ready = false));
  next.revision++;
  return next;
}
function nextDeadline(room: Room, now: number) {
  const seconds = room.turnSeconds ?? 0;
  if (!seconds) return null;
  if (room.phase === "selecting") return now + seconds * 1000;
  if (room.phase === "active" && room.game?.status === "active")
    return now + waitMs(room.game, seconds);
  return null;
}
export function applyRoom(
  room: Room,
  actor: string,
  action: RoomAction,
  envelope: Envelope,
  random: RandomIndex = uniformIndex,
  now: number = Date.now(),
): Room {
  check(envelope && /^[a-zA-Z0-9_-]{10,80}$/.test(envelope.requestId), "请求编号无效。");
  const seat = room.players.find((p) => p.id === actor);
  check(seat, "请先加入房间。");
  if (room.receipts.some((r) => r.actor === actor && r.id === envelope.requestId)) return room;
  check(
    Number.isSafeInteger(envelope.revision) && envelope.revision === room.revision,
    "房间状态已更新，请重试。",
  );
  check(action && typeof action === "object", "动作格式无效。");
  const next = structuredClone(room),
    p = next.players.find((p) => p.id === actor)!;
  switch (action.type) {
    case "ready":
      check(next.phase === "lobby" && typeof action.ready === "boolean", "现在不能准备。");
      p.ready = action.ready;
      break;
    case "settings":
      check(next.phase === "lobby" && actor === next.host, "只有等待中的房主可以设置。");
      check(
        (action.includeEx === undefined || typeof action.includeEx === "boolean") &&
          (action.turnSeconds === undefined ||
            (TURN_SECONDS as readonly number[]).includes(action.turnSeconds)) &&
          (action.includeEx !== undefined ||
            action.turnSeconds !== undefined ||
            action.mode !== undefined ||
            action.playerCount !== undefined ||
            action.dualRenegade !== undefined),
        "设置无效。",
      );
      if (action.includeEx !== undefined) next.includeEx = action.includeEx;
      if (action.turnSeconds !== undefined) next.turnSeconds = action.turnSeconds;
      if (
        action.mode !== undefined ||
        action.playerCount !== undefined ||
        action.dualRenegade !== undefined
      ) {
        const config = settingsFor(action, next);
        check(config.playerCount >= next.players.length, "人数不能少于已经入座的人数。");
        const reset =
          config.mode !== (next.mode ?? "identity") || config.playerCount !== roomCount(next);
        Object.assign(next, config);
        next.version =
          config.mode === "identity" && config.playerCount === 5 && !config.dualRenegade ? 1 : 2;
        if (reset) assignTeams(next);
      }
      next.players.forEach((s) => (s.ready = false));
      break;
    case "team": {
      check(
        next.phase === "lobby" && (next.mode === "two-v-two" || next.mode === "three-v-three"),
        "现在不能选择队伍。",
      );
      check(action.team === "warm" || action.team === "cool", "阵营无效。");
      p.team = action.team;
      next.players.forEach((s) => (s.ready = false));
      break;
    }
    case "timeout": {
      check(
        (next.phase === "selecting" || next.phase === "active") &&
          typeof next.deadline === "number" &&
          now >= next.deadline,
        "还没有超时。",
      );
      if (next.phase === "selecting") {
        if (next.modeSelection) {
          timeoutSelection(next, random);
          break;
        }
        const lord = next.players.find((s) => s.role === "lord" && !s.general);
        const waiting = lord ? [lord] : next.players.filter((s) => !s.general && s.offers.length);
        for (const s of waiting) selectIdentity(next, s, s.offers[0], random);
      } else {
        next.game = applyTimeout(next.game!, envelope.requestId, random);
        if (next.game.status === "finished") next.phase = "finished";
      }
      break;
    }
    case "leave":
      check(next.phase === "lobby", "对局中请返回首页，保留座位以便恢复。");
      next.players = next.players.filter((s) => s.id !== actor);
      if (actor === next.host) next.host = next.players[0]?.id ?? "";
      next.players.forEach((s) => (s.ready = false));
      break;
    case "start": {
      check(next.phase === "lobby" && actor === next.host, "只有房主可以开始。");
      check(
        next.players.length === roomCount(next) && next.players.every((s) => s.ready),
        `需要${roomCount(next)}人全部准备。`,
      );
      startSelection(next, random);
      break;
    }
    case "select": {
      if (next.modeSelection) {
        check(next.phase === "selecting", "当前不在选将阶段。");
        applySelection(next, actor, action, random);
        break;
      }
      check(
        next.phase === "selecting" && !p.general && p.offers.includes(action.general),
        "请选择自己的候选武将。",
      );
      selectIdentity(next, p, action.general, random);
      break;
    }
    case "draft":
    case "lineup":
    case "bid":
    case "first-team":
      check(next.phase === "selecting" && next.modeSelection, "当前不在选将阶段。");
      applySelection(next, actor, action, random);
      break;
    case "game":
      check(next.phase === "active" && next.game, "对局尚未开始或已经结束。");
      next.game = applyAction(
        next.game,
        actor,
        action.action,
        { revision: next.game.revision, requestId: envelope.requestId },
        random,
      );
      if (next.game.status === "finished") next.phase = "finished";
      break;
    case "rematch":
      check(next.phase === "finished" && actor === next.host, "仅房主可在结束后重开。");
      next.phase = "lobby";
      next.game = null;
      delete next.modeSelection;
      next.players.forEach((s) => {
        s.ready = false;
        s.role = null;
        s.general = null;
        s.offers = [];
      });
      break;
    default:
      throw new Error("未知操作。");
  }
  next.revision++;
  next.receipts = [...next.receipts, { actor, id: envelope.requestId }].slice(-256);
  const deadline = nextDeadline(next, now);
  if (deadline !== null || next.deadline !== undefined) next.deadline = deadline;
  return next;
}
export function projectRoom(room: Room, viewer: string, now: number = Date.now()) {
  const me = room.players.find((p) => p.id === viewer);
  check(me, "你已不在房间。");
  return structuredClone({
    kind: room.kind,
    code: room.code,
    host: room.host,
    revision: room.revision,
    phase: room.phase,
    includeEx: room.includeEx,
    mode: room.mode ?? "identity",
    playerCount: roomCount(room),
    dualRenegade: room.dualRenegade ?? false,
    selection: projectSelection(room, viewer),
    turnSeconds: room.turnSeconds ?? 0,
    deadline: room.deadline ?? null,
    serverNow: now,
    you: viewer,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      ready: p.ready,
      selected: !!p.general,
      team: p.team ?? null,
      role:
        (room.mode ?? "identity") !== "identity" ||
        p.id === viewer ||
        p.role === "lord" ||
        room.phase === "finished"
          ? p.role
          : null,
      general: room.modeSelection
        ? room.game || room.modeSelection.stage === "first" || p.id === viewer
          ? p.general
          : null
        : p.id === viewer || p.role === "lord" || room.game
          ? p.general
          : null,
    })),
    offers: me.offers,
    game: room.game ? project(room.game, viewer) : null,
  });
}
export type RoomView = ReturnType<typeof projectRoom>;

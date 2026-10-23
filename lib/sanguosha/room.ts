import { uniformIndex } from "../random";
import { shuffled, rolesFor, type Role, type RandomIndex } from "./deck";
import { ENABLED_GENERALS, type GeneralId } from "./skills";
import {
  createGame,
  applyAction,
  project,
  type Game,
  type Action,
  type Envelope,
} from "./engine";

export interface Seat {
  id: string;
  key: string;
  name: string;
  ready: boolean;
  role: Role | null;
  general: GeneralId | null;
  offers: GeneralId[];
}
export interface Room {
  kind: "sanguosha-room";
  version: 1;
  code: string;
  host: string;
  revision: number;
  phase: "lobby" | "selecting" | "active" | "finished";
  includeEx: boolean;
  players: Seat[];
  game: Game | null;
  receipts: { actor: string; id: string }[];
}
export type RoomAction =
  | { type: "ready"; ready: boolean }
  | { type: "settings"; includeEx: boolean }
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
    typeof name === "string" &&
      name.trim().length > 0 &&
      name.trim().length <= 16,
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
export function createRoom(code: string, host: Seat): Room {
  return {
    kind: "sanguosha-room",
    version: 1,
    code,
    host: host.id,
    revision: 0,
    phase: "lobby",
    includeEx: true,
    players: [host],
    game: null,
    receipts: [],
  };
}
export function joinRoom(room: Room, seat: Seat): Room {
  if (room.players.some((p) => p.key === seat.key)) return room;
  check(room.phase === "lobby", "对局已经开始，仅原玩家可恢复座位。");
  check(room.players.length < 5, "房间已满。");
  check(
    !room.players.some((p) => p.name === seat.name),
    "房间中已有这个昵称。",
  );
  const next = structuredClone(room);
  next.players.push(seat);
  if (next.players.length === 1) next.host = seat.id;
  next.players.forEach((p) => (p.ready = false));
  next.revision++;
  return next;
}
export function applyRoom(
  room: Room,
  actor: string,
  action: RoomAction,
  envelope: Envelope,
  random: RandomIndex = uniformIndex,
): Room {
  check(
    envelope && /^[a-zA-Z0-9_-]{10,80}$/.test(envelope.requestId),
    "请求编号无效。",
  );
  const seat = room.players.find((p) => p.id === actor);
  check(seat, "请先加入房间。");
  if (
    room.receipts.some((r) => r.actor === actor && r.id === envelope.requestId)
  )
    return room;
  check(
    Number.isSafeInteger(envelope.revision) &&
      envelope.revision === room.revision,
    "房间状态已更新，请重试。",
  );
  check(action && typeof action === "object", "动作格式无效。");
  const next = structuredClone(room),
    p = next.players.find((p) => p.id === actor)!;
  switch (action.type) {
    case "ready":
      check(
        next.phase === "lobby" && typeof action.ready === "boolean",
        "现在不能准备。",
      );
      p.ready = action.ready;
      break;
    case "settings":
      check(
        next.phase === "lobby" &&
          actor === next.host &&
          typeof action.includeEx === "boolean",
        "只有等待中的房主可以设置。",
      );
      next.includeEx = action.includeEx;
      next.players.forEach((s) => (s.ready = false));
      break;
    case "leave":
      check(next.phase === "lobby", "对局中请返回首页，保留座位以便恢复。");
      next.players = next.players.filter((s) => s.id !== actor);
      if (actor === next.host) next.host = next.players[0]?.id ?? "";
      next.players.forEach((s) => (s.ready = false));
      break;
    case "start": {
      check(
        next.phase === "lobby" && actor === next.host,
        "只有房主可以开始。",
      );
      check(
        next.players.length === 5 && next.players.every((s) => s.ready),
        "需要五人全部准备。",
      );
      next.players = shuffled(next.players, random);
      const roles = shuffled(rolesFor(5), random);
      next.players.forEach((s, i) => {
        s.role = roles[i];
        s.general = null;
        s.offers = [];
      });
      const lord = next.players.find((s) => s.role === "lord")!;
      const lordGenerals: GeneralId[] = ["caocao", "liubei", "sunquan"];
      lord.offers = [
        ...lordGenerals,
        ...shuffled(
          ENABLED_GENERALS.filter((id) => !lordGenerals.includes(id)),
          random,
        ).slice(0, 2),
      ];
      next.phase = "selecting";
      break;
    }
    case "select": {
      check(
        next.phase === "selecting" &&
          !p.general &&
          p.offers.includes(action.general),
        "请选择自己的候选武将。",
      );
      p.general = action.general;
      p.offers = [];
      if (p.role === "lord") {
        const pool = shuffled(
          ENABLED_GENERALS.filter((id) => id !== p.general),
          random,
        );
        next.players
          .filter((s) => s.id !== actor)
          .forEach((s, i) => {
            s.offers = pool.slice(i * 3, i * 3 + 3);
          });
      }
      if (next.players.every((s) => s.general)) {
        next.game = createGame(
          next.players.map((s) => ({
            id: s.id,
            name: s.name,
            general: s.general!,
          })),
          next.includeEx,
          random,
          { roles: next.players.map((s) => s.role!) },
        );
        next.phase = "active";
      }
      break;
    }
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
      check(
        next.phase === "finished" && actor === next.host,
        "仅房主可在结束后重开。",
      );
      next.phase = "lobby";
      next.game = null;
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
  next.receipts = [...next.receipts, { actor, id: envelope.requestId }].slice(
    -256,
  );
  return next;
}
export function projectRoom(room: Room, viewer: string) {
  const me = room.players.find((p) => p.id === viewer);
  check(me, "你已不在房间。");
  return structuredClone({
    kind: room.kind,
    code: room.code,
    host: room.host,
    revision: room.revision,
    phase: room.phase,
    includeEx: room.includeEx,
    you: viewer,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      ready: p.ready,
      selected: !!p.general,
      role:
        p.id === viewer || p.role === "lord" || room.phase === "finished"
          ? p.role
          : null,
      general:
        p.id === viewer || p.role === "lord" || room.game ? p.general : null,
    })),
    offers: me.offers,
    game: room.game ? project(room.game, viewer) : null,
  });
}
export type RoomView = ReturnType<typeof projectRoom>;

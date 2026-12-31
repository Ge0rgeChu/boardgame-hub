// Local-only audit tooling: builds the Sanguosha rooms the UI audit photographs, over the real HTTP API.
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import type { RoomAction, RoomView } from "../../src/lib/sanguosha/room";
import { chooseAction, randomSource } from "../sanguosha/sanguosha-match-driver";
import type { Prepare, Viewer } from "./types";

const NAMES = ["Ada", "Ben", "Cleo", "Dev", "Eli"];
const MAX_STEPS = 1800;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
type Reply = { status: number; error?: string; room: RoomView };
type Table = { code: string; cookies: Map<string, string>; host: string };
type Stop = (room: RoomView) => boolean;

const self = (room: RoomView) => room.game!.players.find((p) => p.id === room.you)!;
const actorOf = (room: RoomView) => room.game!.pending?.actor ?? room.game!.turn;
const nameOf = (room: RoomView, id: string) => room.players.find((p) => p.id === id)!.name;

const isPlayable: Stop = (room) => {
  const g = room.game!;
  if (g.pending || g.phase !== "play" || g.turn !== room.you) return false;
  const probe = { lastTurn: g.turn, aidTried: true, random: randomSource(1) };
  return chooseAction(g, room.you, probe).type === "play";
};
/** The turn owner's Slash is waiting for this player's Dodge, and they hold one. */
const mustDodge: Stop = (room) => {
  const g = room.game!,
    p = g.pending;
  return (
    p?.kind === "respond" &&
    p.need === "jink" &&
    p.actor === room.you &&
    p.source === g.turn &&
    p.actor !== g.turn &&
    p.card?.name === "slash" &&
    self(room).hand!.some((c) => c.name === "jink")
  );
};

export const prepare: Prepare = async (origin) => {
  assert.match(origin, /^http:\/\/(localhost|127\.0\.0\.1):\d+$/, "Local origins only");
  const url = `${origin}/api/sanguosha`;

  // Safe to repeat: cookies are made here and every action carries a request id the server dedupes.
  async function send(cookie: string, target: string, body?: object): Promise<Reply> {
    for (let attempt = 1; ; attempt++) {
      let problem: string;
      try {
        const res = await fetch(target, {
          method: body ? "POST" : "GET",
          headers: { Cookie: cookie, ...(body && { "Content-Type": "application/json" }) },
          body: body && JSON.stringify(body),
          signal: AbortSignal.timeout(15000),
        });
        const text = await res.text();
        if (res.status !== 503 && text.startsWith("{"))
          return { ...JSON.parse(text), status: res.status };
        problem = `${res.status} ${text.slice(0, 200)}`;
      } catch (e) {
        if ((e as Error).name === "TimeoutError") throw e;
        problem = String(e);
      }
      if (attempt === 5) throw Error(`Local API failed: ${problem}`);
      await sleep(1000);
    }
  }
  async function view({ code, cookie }: Viewer) {
    const reply = await send(cookie, `${url}?code=${code}`);
    assert.equal(reply.status, 200, reply.error);
    return reply.room;
  }
  async function act(room: RoomView, cookie: string, action: RoomAction) {
    const requestId = randomUUID();
    let revision = room.revision;
    for (let attempt = 0; attempt < 5; attempt++) {
      const body = { operation: "action", code: room.code, revision, requestId, action };
      const reply = await send(cookie, url, body);
      if (reply.status === 200) return reply.room;
      assert.equal(reply.status, 409, `${reply.error} ${JSON.stringify(action)}`);
      revision = reply.room.revision;
    }
    throw Error("Room kept changing");
  }

  async function open(players: number): Promise<Table> {
    const cookies = new Map<string, string>();
    let code = "",
      host = "";
    for (const name of NAMES.slice(0, players)) {
      const cookie = `isle_guest=${randomBytes(32).toString("hex")}`;
      const body = code
        ? { operation: "join", code, name }
        : { operation: "create", name, mode: "identity", playerCount: 5 };
      const reply = await send(cookie, url, body);
      assert.equal(reply.status, 200, reply.error);
      code = reply.room.code;
      host ||= reply.room.you;
      cookies.set(reply.room.you, cookie);
    }
    return { code, cookies, host };
  }
  const viewer = (t: Table, id: string): Viewer => ({ code: t.code, cookie: t.cookies.get(id)! });

  /** Seats five players, starts, and lets everyone pick their first general (the lord goes first). */
  async function begin() {
    const table = await open(5);
    for (const id of table.cookies.keys())
      await act(await view(viewer(table, id)), table.cookies.get(id)!, {
        type: "ready",
        ready: true,
      });
    const host = viewer(table, table.host);
    const started = await act(await view(host), host.cookie, { type: "start" });
    const lord = started.players.find((p) => p.role === "lord")!.id;
    for (const id of [lord, ...[...table.cookies.keys()].filter((x) => x !== lord)]) {
      const room = await view(viewer(table, id));
      await act(room, table.cookies.get(id)!, { type: "select", general: room.offers[0] });
    }
    return table;
  }

  /** Plays with the test policy until `stop` holds for the player to act; null if the match ends first. */
  async function playUntil(table: Table, stop: Stop) {
    const bot = { lastTurn: "", aidTried: false, random: randomSource(2024) };
    let room = await view(viewer(table, table.host));
    for (let step = 0; step < MAX_STEPS; step++) {
      if (room.phase === "active" && actorOf(room) !== room.you)
        room = await view(viewer(table, actorOf(room)));
      if (stop(room)) return room;
      if (room.phase !== "active") return null;
      const g = room.game!;
      if (bot.lastTurn !== g.turn) Object.assign(bot, { lastTurn: g.turn, aidTried: false });
      const action = chooseAction(g, room.you, bot);
      room = await act(room, table.cookies.get(room.you)!, { type: "game", action });
    }
    return null;
  }
  async function reach(label: string, stop: Stop) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const table = await begin();
      const room = await playUntil(table, stop);
      if (room) return { table, room };
    }
    throw Error(`Could not reach the ${label} state in four matches`);
  }

  const lobbyTable = await open(3);
  const [turn, dodge, over] = await Promise.all([
    reach("myTurn", isPlayable),
    reach("forced", mustDodge),
    reach("result", (room) => room.phase === "finished"),
  ]);
  const idle = turn.room.game!.players.find((p) => p.alive && p.id !== turn.room.you)!;
  const states = {
    lobby: viewer(lobbyTable, lobbyTable.host),
    myTurn: viewer(turn.table, turn.room.you),
    waiting: viewer(turn.table, idle.id),
    forced: viewer(dodge.table, dodge.room.you),
    result: viewer(over.table, over.table.host),
  };

  // Read every state back through the API and check it is what the notes claim.
  const lobby = await view(states.lobby),
    myTurn = await view(states.myTurn),
    waiting = await view(states.waiting),
    forced = await view(states.forced),
    result = await view(states.result);
  for (const room of [lobby, myTurn, waiting, forced, result]) {
    assert.equal(room.mode, "identity");
    assert.equal(room.playerCount, 5);
    assert.equal(room.turnSeconds, 0, "room has a response timer");
    assert.equal(room.deadline, null, "room has a deadline");
  }
  assert.equal(lobby.phase, "lobby");
  assert.equal(lobby.host, lobby.you);
  assert.equal(lobby.players.length, 3);
  assert.equal(myTurn.phase, "active");
  assert(isPlayable(myTurn), "myTurn has nothing to play");
  assert.equal(waiting.phase, "active");
  assert.equal(waiting.revision, myTurn.revision);
  assert.equal(actorOf(waiting), myTurn.you);
  assert.notEqual(waiting.you, myTurn.you);
  assert(self(waiting).alive);
  assert.equal(forced.phase, "active");
  assert(mustDodge(forced), "forced is not a Dodge prompt");
  assert.equal(result.phase, "finished");
  assert(result.game!.winner, "result has no winner");

  const me = (room: RoomView) => nameOf(room, room.you);
  return {
    ...states,
    notes: {
      lobby: `Phase lobby: host ${me(lobby)} waits with Ben and Cleo, 3 of 5 seats filled, nobody ready, no time limit.`,
      myTurn: `Phase active, play phase: it is ${me(myTurn)}'s turn, no prompt pending, with ${self(myTurn).handCount} cards in hand and at least one playable.`,
      waiting: `Phase active, same room as myTurn: ${me(waiting)} sees their own hand and waits for ${me(myTurn)} to play.`,
      forced: `Phase active, response prompt: ${me(forced)} must play a Dodge or take the hit from ${nameOf(forced, forced.game!.turn)}'s Slash; they hold a Dodge.`,
      result: `Phase finished: ${me(result)} sees the result, winning side "${result.game!.winner}", with all roles revealed.`,
    },
  };
};

// Local-only audit tooling: builds the ISLE rooms the UI audit photographs. Rooms are created over
// the real HTTP API, then fast-forwarded in the local D1 file with the real engine. Never deployed.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { seeded } from "../../src/lib/isle/board";
import { applyAction, handCount, type Game, type GameView } from "../../src/lib/isle/game";
import { chooseAction } from "../isle/simulation";
import type { Prepare, Viewer } from "./types";

const DB_PATH =
  ".wrangler/state/v3/d1/miniflare-D1DatabaseObject/faaf2b0445ab934c3aac48ddf0cdfade8f9bac050be98993748742cdd2cb05fb.sqlite";
const NAMES = ["Ada", "Ben", "Cleo"];
type Room = { code: string; cookies: Record<string, string> };

// The server accepts any 64-hex guest token, so choosing it here makes every request safe to retry.
const newCookie = () =>
  `isle_guest=${Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("hex")}`;

export const prepare: Prepare = async (origin) => {
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(origin).hostname), "Local origins only");
  assert.ok(existsSync(DB_PATH), "Migrated local DB required");

  async function request(cookie: string, path: string, body?: unknown): Promise<GameView> {
    for (let attempt = 1; ; attempt++) {
      const res = await fetch(origin + path, {
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: body ? JSON.stringify(body) : undefined,
      });
      const text = await res.text();
      if (res.ok) return JSON.parse(text).game;
      // "Your worker restarted mid-request", or the room API's own 503 while the database is busy.
      if (attempt === 6 || !(res.status === 503 || /worker restarted/i.test(text)))
        throw Error(`${path}: ${res.status} ${text.slice(0, 200)}`);
      await new Promise((done) => setTimeout(done, 1000));
    }
  }
  const post = (cookie: string, body: unknown) => request(cookie, "/api/game", body);
  const view = (v: Viewer) => request(v.cookie, `/api/game?code=${v.code}`);

  /** A 3-seat base game with the turn clock off; the first name is the host. */
  async function createRoom(names = NAMES): Promise<Room> {
    const cookies = Object.fromEntries(names.map((name) => [name, newCookie()]));
    const { code } = await post(cookies[names[0]], {
      operation: "create",
      name: names[0],
      capacity: 3,
      turnSeconds: 0,
      stepSeconds: 60,
    });
    for (const name of names.slice(1)) await post(cookies[name], { operation: "join", code, name });
    return { code, cookies };
  }

  async function act({ code, cookies }: Room, name: string, action: unknown) {
    const { revision } = await view({ code, cookie: cookies[name] });
    const requestId = crypto.randomUUID();
    await post(cookies[name], { operation: "action", code, revision, requestId, action });
  }

  async function startRoom() {
    const room = await createRoom();
    for (const name of NAMES.slice(1)) await act(room, name, { type: "ready", ready: true });
    await act(room, NAMES[0], { type: "start" });
    return room;
  }

  /** Plays the stored game on with the real engine until `done`, then saves it as one revision. */
  function fastForward({ code }: Room, done: (g: Game) => boolean): Game {
    const db = new DatabaseSync(DB_PATH);
    try {
      db.exec("PRAGMA busy_timeout = 5000");
      const row = db.prepare("SELECT state, revision FROM rooms WHERE code = ?").get(code) as {
        state: string;
        revision: number;
      };
      // A game can end without passing through the wanted moment, so try other dice.
      for (let seed = 1; seed <= 50; seed++) {
        const random = seeded(seed);
        let g = JSON.parse(row.state) as Game;
        for (let step = 0; step < 6000 && g.phase !== "finished" && !done(g); step++) {
          const { action, player } = chooseAction(g, random);
          g = applyAction(g, g.players[player].id, action, random);
        }
        if (!done(g)) continue;
        g.revision = row.revision + 1;
        const saved = db
          .prepare(
            "UPDATE rooms SET state = ?, revision = ?, updated_at = ? WHERE code = ? AND revision = ?",
          )
          .run(JSON.stringify(g), g.revision, Date.now(), code, row.revision);
        assert.equal(saved.changes, 1, `room ${code} changed while it was being fast-forwarded`);
        return g;
      }
      throw Error(`No seed reached the wanted state in room ${code}`);
    } finally {
      db.close();
    }
  }
  const viewer = ({ code, cookies }: Room, name: string): Viewer => ({
    code,
    cookie: cookies[name],
  });

  const lobbyRoom = await createRoom(NAMES.slice(0, 2));
  const lobby = viewer(lobbyRoom, NAMES[0]);

  // Some turns in, just after a roll, so the board, hand and build/trade controls are all in use.
  const turnRoom = await startRoom();
  const turn = fastForward(
    turnRoom,
    (g) => g.phase === "main" && g.turn >= 12 && handCount(g.players[g.current].hand) >= 4,
  );
  const actor = turn.players[turn.current].name;
  const waiter = turn.players[(turn.current + 1) % 3].name;
  const myTurn = viewer(turnRoom, actor);
  const waiting = viewer(turnRoom, waiter);

  const forcedRoom = await startRoom();
  const discard = fastForward(forcedRoom, (g) => g.phase === "discard");
  const [seat, owed] = Object.entries(discard.pendingDiscards)[0];
  const discarder = discard.players[+seat].name;
  const forced = viewer(forcedRoom, discarder);

  const resultRoom = await startRoom();
  const finished = fastForward(resultRoom, (g) => g.phase === "finished");
  const winner = finished.players[finished.winner!].name;
  // Seen by the host, because only the host is offered a rematch.
  const result = viewer(resultRoom, NAMES[0]);

  // Read every state back as its viewer: right phase, right seat, and nothing left to move by itself.
  async function check(v: Viewer, name: string, phase: string, claim: (g: GameView) => boolean) {
    const g = await view(v);
    assert.equal(g.phase, phase, `${name} in ${v.code}`);
    assert.equal(g.players[g.self].name, name);
    assert.ok(claim(g), `${name}'s ${phase} view in ${v.code} is not the claimed state`);
    assert.ok(!g.turnSeconds && !g.clock && !g.players.some((p) => p.bot), "Must have no timers");
    assert.equal((await view(v)).revision, g.revision, "Room must not change between reads");
  }
  await check(
    lobby,
    NAMES[0],
    "lobby",
    (g) => g.host === g.players[g.self].id && g.players.length === 2,
  );
  await check(myTurn, actor, "main", (g) => g.self === g.current);
  await check(waiting, waiter, "main", (g) => g.self !== g.current);
  await check(forced, discarder, "discard", (g) => g.pendingDiscards[g.self] === owed);
  await check(result, NAMES[0], "finished", (g) => g.host === g.players[g.self].id);

  return {
    lobby,
    myTurn,
    waiting,
    forced,
    result,
    notes: {
      lobby: `Waiting room for a 3-seat base game: Ada is the host, Ben has joined but is not ready, one seat is empty, and the turn clock is off.`,
      myTurn: `Turn ${turn.turn}, main phase: ${actor} has rolled ${turn.dice.join(" + ")} and can now build, trade or end the turn.`,
      waiting: `The same game and moment seen by ${waiter}, who waits for ${actor} to finish the turn.`,
      forced: `Discard phase after a 7 on ${discard.players[discard.current].name}'s turn: ${discarder} holds ${handCount(discard.players[+seat].hand)} cards and must discard ${owed}.`,
      result: `Finished game after ${finished.turn} turns: ${winner} has won. Seen by the host, ${NAMES[0]}, with the final scores and all hands revealed.`,
    },
  };
};

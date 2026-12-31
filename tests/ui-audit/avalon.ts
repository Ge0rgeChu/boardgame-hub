// Local-only UI audit tooling: plays ROUND TABLE rooms over the real HTTP API and leaves each one
// in a state worth photographing. Never point it at a live site.
import { randomBytes, randomUUID } from "node:crypto";
import { SIZES, ROLES, type Action, type View } from "../../src/lib/avalon/game";
import type { Prepare, Viewer } from "./types";

const NAMES = ["Ada", "Ben", "Cleo", "Dev", "Eli"];
type Reply = { status: number; game?: View; error?: string };
/** `cookies` is in joining order (host first) until the game starts, then in seat order. */
type Room = { origin: string; code: string; cookies: string[] };

function must(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(`avalon audit: ${message}`);
}

/** One API call. Retrying is safe: the server deduplicates joins and actions, and a lost create only leaves a spare room. */
async function call(origin: string, cookie: string, query: string, body?: object): Promise<Reply> {
  for (let attempt = 1; ; attempt++) {
    let text: string;
    try {
      const r = await fetch(`${origin}/api/avalon${query}`, {
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: body && JSON.stringify(body),
      });
      text = await r.text();
      if (r.status < 500) return { status: r.status, ...JSON.parse(text) };
    } catch (e) {
      text = String(e); // connection dropped, or a plain-text "Your worker restarted" page
    }
    must(attempt < 8, `request keeps failing: ${text.slice(0, 200)}`);
    await new Promise((done) => setTimeout(done, 1000));
  }
}

async function view(room: Room, seat: number): Promise<View> {
  const r = await call(room.origin, room.cookies[seat], `?code=${room.code}`);
  must(r.game, `cannot read ${room.code}: ${r.error}`);
  return r.game;
}

async function act(room: Room, seat: number, action: Action): Promise<View> {
  const requestId = randomUUID();
  let { revision } = await view(room, seat);
  for (let i = 0; i < 10; i++) {
    const body = { operation: "action", code: room.code, revision, requestId, action };
    const r = await call(room.origin, room.cookies[seat], "", body);
    if (r.status === 200 && r.game) return r.game;
    must(r.status === 409, `${action.type} refused: ${r.error}`);
    revision = (await view(room, seat)).revision;
  }
  throw Error(`avalon audit: ${action.type} kept conflicting`);
}

/** A five-seat room with `count` players in it. */
async function open(origin: string, count: number): Promise<Room> {
  const cookies = NAMES.slice(0, count).map(() => `isle_guest=${randomBytes(32).toString("hex")}`);
  const made = await call(origin, cookies[0], "", {
    operation: "create",
    capacity: 5,
    name: NAMES[0],
  });
  must(made.game, `create refused: ${made.error}`);
  const code = made.game.code;
  for (let i = 1; i < count; i++) {
    const r = await call(origin, cookies[i], "", { operation: "join", code, name: NAMES[i] });
    must(r.game, `join refused: ${r.error}`);
  }
  return { origin, code, cookies };
}

/** Everyone speaks in turn, which leaves the leader picking a team. */
async function speak(room: Room): Promise<View> {
  let g = await view(room, 0);
  while (g.phase === "team-discussion" && g.speech)
    g = await act(room, g.speech.order[g.speech.index], { type: "end-speech" });
  must(g.phase === "team", `expected team selection, got ${g.phase}`);
  return g;
}

/** A started game whose leader has to pick the first team. */
async function start(origin: string): Promise<Room> {
  const room = await open(origin, 5);
  for (let i = 1; i < 5; i++) await act(room, i, { type: "ready", ready: true });
  await act(room, 0, { type: "start" });
  // Starting shuffles the seats, so put the cookies in seat order.
  const bySeat: string[] = [];
  for (let i = 0; i < 5; i++) bySeat[(await view(room, i)).self] = room.cookies[i];
  room.cookies = bySeat;
  for (let seat = 0; seat < 5; seat++) await act(room, seat, { type: "ack" });
  await speak(room);
  return room;
}

/** The leader proposes a team of themselves and the next seats. */
async function propose(room: Room): Promise<View> {
  const g = await view(room, 0);
  const team = Array.from({ length: SIZES[5][g.quests.length] }, (_, i) => (g.leader + i) % 5);
  return act(room, g.leader, { type: "propose", team });
}

/** Three successful quests, then the assassin names a good player who is not Merlin. */
async function finish(room: Room) {
  for (let quest = 0; quest < 3; quest++) {
    if (quest) {
      await act(room, (await view(room, 0)).leader, { type: "continue" });
      await speak(room);
    }
    const { leader, team } = await propose(room);
    for (let seat = 0; seat < 5; seat++) await act(room, seat, { type: "vote", choice: true });
    await act(room, leader, { type: "continue" });
    for (const seat of team) await act(room, seat, { type: "quest", choice: true });
  }
  const views = await Promise.all(room.cookies.map((_, seat) => view(room, seat)));
  const assassin = views.findIndex((v) => v.role === "assassin");
  const target = views.findIndex((v) => v.role && v.role !== "merlin" && !ROLES[v.role].evil);
  await act(room, assassin, { type: "assassinate", target });
}

export const prepare: Prepare = async (origin) => {
  must(/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin), "local origins only");
  const [waitingRoom, teamRoom, voteRoom, doneRoom] = await Promise.all([
    open(origin, 3),
    start(origin),
    start(origin),
    start(origin),
  ]);
  const leader = (await view(teamRoom, 0)).leader;
  // Everyone but the seat before the leader votes, so the game is waiting for that vote only.
  const voter = ((await propose(voteRoom)).leader + 4) % 5;
  for (let seat = 0; seat < 5; seat++)
    if (seat !== voter)
      await act(voteRoom, seat, { type: "vote", choice: seat !== (voter + 2) % 5 });
  await finish(doneRoom);
  const host = (await view(doneRoom, 0)).players.findIndex((p) => p.name === NAMES[0]);

  /** Reads the room again as this player and checks it is what the notes claim. */
  const viewer = async (room: Room, seat: number, label: string, check: (g: View) => unknown) => {
    const g = await view(room, seat);
    must(check(g), `${label} is wrong: phase ${g.phase}, seat ${g.self}, leader ${g.leader}`);
    must(g.discussionSeconds === 0, `${label} has a speech timer`);
    return { code: room.code, cookie: room.cookies[seat] } satisfies Viewer;
  };
  return {
    lobby: await viewer(
      waitingRoom,
      0,
      "lobby",
      (g) => g.phase === "lobby" && g.players.length === 3 && g.host === g.players[g.self].id,
    ),
    myTurn: await viewer(
      teamRoom,
      leader,
      "myTurn",
      (g) => g.phase === "team" && g.self === g.leader,
    ),
    waiting: await viewer(
      teamRoom,
      (leader + 1) % 5,
      "waiting",
      (g) => g.phase === "team" && g.self !== g.leader,
    ),
    forced: await viewer(
      voteRoom,
      voter,
      "forced",
      (g) =>
        g.phase === "vote" &&
        g.ownChoice === null &&
        g.submitted.length === 4 &&
        !g.submitted.includes(g.self),
    ),
    result: await viewer(
      doneRoom,
      host,
      "result",
      (g) =>
        g.phase === "finished" &&
        g.winner === "good" &&
        g.quests.length === 3 &&
        g.revealed?.length === 5 &&
        g.host === g.players[g.self].id,
    ),
    notes: {
      lobby:
        "Phase lobby: the host (Ada) sees Ada, Ben and Cleo seated, two empty seats, the role settings, and cannot start yet.",
      myTurn:
        "Phase team, quest 1: the viewer is the leader and must pick 2 players for the quest; all opening speeches are done and there is no timer.",
      waiting:
        "Phase team, same room as myTurn: the viewer is not the leader and waits for the leader to pick the team.",
      forced:
        "Phase vote, quest 1: the viewer must cast the secret team vote (approve or reject); the other four have voted, so only this vote holds up the game.",
      result:
        "Phase finished: good wins after three successful quests and an assassination that missed Merlin; all roles are revealed, and the viewer is the host (Ada).",
    },
  };
};

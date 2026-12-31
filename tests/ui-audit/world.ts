// Local-only UI audit tooling: builds World Tour rooms in the states the audit photographs.
// New rooms always use the "balanced" rules. Only their "response" phase has a deadline, and no
// room returned here is in it. Nothing here may run against a deployed site.
import { randomBytes, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { SPACES } from "../../src/lib/world/data";
import { apply, type Action, type Game, type View } from "../../src/lib/world/game";
import type { Prepare, Viewer } from "./types";

const DB =
  ".wrangler/state/v3/d1/miniflare-D1DatabaseObject/faaf2b0445ab934c3aac48ddf0cdfade8f9bac050be98993748742cdd2cb05fb.sqlite";
const NAMES = ["Ada", "Ben", "Cleo"]; // Ada always hosts.
type Room = { code: string; cookies: Record<string, string> };

function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw Error(`World audit: ${why}`);
}

/** What a plain player does next. Works on the full game and on the acting player's own view. */
function decide(g: Game | View): { seat: number; action: Action } {
  const x = g.j!,
    seat = g.current,
    me = g.players[seat];
  if (g.phase === "response")
    return {
      seat: g.players.findIndex((_, i) => !x.passed.includes(i)),
      action: { type: "respond-pass" },
    };
  if (g.phase === "choice")
    return {
      seat: x.prompt!.player,
      action: { type: "choose", choice: x.prompt!.kind === "itinerary" ? "cash" : "keep" },
    };
  if (g.phase === "auction") {
    const a = g.auction!;
    return {
      seat: g.players.findIndex((_, i) => !a.passed.includes(i) && a.leader !== i),
      action: { type: "pass" },
    };
  }
  if (g.phase === "debt") {
    const { from, amount } = g.debts[0],
      mine = SPACES.filter((s) => g.deeds[s.id]?.owner === from),
      built = mine.find((s) => g.deeds[s.id].level > 0),
      free = mine.find((s) => !g.deeds[s.id].mortgaged && !g.deeds[s.id].level);
    if (g.players[from].cash >= amount) return { seat: from, action: { type: "pay" } };
    if (built) return { seat: from, action: { type: "sell-all", tile: built.id } };
    if (free) return { seat: from, action: { type: "mortgage", tile: free.id } };
    return { seat: from, action: { type: "bankrupt" } };
  }
  if (g.phase === "buy")
    return {
      seat,
      action: { type: me.cash >= SPACES[me.position].price! ? "buy" : "auction" },
    };
  if (g.phase === "card") return { seat, action: { type: "draw" } };
  if (g.phase === "discard") return { seat, action: { type: "discard", cards: me.cards.slice(6) } };
  if (g.phase === "roll") return { seat, action: { type: "roll" } };
  check(g.phase === "manage", `no move for phase ${g.phase}`);
  const tile = x.build?.tile,
    group = tile === undefined ? undefined : SPACES[tile].group;
  // Upgrade only with cash to spare, so nobody is broke within a few turns.
  if (tile !== undefined && group !== undefined && me.cash >= 500 && g.deeds[tile].level < 4)
    return { seat, action: { type: "build", tile } };
  return { seat, action: { type: "end" } };
}

export const prepare: Prepare = async (origin) => {
  check(/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin), "local origins only");

  // A request can be cut off while other audit scripts share the server. Repeats are safe:
  // actions carry a requestId, joins are idempotent and a repeated create only leaves a spare room.
  async function call(cookie: string, code: string, body?: object): Promise<View> {
    for (let attempt = 1; ; attempt++) {
      let failure: string;
      try {
        const r = await fetch(`${origin}/api/world${body ? "" : `?code=${code}`}`, {
          method: body ? "POST" : "GET",
          headers: { Cookie: cookie, "Content-Type": "application/json" },
          body: body && JSON.stringify(body),
        });
        const text = await r.text();
        if (r.ok) return JSON.parse(text).game;
        failure = `${r.status} ${text.slice(0, 300)}`;
        if (r.status < 500) attempt = 10;
      } catch (e) {
        failure = String(e);
      }
      check(attempt < 10, `request failed: ${failure}`);
      await new Promise((done) => setTimeout(done, 1000));
    }
  }
  const read = (room: Room, name = "Ada") => call(room.cookies[name], room.code);
  async function act(room: Room, name: string, action: Action) {
    const { revision } = await read(room, name);
    return call(room.cookies[name], room.code, {
      operation: "action",
      code: room.code,
      revision,
      requestId: randomUUID(),
      action,
    });
  }
  async function open(joined = NAMES.length): Promise<Room> {
    const cookies = Object.fromEntries(
      NAMES.map((n) => [n, `isle_guest=${randomBytes(32).toString("hex")}`]),
    );
    const { code } = await call(cookies.Ada, "", { operation: "create", name: "Ada", capacity: 3 });
    for (const name of NAMES.slice(1, joined))
      await call(cookies[name], code, { operation: "join", code, name });
    return { code, cookies };
  }
  async function start() {
    const room = await open();
    for (const name of NAMES) await act(room, name, { type: "ready" });
    await act(room, "Ada", { type: "start" });
    return room;
  }
  /** Plays over HTTP until `done`. Seats are shuffled at the start, so players go by name. */
  async function play(room: Room, done: (g: View) => boolean) {
    for (let g = await read(room), n = 0; !done(g); n++) {
      check(n < 200 && g.phase !== "finished", "the wanted position never came up");
      const actor = g.players[decide(g).seat].name;
      g = await act(room, actor, decide(await read(room, actor)).action);
    }
  }
  /** Plays the rest of a room's game with the real engine and saves it as one later revision. */
  function fastForward(room: Room) {
    const db = new DatabaseSync(DB);
    try {
      db.exec("PRAGMA busy_timeout = 5000");
      const row = db.prepare("SELECT state, revision FROM rooms WHERE code = ?").get(room.code);
      check(row, `room ${room.code} is not in the local database`);
      let g = JSON.parse(String(row.state)) as Game;
      for (let n = 0; g.phase !== "finished"; n++) {
        check(n < 20000, "the game did not finish");
        const { seat, action } = decide(g);
        g = apply(g, g.players[seat].id, action);
      }
      g.revision = Number(row.revision) + 1;
      const saved = db
        .prepare(
          "UPDATE rooms SET state = ?, revision = ?, updated_at = ? WHERE code = ? AND revision = ?",
        )
        .run(JSON.stringify(g), g.revision, Date.now(), room.code, Number(row.revision));
      check(Number(saved.changes) === 1, "the room changed while it was being finished");
    } finally {
      db.close();
    }
  }
  const viewer = (room: Room, name: string): Viewer => ({
    code: room.code,
    cookie: room.cookies[name],
  });
  /** Reads the room as this viewer really would and checks the claim about it. */
  async function verify(v: Viewer, what: string, claim: (g: View) => boolean) {
    const g = await call(v.cookie, v.code);
    check(g.phase !== "response" && !g.j!.deadline, `${what} has a running deadline`);
    check(claim(g), `${what} is not in the expected state (phase ${g.phase})`);
    return g;
  }

  const lobbyRoom = await open(2);

  // A few turns in, at the start of a normal turn: not in jail and not a bonus roll.
  const table = await start();
  await play(
    table,
    (g) => g.turn >= 8 && g.phase === "roll" && g.j!.initialRoll && !g.j!.prison[g.current],
  );
  const turn = await read(table),
    actor = turn.players[turn.current].name,
    waiter = turn.players[(turn.current + 1) % 3].name;

  // The lander sends the property to auction and the next seat bids 10, so the lander must answer.
  const sale = await start();
  await play(sale, (g) => g.turn >= 4 && g.phase === "buy");
  const landed = await read(sale),
    bidder = landed.players[landed.current].name,
    rival = landed.players[(landed.current + 1) % 3].name;
  await act(sale, bidder, { type: "auction" });
  await act(sale, rival, { type: "bid", bid: 10 });

  const over = await start();
  fastForward(over);
  const end = await read(over),
    winner = end.players[end.winner!].name;

  const states = {
    lobby: viewer(lobbyRoom, "Ada"),
    myTurn: viewer(table, actor),
    waiting: viewer(table, waiter),
    forced: viewer(sale, bidder),
    // Seen by the host, because only the host is offered a new game.
    result: viewer(over, "Ada"),
  };
  await verify(
    states.lobby,
    "lobby",
    (g) =>
      g.phase === "lobby" &&
      g.capacity === 3 &&
      g.players.length === 2 &&
      g.host === g.players[g.self].id,
  );
  await verify(states.myTurn, "myTurn", (g) => g.phase === "roll" && g.current === g.self);
  await verify(states.waiting, "waiting", (g) => g.phase === "roll" && g.current !== g.self);
  const auction = await verify(
    states.forced,
    "forced",
    (g) =>
      g.phase === "auction" &&
      g.auction!.bid === 10 &&
      g.auction!.leader !== g.self &&
      !g.auction!.passed.includes(g.self),
  );
  const final = await verify(
    states.result,
    "result",
    (g) => g.phase === "finished" && g.winner !== null && g.host === g.players[g.self].id,
  );
  const lot = SPACES[auction.auction!.tile],
    broke = final.players.find((p) => p.out)?.name,
    ending = broke ? `${broke} went bankrupt` : "the ten final rounds were played";
  return {
    ...states,
    notes: {
      lobby:
        "Phase lobby: Ada (host) waits in a 3-seat room with Ben; one seat is empty and nobody is ready.",
      myTurn: `Phase roll, turn ${turn.turn}: it is ${actor}'s own turn and the page should offer the dice roll.`,
      waiting: `Phase roll, turn ${turn.turn}, same room: ${waiter} is waiting for ${actor} to roll.`,
      forced: `Phase auction: ${bidder} must bid or drop out of the auction for space ${lot.id} (list price ${lot.price}); ${rival} leads with 10. No timer.`,
      result: `Phase finished, round ${final.j!.round}: ${winner} has won because ${ending}. Seen by the host, Ada.`,
    },
  };
};

import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync, realpathSync } from "node:fs";
import { resolve, sep } from "node:path";
import { fixture, give } from "../sanguosha/sanguosha-fixtures";
import { assertConservation } from "../../src/lib/sanguosha/engine";
import type { Room } from "../../src/lib/sanguosha/room";

const config = JSON.parse(readFileSync(process.argv[2], "utf8")) as {
  base: string;
  runId: string;
  code: string;
  hostName: string;
  seats: { id: string; name: string }[];
};
const origin = new URL(config.base);
assert(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname));
assert(
  origin.port &&
    origin.pathname === "/" &&
    !origin.username &&
    !origin.password &&
    !origin.search &&
    !origin.hash,
);
assert.match(config.runId, /^[a-f\d]{8}$/);
assert.match(config.code, /^S[A-Z0-9]{8}$/);
assert.equal(config.hostName, `Gate-${config.runId}-0`);
assert.equal(config.seats.length, 5);
assert.equal(new Set(config.seats.map((seat) => seat.id)).size, 5);
config.seats.forEach((seat, i) => assert.equal(seat.name, `Gate-${config.runId}-${i}`));

const stateRoot = realpathSync(resolve(".wrangler/state"));
assert(
  stateRoot.startsWith(realpathSync(resolve(".")) + sep),
  "Local D1 state must stay inside this checkout",
);
const files = readdirSync(stateRoot, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".sqlite"))
  .map((entry) => realpathSync(resolve(entry.parentPath, entry.name)));
const matches: string[] = [];
for (const file of files) {
  assert(file.startsWith(stateRoot + sep), "Local state path escaped");
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    if (db.prepare("SELECT 1 FROM rooms WHERE code=?").get(config.code)) matches.push(file);
  } catch {
    /* This local database does not contain the rooms table. */
  } finally {
    db.close();
  }
}
assert.equal(matches.length, 1, "Exact new test room must exist in one local D1 file");
const db = new DatabaseSync(matches[0]);
try {
  const row = db.prepare("SELECT state,revision FROM rooms WHERE code=?").get(config.code) as {
    state: string;
    revision: number;
  };
  const room = JSON.parse(row.state) as Room;
  assert.equal(room.code, config.code);
  assert.equal(room.kind, "sanguosha-room");
  assert.equal(room.version, 1);
  assert.equal(room.revision, row.revision);
  assert.equal(room.phase, "active");
  assert.equal(room.players.length, 5);
  const host = room.players.find((seat) => seat.id === room.host);
  assert(
    host && host.id === config.seats[0].id && host.name === config.hostName,
    "Only this run's newly created host may be prepared",
  );
  const ordered = config.seats.map((expected) => {
    const seat = room.players.find((seat) => seat.id === expected.id);
    assert(seat && seat.name === expected.name);
    return seat;
  });
  room.players = ordered;
  const game = fixture();
  const generals = ["sunquan", "zhaoyun", "huanggai", "guanyu", "machao"] as const;
  game.players.forEach((player, i) => {
    player.id = ordered[i].id;
    player.name = ordered[i].name;
    player.general = generals[i];
    player.sex = "male";
    ordered[i].general = player.general;
    ordered[i].role = player.role;
    ordered[i].ready = true;
    ordered[i].offers = [];
  });
  game.turn = ordered[0].id;
  for (const card of [
    "slash",
    "jink",
    "peach",
    "crossbow",
    "qinggang_sword",
    "spear",
    "blade",
    "halberd",
    "double_sword",
  ])
    give(game, ordered[0].id, card);
  for (const seat of ordered.slice(1)) {
    give(game, seat.id, "jink");
    give(game, seat.id, "slash");
  }
  assertConservation(game);
  room.game = game;
  room.turnSeconds = 0;
  room.deadline = null;
  room.receipts = [];
  room.revision++;
  const written = db
    .prepare("UPDATE rooms SET state=?,revision=? WHERE code=? AND revision=?")
    .run(JSON.stringify(room), room.revision, config.code, row.revision);
  assert.equal(written.changes, 1, "Concurrent room change; fixture CAS rejected");
  console.log(
    JSON.stringify({
      code: config.code,
      fixture: "conserved local browser gate",
      revision: room.revision,
    }),
  );
} finally {
  db.close();
}

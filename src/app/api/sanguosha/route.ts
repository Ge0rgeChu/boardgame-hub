import { COOKIE_PATH } from "@/lib/base-path";
import { database } from "@/lib/storage";
import { uniformIndex } from "@/lib/random";
import {
  newSeat,
  createRoom,
  joinRoom,
  applyRoom,
  projectRoom,
  settingsFor,
  type Room,
} from "@/lib/sanguosha/room";
import { sgs, type SgsKey } from "@/lib/sanguosha/messages";
import { common, type CommonKey } from "@/lib/i18n/common";
import { MessageError, lookup } from "@/lib/i18n/core";

export const dynamic = "force-dynamic";
const codePattern = /^S[A-HJ-NP-Z2-9]{8}$/;
const normalize = (s: unknown) =>
  typeof s === "string" ? s.trim().toUpperCase().replace(/\s|-/g, "") : "";
const cookieToken = (req: Request) =>
  /(?:^|;\s*)isle_guest=([a-f0-9]{64})(?:;|$)/.exec(req.headers.get("cookie") || "")?.[1];
async function keyOf(token: string) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
function json(value: unknown, status = 200, cookie?: string) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...(cookie ? { "Set-Cookie": cookie } : {}),
    },
  });
}
// Errors keep the Chinese `error` text older pages show, plus a `code` that newer pages translate.
function fail(key: CommonKey | SgsKey, status: number, extra?: Record<string, unknown>) {
  return json({ error: lookup([sgs, common], "zh", key), code: key, ...extra }, status);
}
/** A rule error from the room or engine: its Chinese text, key and params. */
function rejected(e: unknown, fallback: CommonKey | SgsKey) {
  if (e instanceof MessageError)
    return json({ error: e.message, code: e.key, ...(e.params ? { params: e.params } : {}) }, 400);
  return e instanceof Error ? json({ error: e.message }, 400) : fail(fallback, 400);
}
type Row = { state: string; revision: number };
function decode(row: Row) {
  const room = JSON.parse(row.state) as Room;
  if (
    room.kind !== "sanguosha-room" ||
    ![1, 2].includes(room.version) ||
    room.revision !== row.revision
  )
    throw new Error("Unsupported room state");
  return room;
}
export async function GET(req: Request) {
  try {
    const url = new URL(req.url),
      code = normalize(url.searchParams.get("code"));
    if (!codePattern.test(code)) return fail("sgs.api.code", 400);
    const token = cookieToken(req);
    if (!token) return fail("api.joinFirst", 401);
    const key = await keyOf(token),
      row = await database()
        .prepare("SELECT state, revision FROM rooms WHERE code = ?")
        .bind(code)
        .first<Row>();
    if (!row) return fail("sgs.api.notFound", 404);
    const room = decode(row),
      p = room.players.find((p) => p.key === key);
    if (!p) return fail("api.joinFirst", 401);
    if (url.searchParams.get("since") === String(room.revision))
      return new Response(null, {
        status: 204,
        headers: { "Cache-Control": "no-store" },
      });
    return json({ room: projectRoom(room, p.id) });
  } catch {
    return fail("sgs.api.unavailable", 503);
  }
}
export async function POST(req: Request) {
  try {
    const origin = req.headers.get("origin");
    if (
      (origin && origin !== new URL(req.url).origin) ||
      req.headers.get("sec-fetch-site") === "cross-site"
    )
      return fail("api.badOrigin", 403);
    if (!req.headers.get("content-type")?.includes("application/json"))
      return fail("api.badFormat", 415);
    const raw = await req.text();
    if (raw.length > 5000) return fail("api.tooLarge", 413);
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return fail("api.badFormat", 400);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) return fail("api.badFormat", 400);
    let token = cookieToken(req),
      cookie: string | undefined;
    if (!token) {
      if (!["create", "join"].includes(body.operation)) return fail("api.joinFirst", 401);
      token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
      cookie = `isle_guest=${token}; HttpOnly; SameSite=Lax; Path=${COOKIE_PATH}; Max-Age=31536000${new URL(req.url).protocol === "https:" ? "; Secure" : ""}`;
    }
    const key = await keyOf(token),
      db = database();
    if (body.operation === "create") {
      let host, settings;
      try {
        host = newSeat(key, body.name);
        settings = settingsFor({
          mode: body.mode,
          playerCount: body.playerCount,
          dualRenegade: body.dualRenegade,
        });
      } catch (e) {
        return rejected(e, "sgs.api.badSettings");
      }
      const count = await db
        .prepare("SELECT COUNT(*) AS n FROM rooms WHERE creator = ? AND updated_at > ?")
        .bind(key, Date.now() - 86400000)
        .first<{ n: number }>();
      if (count && count.n >= 20) return fail("sgs.api.tooManyRooms", 429);
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      for (let i = 0; i < 4; i++) {
        const code =
            "S" + Array.from({ length: 8 }, () => alphabet[uniformIndex(alphabet.length)]).join(""),
          room = createRoom(code, host, settings);
        const result = await db
          .prepare(
            "INSERT OR IGNORE INTO rooms (code,state,revision,updated_at,creator) VALUES (?,?,?,?,?)",
          )
          .bind(code, JSON.stringify(room), 0, Date.now(), key)
          .run();
        if (result.meta.changes) return json({ room: projectRoom(room, host.id) }, 200, cookie);
      }
      return fail("sgs.api.createFailed", 503);
    }
    const code = normalize(body.code);
    if (!codePattern.test(code)) return fail("sgs.api.code", 400);
    for (let attempt = 0; attempt < 12; attempt++) {
      const row = await db
        .prepare("SELECT state, revision FROM rooms WHERE code = ?")
        .bind(code)
        .first<Row>();
      if (!row) return fail("sgs.api.notFound", 404);
      const room = decode(row);
      let p = room.players.find((p) => p.key === key),
        next: Room;
      if (body.operation === "join") {
        if (p) return json({ room: projectRoom(room, p.id) }, 200, cookie);
        try {
          p = newSeat(key, body.name);
          next = joinRoom(room, p);
        } catch (e) {
          return rejected(e, "sgs.api.joinFailed");
        }
      } else if (body.operation === "action") {
        if (!p) return fail("api.joinFirst", 401);
        if (typeof body.requestId !== "string" || !/^[a-zA-Z0-9_-]{10,80}$/.test(body.requestId))
          return fail("sgs.room.requestId", 400);
        if (room.receipts.some((r) => r.actor === p!.id && r.id === body.requestId))
          return json({ room: projectRoom(room, p.id) }, 200, cookie);
        if (body.revision !== room.revision)
          return fail("sgs.api.stale", 409, { room: projectRoom(room, p.id) });
        try {
          next = applyRoom(room, p.id, body.action, {
            revision: body.revision,
            requestId: body.requestId,
          });
        } catch (e) {
          return rejected(e, "api.invalidAction");
        }
      } else return fail("sgs.room.unknownAction", 400);
      const result = await db
        .prepare(
          "UPDATE rooms SET state = ?, revision = ?, updated_at = ? WHERE code = ? AND revision = ?",
        )
        .bind(JSON.stringify(next), next.revision, Date.now(), code, row.revision)
        .run();
      if (result.meta.changes)
        return json(
          next.players.some((s) => s.id === p!.id)
            ? { room: projectRoom(next, p.id) }
            : { left: true },
          200,
          cookie,
        );
    }
    return fail("sgs.api.busy", 409);
  } catch {
    return fail("sgs.api.unavailable", 503);
  }
}

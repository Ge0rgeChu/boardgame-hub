import { COOKIE_PATH } from "@/lib/base-path";
import { initSeafarers } from "@/lib/isle/seafarers";
import { isSeaScenario } from "@/lib/isle/seafarers-maps";
import { secureRandom } from "@/lib/random";
import { advanceRoom, applyRoomAction, expireRoom } from "@/lib/isle/bots";
import { validClockSettings } from "@/lib/isle/clock-settings";
import { randomIndex } from "@/lib/random";
import { database } from "@/lib/storage";
import {
  createGame,
  createPlayer,
  projectGame,
  addLog,
  type Game,
  type Action,
} from "@/lib/isle/game";
import { MessageError, lookup } from "@/lib/i18n/core";
import { common, type CommonKey } from "@/lib/i18n/common";
import { isle, type IsleKey } from "@/lib/isle/messages";
export const dynamic = "force-dynamic";
type Row = { state: string; revision: number };
const codePattern = /^[A-HJ-NP-Z2-9]{8}$/;
function json(data: unknown, status = 200, cookie?: string) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (cookie) headers["Set-Cookie"] = cookie;
  return new Response(JSON.stringify(data), { status, headers });
}
// Errors keep the Chinese `error` text older pages show, plus a `code` that newer pages translate.
function fail(key: CommonKey | IsleKey, status: number, extra?: Record<string, unknown>) {
  return json({ error: lookup([isle, common], "zh", key), code: key, ...extra }, status);
}
function guestCookie(req: Request) {
  return /(?:^|;\s*)isle_guest=([a-f0-9]{64})(?:;|$)/.exec(req.headers.get("cookie") || "")?.[1];
}
async function keyOf(token: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
const normalize = (s: unknown) =>
  typeof s === "string" ? s.trim().toUpperCase().replace(/\s|-/g, "") : "";
async function commitGame(code: string, next: Game, revision: number) {
  next.revision = revision + 1;
  const result = await database()
    .prepare(
      "UPDATE rooms SET state = ?, revision = ?, updated_at = ? WHERE code = ? AND revision = ?",
    )
    .bind(JSON.stringify(next), next.revision, Date.now(), code, revision)
    .run();
  return !!result.meta.changes;
}
export async function GET(req: Request) {
  try {
    const u = new URL(req.url),
      code = normalize(u.searchParams.get("code"));
    if (!codePattern.test(code)) return fail("isle.api.code", 400);
    const token = guestCookie(req);
    if (!token) return fail("api.joinWithName", 401);
    const key = await keyOf(token);
    for (let attempt = 0; attempt < 8; attempt++) {
      const row = await database()
        .prepare("SELECT state, revision FROM rooms WHERE code = ?")
        .bind(code)
        .first<Row>();
      if (!row) return fail("api.notFoundCheckCode", 404);
      let g = JSON.parse(row.state) as Game;
      const p = g.players.find((p) => p.key === key);
      if (!p) return fail("isle.api.notJoined", 401);
      // One step per read: a due AI move, or an expired clock. The revision check below
      // lets only one of several simultaneous readers apply it.
      const next = advanceRoom(g);
      if (next !== g) {
        if (!(await commitGame(code, next, row.revision))) continue;
        g = next;
      }
      if (u.searchParams.get("since") === String(g.revision))
        return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
      return json({ game: projectGame(g, p.id) });
    }
    return fail("api.syncingRetry", 409);
  } catch (e) {
    console.error("Room read failed", e instanceof Error ? e.message : "unknown");
    return fail("api.readFailed", 503);
  }
}
export async function POST(req: Request) {
  try {
    const origin = req.headers.get("origin");
    if (origin && origin !== new URL(req.url).origin) return fail("api.badOrigin", 403);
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
    if (!body || typeof body !== "object") return fail("api.badFormat", 400);
    let token = guestCookie(req),
      cookie: string | undefined;
    if (!token) {
      if (!["create", "join"].includes(body.operation)) return fail("api.rejoin", 401);
      const bytes = new Uint8Array(32);
      crypto.getRandomValues(bytes);
      token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      cookie = `isle_guest=${token}; HttpOnly; SameSite=Lax; Path=${COOKIE_PATH}; Max-Age=31536000${new URL(req.url).protocol === "https:" ? "; Secure" : ""}`;
    }
    const key = await keyOf(token),
      db = database();
    if (body.operation === "create") {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (!name || name.length > 16) return fail("api.nameLength", 400);
      if (![2, 3, 4, 5, 6].includes(body.capacity)) return fail("isle.api.capacity", 400);
      if (body.scenario !== undefined && !isSeaScenario(body.scenario))
        return fail("isle.api.scenario", 400);
      // The two-player variant is base Catan only.
      if (body.capacity === 2 && body.scenario !== undefined) return fail("isle.api.duoBase", 400);
      const turnSeconds = body.turnSeconds ?? 120,
        stepSeconds = body.stepSeconds ?? 60;
      if (!validClockSettings(turnSeconds, stepSeconds)) return fail("isle.api.clock", 400);
      const count = await db
        .prepare("SELECT COUNT(*) AS n FROM rooms WHERE creator = ? AND updated_at > ?")
        .bind(key, Date.now() - 86400000)
        .first<{ n: number }>();
      if (count && count.n >= 20) return fail("api.tooManyRooms", 429);
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      for (let n = 0; n < 4; n++) {
        const code = Array.from({ length: 8 }, () => alphabet[randomIndex(alphabet.length)]).join(
            "",
          ),
          host = createPlayer(key, name),
          g = createGame(code, host, body.capacity);
        if (body.scenario) initSeafarers(g, body.scenario, body.capacity, secureRandom);
        g.turnSeconds = turnSeconds;
        g.stepSeconds = stepSeconds;
        const r = await db
          .prepare(
            "INSERT OR IGNORE INTO rooms (code,state,revision,updated_at,creator) VALUES (?,?,?,?,?)",
          )
          .bind(code, JSON.stringify(g), 0, Date.now(), key)
          .run();
        if (r.meta.changes) return json({ game: projectGame(g, host.id) }, 200, cookie);
      }
      return fail("api.createFailed", 503);
    }
    const code = normalize(body.code);
    if (!codePattern.test(code)) return fail("isle.api.code", 400);
    for (let attempt = 0; attempt < 8; attempt++) {
      const row = await db
        .prepare("SELECT state, revision FROM rooms WHERE code = ?")
        .bind(code)
        .first<Row>();
      if (!row) return fail("api.notFoundCheckCode", 404);
      const g = JSON.parse(row.state) as Game;
      let player = g.players.find((p) => p.key === key),
        next: Game;
      if (player) {
        const expired = expireRoom(g);
        if (expired !== g) {
          if (!(await commitGame(code, expired, row.revision))) continue;
          const duplicate = g.receipts.some(
            (r) => r.id === body.requestId && r.actor === player!.id,
          );
          return json(
            {
              game: projectGame(expired, player.id),
              ...(body.operation === "action" && !duplicate
                ? { error: isle.zh["isle.api.timedOut"], code: "isle.api.timedOut" }
                : {}),
            },
            body.operation === "join" || duplicate ? 200 : 409,
            cookie,
          );
        }
      }
      if (body.operation === "join") {
        if (player) return json({ game: projectGame(g, player.id) }, 200, cookie);
        if (g.phase !== "lobby") return fail("api.started", 409);
        if (g.players.length >= g.capacity) return fail("api.full", 409);
        const name = typeof body.name === "string" ? body.name.trim() : "";
        if (!name || name.length > 16) return fail("api.nameLength", 400);
        if (g.players.some((p) => p.name === name)) return fail("api.nameTaken", 400);
        const color = [0, 1, 2, 3, 4, 5].find((c) => !g.players.some((p) => p.color === c))!;
        player = createPlayer(key, name, color);
        next = structuredClone(g);
        next.players.push(player);
        addLog(next, "isle.log.joined", { name });
      } else if (body.operation === "action") {
        if (!player) return fail("api.joinFirst", 401);
        if (typeof body.requestId !== "string" || !/^[a-zA-Z0-9-]{10,80}$/.test(body.requestId))
          return fail("api.badRequestId", 400);
        if (g.receipts.some((r) => r.id === body.requestId && r.actor === player!.id))
          return json({ game: projectGame(g, player.id) }, 200, cookie);
        if (body.revision !== g.revision)
          return fail("api.stale", 409, { game: projectGame(g, player.id) });
        if (body.action?.type === "chat") {
          const last = g.chat.filter((c) => c.name === player!.name).at(-1);
          if (last && Date.now() - last.time < 1000) return fail("isle.api.chatTooFast", 429);
        }
        try {
          next = applyRoomAction(g, player.id, body.action as Action);
        } catch (e) {
          if (e instanceof MessageError)
            return json({ error: e.message, code: e.key, params: e.params }, 400);
          return e instanceof Error
            ? json({ error: e.message }, 400)
            : fail("api.invalidAction", 400);
        }
        next.receipts = [...next.receipts, { id: body.requestId, actor: player.id }].slice(-256);
      } else return fail("api.badOperation", 400);
      next.revision = row.revision + 1;
      const result = await db
        .prepare(
          "UPDATE rooms SET state = ?, revision = ?, updated_at = ? WHERE code = ? AND revision = ?",
        )
        .bind(JSON.stringify(next), next.revision, Date.now(), code, row.revision)
        .run();
      if (result.meta.changes) {
        if (!next.players.some((p) => p.id === player!.id))
          return json({ left: true }, 200, cookie);
        return json({ game: projectGame(next, player.id) }, 200, cookie);
      }
    }
    return fail("api.syncingRetry", 409);
  } catch (e) {
    console.error("Room write failed", e instanceof Error ? e.message : "unknown");
    return fail("api.writeFailed", 503);
  }
}

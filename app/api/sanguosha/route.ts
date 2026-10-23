import { database } from "@/lib/storage";
import { uniformIndex } from "@/lib/random";
import {
  newSeat,
  createRoom,
  joinRoom,
  applyRoom,
  projectRoom,
  type Room,
} from "@/lib/sanguosha/room";

export const dynamic = "force-dynamic";
const codePattern = /^S[A-HJ-NP-Z2-9]{8}$/;
const normalize = (s: unknown) =>
  typeof s === "string" ? s.trim().toUpperCase().replace(/\s|-/g, "") : "";
const cookieToken = (req: Request) =>
  /(?:^|;\s*)isle_guest=([a-f0-9]{64})(?:;|$)/.exec(
    req.headers.get("cookie") || "",
  )?.[1];
async function keyOf(token: string) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
    ),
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
type Row = { state: string; revision: number };
function decode(row: Row) {
  const room = JSON.parse(row.state) as Room;
  if (
    room.kind !== "sanguosha-room" ||
    room.version !== 1 ||
    room.revision !== row.revision
  )
    throw new Error("Unsupported room state");
  return room;
}
export async function GET(req: Request) {
  try {
    const url = new URL(req.url),
      code = normalize(url.searchParams.get("code"));
    if (!codePattern.test(code))
      return json({ error: "请输入 S 开头的 9 位房间码。" }, 400);
    const token = cookieToken(req);
    if (!token) return json({ error: "请先加入房间。" }, 401);
    const key = await keyOf(token),
      row = await database()
        .prepare("SELECT state, revision FROM rooms WHERE code = ?")
        .bind(code)
        .first<Row>();
    if (!row) return json({ error: "房间不存在。" }, 404);
    const room = decode(row),
      p = room.players.find((p) => p.key === key);
    if (!p) return json({ error: "请先加入房间。" }, 401);
    if (url.searchParams.get("since") === String(room.revision))
      return new Response(null, {
        status: 204,
        headers: { "Cache-Control": "no-store" },
      });
    return json({ room: projectRoom(room, p.id) });
  } catch {
    return json({ error: "暂时无法连接，棋桌保存在服务器。" }, 503);
  }
}
export async function POST(req: Request) {
  try {
    const origin = req.headers.get("origin");
    if (
      (origin && origin !== new URL(req.url).origin) ||
      req.headers.get("sec-fetch-site") === "cross-site"
    )
      return json({ error: "请求来源无效。" }, 403);
    if (!req.headers.get("content-type")?.includes("application/json"))
      return json({ error: "请求格式无效。" }, 415);
    const raw = await req.text();
    if (raw.length > 5000) return json({ error: "请求过大。" }, 413);
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return json({ error: "请求格式无效。" }, 400);
    }
    if (!body || typeof body !== "object" || Array.isArray(body))
      return json({ error: "请求格式无效。" }, 400);
    let token = cookieToken(req),
      cookie: string | undefined;
    if (!token) {
      if (!["create", "join"].includes(body.operation))
        return json({ error: "请先加入房间。" }, 401);
      token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
      cookie = `isle_guest=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${new URL(req.url).protocol === "https:" ? "; Secure" : ""}`;
    }
    const key = await keyOf(token),
      db = database();
    if (body.operation === "create") {
      let host;
      try {
        host = newSeat(key, body.name);
      } catch {
        return json({ error: "昵称请输入 1–16 个字。" }, 400);
      }
      const count = await db
        .prepare(
          "SELECT COUNT(*) AS n FROM rooms WHERE creator = ? AND updated_at > ?",
        )
        .bind(key, Date.now() - 86400000)
        .first<{ n: number }>();
      if (count && count.n >= 20)
        return json({ error: "今天创建的房间较多，请回到已有房间。" }, 429);
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      for (let i = 0; i < 4; i++) {
        const code =
            "S" +
            Array.from(
              { length: 8 },
              () => alphabet[uniformIndex(alphabet.length)],
            ).join(""),
          room = createRoom(code, host);
        const result = await db
          .prepare(
            "INSERT OR IGNORE INTO rooms (code,state,revision,updated_at,creator) VALUES (?,?,?,?,?)",
          )
          .bind(code, JSON.stringify(room), 0, Date.now(), key)
          .run();
        if (result.meta.changes)
          return json({ room: projectRoom(room, host.id) }, 200, cookie);
      }
      return json({ error: "创建失败，请重试。" }, 503);
    }
    const code = normalize(body.code);
    if (!codePattern.test(code))
      return json({ error: "请输入 S 开头的 9 位房间码。" }, 400);
    for (let attempt = 0; attempt < 12; attempt++) {
      const row = await db
        .prepare("SELECT state, revision FROM rooms WHERE code = ?")
        .bind(code)
        .first<Row>();
      if (!row) return json({ error: "房间不存在。" }, 404);
      const room = decode(row);
      let p = room.players.find((p) => p.key === key),
        next: Room;
      if (body.operation === "join") {
        if (p) return json({ room: projectRoom(room, p.id) }, 200, cookie);
        try {
          p = newSeat(key, body.name);
          next = joinRoom(room, p);
        } catch (e) {
          return json(
            { error: e instanceof Error ? e.message : "无法加入。" },
            400,
          );
        }
      } else if (body.operation === "action") {
        if (!p) return json({ error: "请先加入房间。" }, 401);
        if (
          typeof body.requestId !== "string" ||
          !/^[a-zA-Z0-9_-]{10,80}$/.test(body.requestId)
        )
          return json({ error: "请求编号无效。" }, 400);
        if (
          room.receipts.some(
            (r) => r.actor === p!.id && r.id === body.requestId,
          )
        )
          return json({ room: projectRoom(room, p.id) }, 200, cookie);
        if (body.revision !== room.revision)
          return json(
            {
              error: "棋桌已更新，请重新确认操作。",
              room: projectRoom(room, p.id),
            },
            409,
          );
        try {
          next = applyRoom(room, p.id, body.action, {
            revision: body.revision,
            requestId: body.requestId,
          });
        } catch (e) {
          return json(
            { error: e instanceof Error ? e.message : "操作无效。" },
            400,
          );
        }
      } else return json({ error: "未知操作。" }, 400);
      const result = await db
        .prepare(
          "UPDATE rooms SET state = ?, revision = ?, updated_at = ? WHERE code = ? AND revision = ?",
        )
        .bind(
          JSON.stringify(next),
          next.revision,
          Date.now(),
          code,
          row.revision,
        )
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
    return json({ error: "多人同时操作，请同步后重试。" }, 409);
  } catch {
    return json({ error: "暂时无法连接，棋桌保存在服务器。" }, 503);
  }
}

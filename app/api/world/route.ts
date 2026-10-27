import { database } from "@/lib/storage";
import {
  apply as applyAction,
  createBalanced as createGame,
  player as createPlayer,
  project as projectGame,
  random as secureRandom,
  type Game,
  type Action,
} from "@/lib/world/game";
import { tickJail } from "@/lib/world/jail";
const addLog = (g: Game, text: string) => {
  g.log = [...g.log, text].slice(-70);
};
export const dynamic = "force-dynamic";
type Row = { state: string; revision: number };
const codePattern = /^W[A-HJ-NP-Z2-9]{8}$/;
function json(data: unknown, status = 200, cookie?: string) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (cookie) headers["Set-Cookie"] = cookie;
  return new Response(JSON.stringify(data), { status, headers });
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
export async function GET(req: Request) {
  try {
    const u = new URL(req.url),
      code = normalize(u.searchParams.get("code"));
    if (!codePattern.test(code)) return json({ error: "请输入 W 开头的 9 位房间码。" }, 400);
    const token = guestCookie(req);
    if (!token) return json({ error: "先用昵称加入这个房间。" }, 401);
    const key = await keyOf(token),
      db = database();
    for (let attempt = 0; attempt < 6; attempt++) {
      const row = await db
        .prepare("SELECT state, revision FROM rooms WHERE code = ?")
        .bind(code)
        .first<Row>();
      if (!row) return json({ error: "没有找到这个房间。" }, 404);
      let g = JSON.parse(row.state) as Game;
      const p = g.players.find((p) => p.key === key);
      if (!p) return json({ error: "你还未加入，或已离开房间。" }, 401);
      const next = tickJail(g);
      if (next) {
        next.revision = row.revision + 1;
        const r = await db
          .prepare(
            "UPDATE rooms SET state = ?, revision = ?, updated_at = ? WHERE code = ? AND revision = ?",
          )
          .bind(JSON.stringify(next), next.revision, Date.now(), code, row.revision)
          .run();
        if (!r.meta.changes) continue;
        g = next;
      }
      if (u.searchParams.get("since") === String(g.revision))
        return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
      return json({ game: projectGame(g, p.id) });
    }
    return json({ error: "棋桌正在同步。" }, 409);
  } catch (e) {
    console.error("Room read failed", e instanceof Error ? e.message : "unknown");
    return json({ error: "暂时连不上棋桌，正在等待恢复。" }, 503);
  }
}
export async function POST(req: Request) {
  try {
    const origin = req.headers.get("origin");
    if (origin && origin !== new URL(req.url).origin) return json({ error: "请求来源无效。" }, 403);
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
    if (!body || typeof body !== "object") return json({ error: "请求格式无效。" }, 400);
    let token = guestCookie(req),
      cookie: string | undefined;
    if (!token) {
      if (!["create", "join"].includes(body.operation))
        return json({ error: "请重新加入房间。" }, 401);
      const bytes = new Uint8Array(32);
      crypto.getRandomValues(bytes);
      token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      cookie = `isle_guest=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${new URL(req.url).protocol === "https:" ? "; Secure" : ""}`;
    }
    const key = await keyOf(token),
      db = database();
    if (body.operation === "create") {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (!name || name.length > 16) return json({ error: "昵称请输入 1–16 个字。" }, 400);
      if (!Number.isInteger(body.capacity) || body.capacity < 2 || body.capacity > 6)
        return json({ error: "请选择 2–6 人房间。" }, 400);
      const count = await db
        .prepare("SELECT COUNT(*) AS n FROM rooms WHERE creator = ? AND updated_at > ?")
        .bind(key, Date.now() - 86400000)
        .first<{ n: number }>();
      if (count && count.n >= 20)
        return json({ error: "今天创建的房间较多，请先回到已有房间。" }, 429);
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      for (let n = 0; n < 4; n++) {
        const code =
            "W" +
            Array.from(
              { length: 8 },
              () => alphabet[Math.floor(secureRandom() * alphabet.length)],
            ).join(""),
          host = createPlayer(key, name),
          g = createGame(code, host, body.capacity);
        const r = await db
          .prepare(
            "INSERT OR IGNORE INTO rooms (code,state,revision,updated_at,creator) VALUES (?,?,?,?,?)",
          )
          .bind(code, JSON.stringify(g), 0, Date.now(), key)
          .run();
        if (r.meta.changes) return json({ game: projectGame(g, host.id) }, 200, cookie);
      }
      return json({ error: "建房暂时失败，请重试。" }, 503);
    }
    const code = normalize(body.code);
    if (!codePattern.test(code)) return json({ error: "请输入 W 开头的 9 位房间码。" }, 400);
    for (let attempt = 0; attempt < 4; attempt++) {
      const row = await db
        .prepare("SELECT state, revision FROM rooms WHERE code = ?")
        .bind(code)
        .first<Row>();
      if (!row) return json({ error: "没有找到这个房间，请检查房间码。" }, 404);
      const g = JSON.parse(row.state) as Game;
      let player = g.players.find((p) => p.key === key),
        next: Game;
      if (body.operation === "join") {
        if (player) return json({ game: projectGame(g, player.id) }, 200, cookie);
        if (g.phase !== "lobby")
          return json({ error: "这局已开始，只有原来的玩家可以重连。" }, 409);
        if (g.players.length >= g.capacity) return json({ error: "房间已满。" }, 409);
        const name = typeof body.name === "string" ? body.name.trim() : "";
        if (!name || name.length > 16) return json({ error: "昵称请输入 1–16 个字。" }, 400);
        if (g.players.some((p) => p.name === name))
          return json({ error: "房间里已有这个昵称，请换一个。" }, 400);
        const color = [0, 1, 2, 3, 4, 5].find((c) => !g.players.some((p) => p.color === c))!;
        player = createPlayer(key, name, color);
        player.token = [0, 1, 2, 3, 4, 5].find((t) => !g.players.some((p) => p.token === t))!;
        next = structuredClone(g);
        if (!next.players.length) next.host = player.id;
        next.players.push(player);
        addLog(next, `${name} 加入世界巡游。`);
      } else if (body.operation === "action") {
        if (!player) return json({ error: "请先加入房间。" }, 401);
        if (typeof body.requestId !== "string" || !/^[a-zA-Z0-9-]{10,80}$/.test(body.requestId))
          return json({ error: "操作编号无效。" }, 400);
        if (g.receipts.some((r) => r.id === body.requestId && r.actor === player!.id))
          return json({ game: projectGame(g, player.id) }, 200, cookie);
        const expired = tickJail(g);
        if (expired) {
          expired.revision = row.revision + 1;
          const r = await db
            .prepare(
              "UPDATE rooms SET state = ?, revision = ?, updated_at = ? WHERE code = ? AND revision = ?",
            )
            .bind(JSON.stringify(expired), expired.revision, Date.now(), code, row.revision)
            .run();
          if (!r.meta.changes) continue;
          return json(
            {
              error: "响应时间已结束，请根据最新棋桌继续。",
              game: projectGame(expired, player.id),
            },
            409,
          );
        }
        if (body.revision !== g.revision)
          return json(
            { error: "棋桌刚有新变化，请根据最新棋盘再操作。", game: projectGame(g, player.id) },
            409,
          );
        if (body.action?.type === "chat") {
          const last = g.chat.filter((c) => c.name === player!.name).at(-1);
          if (last && Date.now() - last.time < 1000)
            return json({ error: "消息发送太快，请稍等。" }, 429);
        }
        try {
          next = applyAction(g, player.id, body.action as Action);
        } catch (e) {
          return json({ error: e instanceof Error ? e.message : "操作无效。" }, 400);
        }
        next.receipts = [...next.receipts, { id: body.requestId, actor: player.id }].slice(-256);
      } else return json({ error: "操作类型无效。" }, 400);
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
    return json({ error: "棋桌正在同步，请稍后重试。" }, 409);
  } catch (e) {
    console.error("Room write failed", e instanceof Error ? e.message : "unknown");
    return json({ error: "游戏服务暂时不可用，你的对局仍保存在服务器。请稍后重试。" }, 503);
  }
}

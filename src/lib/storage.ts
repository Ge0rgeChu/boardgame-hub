import { env } from "cloudflare:workers";
export function database(): D1Database {
  const db = (env as unknown as { DB?: D1Database }).DB;
  if (!db) throw new Error("游戏服务暂时不可用，请稍后再试。");
  return db;
}

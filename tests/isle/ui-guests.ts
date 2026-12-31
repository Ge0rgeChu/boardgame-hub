import { legalRoads, legalSettlements, type GameView } from "../../src/lib/isle/game";
const code = process.argv[2];
if (!code) throw new Error("local room required");
const base = "http://localhost:5173";
const clients: { cookie: string; id: string }[] = [];
for (const name of ["海风 · 测试", "松林 · 测试"]) {
  const res = await fetch(`${base}/api/game`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ operation: "join", code, name }),
  });
  const data = (await res.json()) as { game: GameView; error?: string };
  if (!res.ok) throw new Error(data.error);
  const cookie = res.headers.get("set-cookie")!.split(";")[0];
  clients.push({ cookie, id: data.game.players[data.game.self].id });
  await fetch(`${base}/api/game`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({
      operation: "action",
      code,
      revision: data.game.revision,
      requestId: crypto.randomUUID(),
      action: { type: "ready", ready: true },
    }),
  });
}
console.log("Two local test guests joined and ready.");
for (let n = 0; n < 300; n++) {
  for (const c of clients) {
    const res = await fetch(`${base}/api/game?code=${code}`, { headers: { Cookie: c.cookie } }),
      { game: g } = (await res.json()) as { game: GameView };
    if (!g) continue;
    if (g.phase === "roll" || g.phase === "main") {
      console.log("Setup complete; test guests stop here.");
      process.exit(0);
    }
    if (g.current !== g.self) continue;
    const action =
      g.phase === "setup-settlement"
        ? { type: "settlement", at: legalSettlements(g, g.self, true)[0] }
        : g.phase === "setup-road"
          ? { type: "road", at: legalRoads(g, g.self, g.setupVertex)[0] }
          : null;
    if (action)
      await fetch(`${base}/api/game`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: c.cookie },
        body: JSON.stringify({
          operation: "action",
          code,
          revision: g.revision,
          requestId: crypto.randomUUID(),
          action,
        }),
      });
  }
  await new Promise((r) => setTimeout(r, 1000));
}

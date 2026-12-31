// Collects every message the Avalon engine can throw, by scenario.
import { apply, create, player, roleDeck, type Action, type Game } from "../../src/lib/avalon/game";

const fixed = () => 0.42;
function seated(n = 5) {
  const g = create("ATESTROOM", player("k0", "P0"), n);
  for (let i = 1; i < n; i++) g.players.push(player("k" + i, "P" + i));
  return g;
}
function started(n = 5) {
  const g = seated(n);
  g.players.forEach((p) => (p.ready = true));
  return apply(g, g.host, { type: "start" }, fixed, 1000);
}
const act = (g: Game, who: number, a: Action) => apply(g, g.players[who].id, a, fixed, 1000);

export function collectAvalonErrors() {
  const out: Record<string, string> = {};
  const attempt = (name: string, fn: () => unknown) => {
    try {
      fn();
      out[name] = "(no error)";
    } catch (e) {
      out[name] = (e as Error).message;
    }
  };
  attempt("deck/size", () => roleDeck(4, []));
  attempt("deck/options", () => roleDeck(5, ["merlin" as never]));
  attempt("deck/too-many-evil", () => roleDeck(5, ["morgana", "mordred"]));
  attempt("deck/percival-alone", () => roleDeck(5, ["percival"]));
  attempt("create/size", () => create("A", player("k", "n"), 11));
  const lobby = seated();
  attempt("seat", () => apply(lobby, "nobody", { type: "ready" }));
  attempt("action-type", () => apply(lobby, lobby.host, {} as Action));
  attempt("rematch", () => act(lobby, 0, { type: "rematch" }));
  attempt("kick-guest", () => act(lobby, 1, { type: "kick", playerId: lobby.players[2].id }));
  attempt("kick-missing", () => act(lobby, 0, { type: "kick", playerId: "missing" }));
  attempt("configure-guest", () => act(lobby, 1, { type: "configure", options: [], seconds: 0 }));
  attempt("configure-seconds", () =>
    act(lobby, 0, { type: "configure", options: [], seconds: 601 }),
  );
  attempt("start-guest", () => act(lobby, 1, { type: "start" }));
  attempt("start-not-full", () => act(lobby, 0, { type: "start" }));
  let g = started();
  attempt("reveal", () => act(g, 0, { type: "vote", choice: true }));
  for (let i = 0; i < 5; i++) g = act(g, i, { type: "ack" });
  attempt("speech", () => act(g, (g.speech!.order[0] + 1) % 5, { type: "end-speech" }));
  for (const seat of g.speech!.order) g = act(g, seat, { type: "end-speech" });
  attempt("team-not-leader", () => act(g, (g.leader + 1) % 5, { type: "propose", team: [0, 1] }));
  attempt("team-size", () => act(g, g.leader, { type: "propose", team: [0] }));
  g = act(g, g.leader, { type: "propose", team: [0, 1] });
  attempt("vote-choice", () => act(g, 0, { type: "vote" }));
  g = act(g, 0, { type: "vote", choice: true });
  attempt("vote-sealed", () => act(g, 0, { type: "vote", choice: false }));
  for (let i = 1; i < 5; i++) g = act(g, i, { type: "vote", choice: true });
  attempt("vote-result", () => act(g, (g.leader + 1) % 5, { type: "continue" }));
  g = act(g, g.leader, { type: "continue" });
  attempt("quest-outsider", () => act(g, 2, { type: "quest", choice: true }));
  const good = [0, 1].find((i) => ["merlin", "percival", "loyal"].includes(g.roles[i]));
  if (good !== undefined)
    attempt("quest-good-fail", () => act(g, good, { type: "quest", choice: false }));
  g = act(g, 0, { type: "quest", choice: true });
  attempt("quest-sealed", () => act(g, 0, { type: "quest", choice: true }));
  g = act(g, 1, { type: "quest", choice: true });
  attempt("quest-result", () => act(g, (g.leader + 1) % 5, { type: "continue" }));
  const a = started();
  a.phase = "assassinate";
  const assassin = a.roles.indexOf("assassin");
  attempt("assassin-only", () => act(a, (assassin + 1) % 5, { type: "assassinate", target: 0 }));
  attempt("assassin-self", () => act(a, assassin, { type: "assassinate", target: assassin }));
  const done = act(a, assassin, { type: "assassinate", target: (assassin + 1) % 5 });
  attempt("finished", () => act(done, 0, { type: "vote", choice: true }));
  const odd = started();
  odd.phase = "nonsense" as Game["phase"];
  attempt("unknown", () => act(odd, 0, { type: "x" }));
  return out;
}

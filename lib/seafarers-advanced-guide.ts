import { blankHand, RESOURCES, seeded, type Hand } from "./board";
import {
  createGame,
  createPlayer,
  legalSettlements,
  legalRoads,
  type Game,
  type Action,
} from "./game";
import { initSeafarers, legalShips, goldPlayer } from "./seafarers";
import {
  advanced,
  startAdvanced,
  legalPortEdges,
  ownVertices,
  shipPath,
} from "./seafarers-advanced";
import { fortressRoute } from "./seafarers-pirates";
import type { SeaScenario } from "./seafarers-maps";
import { guideMove, type GuideScene, type GuideMove } from "./tutorial-guide";
import type { Lang } from "./i18n/core";
import { guideText, practiceName, tutorialText } from "./isle/tutorial";
const move = (actor: number, action: Action, dice?: [number, number]): GuideMove => ({
  actor,
  action,
  dice,
});
function fresh(s: SeaScenario, lang: Lang) {
  const g = createGame("SEA-ADV-GUIDE", createPlayer("you", practiceName(lang, 0)), 3, seeded(934));
  g.players.push(
    createPlayer("b", practiceName(lang, 1), 1),
    createPlayer("c", practiceName(lang, 2), 2),
  );
  initSeafarers(g, s, 3, seeded(97));
  g.phase = "setup-settlement";
  startAdvanced(g);
  return g;
}
function setupMove(g: Game): GuideMove {
  const p = g.current;
  if (g.phase === "setup-port") return move(p, { type: "place-port", at: legalPortEdges(g)[0] });
  if (g.phase === "gold-choice") {
    const who = goldPlayer(g);
    return move(who, { type: "gold-choice", cards: { wood: g.sea!.pendingGold[who] } });
  }
  if (g.phase === "setup-settlement") {
    const vs = legalSettlements(g, p, true).sort(
      (a, b) => g.board.vertices[b].tiles.length - g.board.vertices[a].tiles.length,
    );
    const v =
      vs.find(
        (v) =>
          legalShips({ ...g, buildings: { ...g.buildings, [v]: { owner: p, level: 1 } } }, p, v)
            .length,
      ) ?? vs[0];
    return move(p, { type: "settlement", at: v });
  }
  const ships = legalShips(g, p, g.setupVertex);
  return move(
    p,
    ships.length
      ? { type: "ship", at: ships[0] }
      : { type: "road", at: legalRoads(g, p, g.setupVertex)[0] },
  );
}
function settled(s: SeaScenario, lang: Lang) {
  let g = fresh(s, lang);
  while (g.phase.startsWith("setup") || g.phase === "gold-choice") g = guideMove(g, setupMove(g));
  g.phase = "main";
  g.rolled = true;
  g.current = 0;
  g.turn = 10;
  g.events = [];
  return g;
}
function stock(g: Game, cards: Partial<Hand>, p = 0) {
  for (const r of RESOURCES) {
    g.bank[r] += g.players[p].hand[r];
    g.players[p].hand[r] = cards[r] ?? 0;
    g.bank[r] -= g.players[p].hand[r];
  }
}
function pathTo(g: Game, goal: (vertex: number) => boolean, avoid: number[] = []) {
  const starts = g.board.vertices.filter(
    (v) => g.buildings[v.id]?.owner === 0 || v.edges.some((id) => g.sea!.ships[id] === 0),
  );
  const q = starts.map((v) => ({ v: v.id, path: [] as number[] })),
    seen = new Set(starts.map((v) => v.id));
  while (q.length) {
    const { v, path } = q.shift()!;
    if (goal(v)) return path;
    if (g.buildings[v] && g.buildings[v].owner !== 0) continue;
    for (const id of g.board.vertices[v].edges) {
      const e = g.board.edges[id];
      if (
        avoid.includes(id) ||
        g.roads[id] !== undefined ||
        g.sea!.ships[id] !== undefined ||
        e.tiles.includes(g.sea!.pirate) ||
        (e.tiles.length > 1 && !e.tiles.some((t) => g.board.tiles[t].resource === "sea"))
      )
        continue;
      const to = e.a === v ? e.b : e.a;
      if (seen.has(to)) continue;
      seen.add(to);
      q.push({ v: to, path: [...path, id] });
    }
  }
  throw new Error("No advanced teaching route");
}
function tribeApproach(kind: "vp" | "dev" | "port", lang: Lang) {
  let g = settled("tribes", lang);
  stock(g, { wood: 15, wool: 15 });
  const rewards = advanced(g)!.rewards!;
  const choices = rewards
    .filter((r) => r.kind === kind)
    .flatMap((r) => {
      try {
        const e = g.board.edges[r.edge],
          path = pathTo(
            g,
            (v) => v === e.a || v === e.b,
            rewards.map((r) => r.edge),
          );
        return [{ r, path }];
      } catch {
        return [];
      }
    })
    .sort((a, b) => a.path.length - b.path.length);
  const { r, path } = choices[0];
  for (const at of path) g = guideMove(g, move(0, { type: "ship", at }));
  g.events = [];
  return { g, edge: r.edge };
}
function fleetReady(lang: Lang) {
  let g = settled("pirates", lang);
  g.sea!.pirate = -1;
  stock(g, { wood: 15, wool: 15 });
  let safety = 0;
  while (!fortressRoute(g, 0) && safety++ < 15) {
    const choices = legalShips(g, 0).filter((id) =>
      g.board.edges[id].tiles.every((t) => g.board.tiles[t].region !== 0),
    );
    if (!choices.length) throw new Error("No guided fortress route");
    g = guideMove(g, move(0, { type: "ship", at: choices[0] }));
  }
  g.events = [];
  return g;
}
export function buildAdvancedSeaGuide(lang: Lang = "zh"): GuideScene[] {
  const T = (key: Parameters<typeof tutorialText>[1]) => tutorialText(lang, key);
  const scenes: GuideScene[] = [];
  let g = settled("tribes", lang);
  const add = (chapter: string, id: string, moves: GuideMove[] = []) => {
    const { title, body, task, preparation } = guideText(lang, `isle.tut.adv.${id}`);
    scenes.push({
      chapter,
      title,
      body,
      task,
      moves,
      preparation,
      game: structuredClone(g),
      mode: moves.length ? "npc" : "welcome",
      tip: T("isle.tut.adv.tip"),
      result: T("isle.tut.adv.result"),
    });
    for (const m of moves) g = guideMove(g, m);
  };
  add(T("isle.tut.adv.ch6"), "tribes", []);
  let approach = tribeApproach("vp", lang);
  g = approach.g;
  add(T("isle.tut.adv.ch6"), "medal", [move(0, { type: "ship", at: approach.edge })]);
  approach = tribeApproach("dev", lang);
  g = approach.g;
  add(T("isle.tut.adv.ch6"), "devGift", [move(0, { type: "ship", at: approach.edge })]);
  approach = tribeApproach("port", lang);
  g = approach.g;
  add(T("isle.tut.adv.ch6"), "portGift", [move(0, { type: "ship", at: approach.edge })]);
  add(T("isle.tut.adv.ch6"), "placePort", [
    move(0, { type: "place-port", at: legalPortEdges(g, 0)[0], from: 0 }),
  ]);
  g = fresh("cloth", lang);
  while (g.setupStep < 6) g = guideMove(g, setupMove(g));
  add(T("isle.tut.adv.ch7"), "cloth", []);
  const third = setupMove(g),
    afterThird = guideMove(g, third),
    route = setupMove(afterThird);
  add(T("isle.tut.adv.ch7"), "third", [third, route]);
  const friends: GuideMove[] = [];
  let plan = structuredClone(g);
  while (plan.phase.startsWith("setup")) {
    const m = setupMove(plan);
    friends.push(m);
    plan = guideMove(plan, m);
  }
  add(T("isle.tut.adv.ch7"), "friends", friends);
  g = settled("cloth", lang);
  stock(g, { wood: 15, wool: 15 });
  const options = advanced(g)!
    .villages!.map((v) => ({ v, path: pathTo(g, (id) => id === v.vertex) }))
    .sort((a, b) => a.path.length - b.path.length);
  const village = options[0].v,
    clothPath = options[0].path;
  for (const at of clothPath.slice(0, -1)) g = guideMove(g, move(0, { type: "ship", at }));
  g.events = [];
  add(T("isle.tut.adv.ch7"), "connect", [move(0, { type: "ship", at: clothPath.at(-1)! })]);
  g.current = 1;
  g.phase = "roll";
  g.rolled = false;
  g.turn++;
  g.events = [];
  const die = Math.min(6, village.number - 1);
  add(T("isle.tut.adv.ch7"), "clothRoll", [move(1, { type: "roll" }, [die, village.number - die])]);
  g.phase = "robber";
  g.current = 0;
  g.resumePhase = "main";
  g.events = [];
  const water = g.board.tiles.find((t) => t.resource === "sea" && t.id !== g.sea!.pirate)!;
  const edge = g.board.edges.find((e) => e.tiles.includes(water.id))!;
  g.sea!.ships[edge.id] = 1;
  advanced(g)!.cloth![1] = 1;
  advanced(g)!.villages![1].stock--;
  add(T("isle.tut.adv.ch7"), "clothPirate", [move(0, { type: "pirate", at: water.id })]);
  add(T("isle.tut.adv.ch7"), "stealCloth", [move(0, { type: "steal-cloth", victim: 1 })]);
  g = settled("cloth", lang);
  const ca = advanced(g)!;
  const moved = ca.villages!.slice(0, 5).reduce((n, v) => n + v.stock, 0);
  ca.villages!.slice(0, 5).forEach((v) => (v.stock = 0));
  ca.cloth = { 0: 15, 1: moved - 15 };
  add(T("isle.tut.adv.ch7"), "soldOut", [move(0, { type: "end" })]);
  g = settled("pirates", lang);
  const knight = g.deck.indexOf("knight");
  g.deck.splice(knight, 1);
  g.players[0].dev.push({ id: "sea-warship-knight", kind: "knight", bought: 0 });
  add(T("isle.tut.adv.ch8"), "warship", [
    move(0, { type: "play-dev", cardId: "sea-warship-knight" }),
  ]);
  g = fleetReady(lang);
  const pa = advanced(g)!;
  pa.warships = fortressRoute(g, 0)!.slice(0, 3);
  const home = pa.forts![0].home,
    target = pa.fleetPath!.findIndex((id) => g.board.tiles[id].vertices.includes(home));
  if (target < 0) throw new Error("Missing teaching pirate target");
  g.sea!.pirate = pa.fleetPath![(target - 1 + pa.fleetPath!.length) % pa.fleetPath!.length];
  g.current = 1;
  g.phase = "roll";
  g.rolled = false;
  g.events = [];
  add(T("isle.tut.adv.ch8"), "fleet", [move(1, { type: "roll" }, [1, 2])]);
  add(T("isle.tut.adv.ch8"), "fleetReward", [move(0, { type: "gold-choice", cards: { ore: 1 } })]);
  g = fleetReady(lang);
  advanced(g)!.warships = [];
  add(T("isle.tut.adv.ch8"), "siegeLose", [move(0, { type: "end" }, [2, 2])]);
  g = fleetReady(lang);
  advanced(g)!.warships = fortressRoute(g, 0)!.slice(0, 2);
  add(T("isle.tut.adv.ch8"), "siegeTie", [move(0, { type: "end" }, [2, 2])]);
  g = fleetReady(lang);
  advanced(g)!.warships = fortressRoute(g, 0)!.slice(0, 7);
  add(T("isle.tut.adv.ch8"), "siegeWin", [move(0, { type: "end" }, [2, 2])]);
  g = settled("wonders", lang);
  ownVertices(g, 0).forEach((v) => (g.buildings[v].level = 2));
  stock(g, { wood: 4, brick: 4, wool: 12 });
  add(T("isle.tut.adv.ch9"), "claim", [move(0, { type: "claim-wonder", wonderId: "theater" })]);
  add(T("isle.tut.adv.ch9"), "level1", [move(0, { type: "build-wonder", wonderId: "theater" })]);
  add(T("isle.tut.adv.ch9"), "moreLevels", [
    move(0, { type: "build-wonder", wonderId: "theater" }),
    move(0, { type: "build-wonder", wonderId: "theater" }),
  ]);
  add(T("isle.tut.adv.ch9"), "level4", [move(0, { type: "build-wonder", wonderId: "theater" })]);
  g = fresh("world", lang);
  add(T("isle.tut.adv.ch10"), "world", [move(0, { type: "place-port", at: legalPortEdges(g)[0] })]);
  const ports: GuideMove[] = [];
  plan = structuredClone(g);
  while (plan.phase === "setup-port") {
    const m = setupMove(plan);
    ports.push(m);
    plan = guideMove(plan, m);
  }
  add(T("isle.tut.adv.ch10"), "ports", ports);
  add(T("isle.tut.adv.ch10"), "home", [setupMove(g)]);
  add(T("isle.tut.adv.ch10"), "done");
  return scenes;
}

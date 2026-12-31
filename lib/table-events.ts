import { RESOURCES, isResource, type Resource } from "./board";
import type { Game, Action, DevKind } from "./game";

export type Harvest = { tile: number; player: number; resource: Resource; amount: number };
export type TableEvent =
  | {
      id: string;
      type: "roll";
      player: number;
      dice: number[];
      harvest: Harvest[];
      missed?: { player: number; blocked: number; shortage: number }[];
    }
  | { id: string; type: "sea-harvest"; player: number; harvest: Harvest[] }
  | {
      id: string;
      type: "build";
      player: number;
      kind: "road" | "ship" | "settlement" | "city";
      at: number;
    }
  | { id: string; type: "card"; player: number; kind: DevKind }
  | {
      id: string;
      type: "trade" | "purchase" | "robber" | "pirate" | "move-ship" | "gold-choice";
      player: number;
    };

// Production is public information. Allocate only resources actually paid by
// the authoritative bank, including partial payouts and blocked terrain.
export function publicHarvest(before: Game, after: Game, total: number): Harvest[] {
  const remaining = after.players.map(
    (p, i) =>
      Object.fromEntries(
        RESOURCES.map((r) => [r, Math.max(0, p.hand[r] - before.players[i].hand[r])]),
      ) as Record<Resource, number>,
  );
  const harvest: Harvest[] = [];
  for (const tile of after.board.tiles) {
    if (tile.number !== total || tile.id === after.robber || !isResource(tile.resource)) continue;
    for (const vertex of tile.vertices) {
      const building = after.buildings[vertex];
      if (!building || !remaining[building.owner]) continue;
      const amount = Math.min(building.level, remaining[building.owner][tile.resource]);
      if (amount) {
        harvest.push({ tile: tile.id, player: building.owner, resource: tile.resource, amount });
        remaining[building.owner][tile.resource] -= amount;
      }
    }
  }
  return harvest;
}

export function appendTableEvent(before: Game, after: Game, action: Action, player: number): void {
  const id = crypto.randomUUID();
  let event: TableEvent | undefined;
  if (action.type === "roll") {
    const total = after.dice[0] + after.dice[1],
      harvest = after.production ?? publicHarvest(before, after, total);
    const missed = after.players.map((_, p) => {
      let blocked = 0,
        eligible = 0;
      for (const t of before.board.tiles) {
        if (t.number !== total || !isResource(t.resource)) continue;
        for (const v of t.vertices) {
          const b = before.buildings[v];
          if (b?.owner === p) {
            if (t.id === before.robber) blocked += b.level;
            else eligible += b.level;
          }
        }
      }
      return {
        player: p,
        blocked,
        shortage: after.sea?.advanced?.pendingRoll
          ? 0
          : Math.max(
              0,
              eligible - harvest.filter((h) => h.player === p).reduce((n, h) => n + h.amount, 0),
            ),
      };
    });
    event = { id, type: "roll", player, dice: [...after.dice], harvest, missed };
  } else if (
    ["road", "ship", "settlement", "city"].includes(action.type) &&
    action.at !== undefined
  )
    event = {
      id,
      type: "build",
      player,
      kind: action.type as "road" | "ship" | "settlement" | "city",
      at: action.at,
    };
  else if (action.type === "neutral-build" && action.at !== undefined && before.duo?.pending) {
    // Two-player variant: the piece belongs to a neutral player, not to the seat that placed it.
    const kind = before.duo.pending.kind,
      owner = kind === "road" ? after.roads[action.at] : after.buildings[action.at]?.owner;
    if (owner !== undefined) event = { id, type: "build", player: owner, kind, at: action.at };
  } else if (action.type === "play-dev") {
    const card = before.players[player].dev.find((c) => c.id === action.cardId);
    if (card) event = { id, type: "card", player, kind: card.kind };
  } else if (action.type === "development") event = { id, type: "purchase", player };
  else if (action.type === "bank" || action.type === "accept" || action.type === "duo-return")
    event = { id, type: "trade", player };
  else if (["pirate", "move-ship", "gold-choice"].includes(action.type))
    event = { id, type: action.type as "pirate" | "move-ship" | "gold-choice", player };
  else if (action.type === "robber" || action.type === "duo-robber-home")
    event = { id, type: "robber", player };
  if (action.type === "gold-choice" && before.sea?.goldSources?.[player]?.length) {
    const left = { ...action.cards },
      harvest: Harvest[] = [];
    for (const source of before.sea.goldSources[player]) {
      let need = source.count;
      for (const resource of RESOURCES) {
        const amount = Math.min(need, left[resource] ?? 0);
        if (amount) {
          harvest.push({ tile: source.tile, player, resource, amount });
          left[resource] = (left[resource] ?? 0) - amount;
          need -= amount;
        }
      }
    }
    if (
      before.sea?.advanced?.pendingRoll !== undefined &&
      after.sea?.advanced?.pendingRoll === undefined
    )
      harvest.push(...(after.production ?? []));
    if (harvest.length) event = { id, type: "sea-harvest", player, harvest };
  }
  // Never publish stolen resource types, purchased card kinds, or hand contents.
  if (event) after.events = [...(before.events ?? []), event].slice(-16);
}

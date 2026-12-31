import { randomIndex } from "../random";
export const RESOURCES = ["wood", "brick", "wool", "grain", "ore"] as const;
export type Resource = (typeof RESOURCES)[number];
export type Terrain = Resource | "desert" | "sea" | "gold" | "fog";
export const isResource = (r: Terrain): r is Resource => RESOURCES.includes(r as Resource);
export type Hand = Record<Resource, number>;
export const LABEL: Record<Terrain, string> = {
  wood: "木材",
  brick: "砖块",
  wool: "羊毛",
  grain: "麦子",
  ore: "矿石",
  desert: "沙漠",
  sea: "海域",
  gold: "金矿",
  fog: "未知海域",
};
export const COLOR: Record<Terrain, string> = {
  wood: "#357352",
  brick: "#c47b57",
  wool: "#8bae66",
  grain: "#e0ba53",
  ore: "#7c94a3",
  desert: "#d6ba87",
  sea: "#235563",
  gold: "#ba9242",
  fog: "#abbec1",
};
export const PLAYERS = ["#ef9468", "#66bfd3", "#b9c97b", "#d29dc9", "#f0ce68", "#8a9ff0"];
export const blankHand = (): Hand => ({ wood: 0, brick: 0, wool: 0, grain: 0, ore: 0 });
export type Tile = {
  id: number;
  q: number;
  r: number;
  x: number;
  y: number;
  resource: Terrain;
  number: number;
  vertices: number[];
  region?: number;
};
export type Vertex = {
  id: number;
  x: number;
  y: number;
  tiles: number[];
  edges: number[];
  neighbors: number[];
};
export type Edge = { id: number; a: number; b: number; tiles: number[] };
export type Port = { edge: number; resource: Resource | "any"; x?: number; y?: number };
export type Board = {
  tiles: Tile[];
  vertices: Vertex[];
  edges: Edge[];
  ports: Port[];
  viewBox?: string;
};
export function shuffled<T>(items: T[], random: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1, random);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function makeBoard(random: () => number = Math.random, expanded = false): Board {
  const terrains = shuffled<Terrain>(
    [
      "wood",
      "wood",
      "wood",
      "wood",
      "brick",
      "brick",
      "brick",
      "wool",
      "wool",
      "wool",
      "wool",
      "grain",
      "grain",
      "grain",
      "grain",
      "ore",
      "ore",
      "ore",
      "desert",
      ...(expanded ? ([...RESOURCES, ...RESOURCES, "desert"] as Terrain[]) : []),
    ],
    random,
  );
  const tiles: Tile[] = [],
    vertices: Vertex[] = [],
    edges: Edge[] = [];
  const vmap = new Map<string, number>(),
    emap = new Map<string, number>();
  for (let r = expanded ? -3 : -2; r <= (expanded ? 3 : 2); r++)
    for (
      let q = Math.max(-2, -r - 2);
      q <= Math.min(expanded ? 3 : 2, -r + (expanded ? 3 : 2));
      q++
    ) {
      const x = Math.sqrt(3) * 62 * (q + r / 2 - (expanded ? 0.5 : 0)),
        y = 93 * r;
      const t: Tile = {
        id: tiles.length,
        q,
        r,
        x,
        y,
        resource: terrains[tiles.length],
        number: 0,
        vertices: [],
      };
      for (let k = 0; k < 6; k++) {
        const a = ((k * 60 - 30) * Math.PI) / 180,
          vx = x + 62 * Math.cos(a),
          vy = y + 62 * Math.sin(a),
          key = `${Math.round(vx * 100)},${Math.round(vy * 100)}`;
        let id = vmap.get(key);
        if (id === undefined) {
          id = vertices.length;
          vmap.set(key, id);
          vertices.push({ id, x: vx, y: vy, tiles: [], edges: [], neighbors: [] });
        }
        vertices[id].tiles.push(t.id);
        t.vertices.push(id);
      }
      for (let k = 0; k < 6; k++) {
        const a = t.vertices[k],
          b = t.vertices[(k + 1) % 6],
          key = [a, b].sort((a, b) => a - b).join(",");
        let id = emap.get(key);
        if (id === undefined) {
          id = edges.length;
          emap.set(key, id);
          edges.push({ id, a, b, tiles: [] });
          vertices[a].edges.push(id);
          vertices[b].edges.push(id);
          vertices[a].neighbors.push(b);
          vertices[b].neighbors.push(a);
        }
        edges[id].tiles.push(t.id);
      }
      tiles.push(t);
    }
  const numbers = expanded
    ? [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12]
    : [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
  for (let attempts = 0; attempts < 10000; attempts++) {
    const ns = shuffled(numbers, random);
    let n = 0;
    for (const t of tiles) t.number = t.resource === "desert" ? 0 : ns[n++];
    if (
      edges.every(
        (e) =>
          e.tiles.length < 2 ||
          !e.tiles.every((i) => tiles[i].number === 6 || tiles[i].number === 8),
      )
    )
      break;
  }
  const coast = edges
    .filter((e) => e.tiles.length === 1)
    .sort(
      (a, b) =>
        Math.atan2(
          (vertices[a.a].y + vertices[a.b].y) / 2,
          (vertices[a.a].x + vertices[a.b].x) / 2,
        ) -
        Math.atan2(
          (vertices[b.a].y + vertices[b.b].y) / 2,
          (vertices[b.a].x + vertices[b.b].x) / 2,
        ),
    );
  const kinds = shuffled<Resource | "any">(
    ["any", "any", "any", "any", ...RESOURCES, ...(expanded ? (["any", "wool"] as const) : [])],
    random,
  );
  const ports = (
    expanded ? [0, 3, 7, 10, 14, 17, 21, 24, 28, 31, 35] : [0, 3, 6, 10, 13, 16, 20, 23, 26]
  ).map((i, j) => ({ edge: coast[i].id, resource: kinds[j] }));
  return { tiles, vertices, edges, ports };
}
export function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const DEMO_BOARD = makeBoard(seeded(2309));
export const hexPoints = (x: number, y: number, r = 60) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = ((i * 60 - 30) * Math.PI) / 180;
    return `${x + r * Math.cos(a)},${y + r * Math.sin(a)}`;
  }).join(" ");

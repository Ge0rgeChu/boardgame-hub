import { ADVANCED_LAYOUTS, ADVANCED_PORTS, type AdvancedScenario } from "./seafarers-layouts";
import {
  shuffled,
  RESOURCES,
  type Board,
  type Terrain,
  type Tile,
  type Vertex,
  type Edge,
  type Resource,
} from "./board";
import { isleError } from "./isle/messages";

export const SEA_SCENARIOS = {
  shores: {
    name: "新海岸",
    target: 14,
    description: "从主岛出海，在每座新岛的第一座村庄额外得 2 分。",
  },
  islands: {
    name: "群岛",
    target: 13,
    description: "选择自己的家园岛，向其他岛屿拓展，每座新岛额外得 2 分。",
  },
  fog: {
    name: "迷雾群岛",
    target: 12,
    description: "延伸路线揭开未知海域，发现陆地获得资源；本场景没有登岛加分。",
  },
  desert: {
    name: "穿越沙漠",
    target: 14,
    description: "翻越沙漠或扬帆出海，首次开发每个新区域额外得 2 分。",
  },
  tribes: {
    name: "遗忘的部族",
    target: 13,
    description: "驶向远岸领取胜利点、发展卡和可迁移港口。",
  },
  cloth: {
    name: "卡坦布匹",
    target: 14,
    description: "建立村落贸易，每两匹布得 1 分；村落耗尽也会结束比赛。",
  },
  pirates: {
    name: "海盗群岛",
    target: 10,
    description: "升级战船，击退巡航海盗，并夺回自己的要塞。",
  },
  wonders: {
    name: "卡坦奇迹",
    target: 10,
    description: "独占并建造一座奇迹：完成四级，或在进度领先时达到 10 分。",
  },
  world: {
    name: "新世界",
    target: 12,
    description: "随机生成海陆与数字，轮流摆放港口，首次定居新岛额外得 1 分。",
  },
} as const;
export type SeaScenario = keyof typeof SEA_SCENARIOS;
export const isSeaScenario = (x: unknown): x is SeaScenario =>
  typeof x === "string" && Object.hasOwn(SEA_SCENARIOS, x);
// Original geometry, transcribed from the 2025 official scenario diagrams (pp.4–11;
// 5–6 extension pp.4–7). W wood, B brick, S wool, G grain, O ore, A gold.
// '?' is genuinely unexplored, '.' water, D desert. M is randomized main-island land.
const layouts: Record<Exclude<SeaScenario, AdvancedScenario>, Record<3 | 4 | 6, string[]>> = {
  shores: {
    3: [
      "B12 A5 . .",
      ". . . S4 O9",
      ". G4 S6 . G3 .",
      "S2 O5 W10 . A4",
      "B8 S10 S9 W8 . .",
      "G11 O3 B11 . O8",
      "G6 W5 . B10",
    ],
    4: [
      "O8 S11 . A4 .",
      ". . . . B5 O2",
      ". S5 W6 O4 . W9 .",
      "G12 B11 G3 S9 . A10",
      "B6 W10 D G11 W5 . .",
      "O3 S4 B9 S8 . B3",
      "G8 W2 O10 . G6",
    ],
    6: [
      "A9 . M M M . O6",
      "O11 . M M M M . .",
      "S8 . M M M M M . B12",
      ". M M M M M M .",
      "B4 . M M M M M . G3",
      "W2 . M M M M . .",
      "A5 . M M M . A10",
    ],
  },
  islands: {
    3: [
      ". . G4 S3",
      "O4 W9 . G9 B5",
      "S6 O10 . W8 B11 .",
      ". . . . .",
      "G11 O8 W3 . B10 B6",
      "W5 S9 . O2 G5",
      "S12 . . .",
    ],
    4: [
      "S8 . W9 W11",
      "B10 . O3 G12 S5",
      "G5 W3 . B5 O10 .",
      ". . W6 . .",
      "B4 S9 . . W9 S11",
      "G6 O4 B2 . O8",
      "S10 G11 . G4",
    ],
    6: [
      "S12 O4 . W6 . O9 S6",
      "W8 O10 . O11 B10 . G3 B10",
      "B11 G9 . S3 W4 . . W4 .",
      ". . . . . . . .",
      ". B4 . . S8 W10 . W5 G6",
      "W9 G12 . G5 O3 . B8 S9",
      "S5 O6 . S2 . B5 G2",
    ],
  },
  fog: {
    3: [
      "? ? . B6 W11",
      "? ? ? . W5 G3",
      ". . . ? . S8 S9",
      "W6 S5 . ? . O4",
      ". B11 W9 . ? . .",
      ". O8 G10 . ? ?",
      ". . S12 . ? ?",
    ].map((x, i) => (i === 6 ? ". S12 . ? ?" : x)),
    4: [
      "? . B4 G10 O3",
      "? ? . S9 W6 B12",
      ". . ? . . S10 O8",
      "O3 . ? ? . G11",
      "G6 W4 . ? ? . W5",
      "B9 S8 . ? ? .",
      "S2 W5 . ? ?",
    ],
    6: [
      "W10 . ? ? . W9 G2",
      "S6 . ? ? ? . G5 O12",
      "G12 B4 . ? ? ? . S4 B8",
      "O11 S5 . ? ? . W6 S3",
      "G6 W3 . ? ? ? . O9 G4",
      "B9 S8 . ? ? ? . B10",
      "B11 O10 . ? ? . W8",
    ],
  },
  desert: {
    3: [
      "A4 D . O8",
      "W3 D W4 . S12",
      "G6 D B5 S6 . .",
      ". O3 W10 . A5",
      "W11 B6 G2 B9 . .",
      "O10 G9 W8 . G9",
      "S8 S4 . O5",
    ],
    4: [
      "A10 D W5 . O9",
      "O11 D B3 S6 . G4",
      "G8 D O8 G10 W4 . B2",
      ". W10 B11 S9 . .",
      "B12 B6 G5 W8 . A5 S3",
      "S3 S11 O4 . . .",
      ". W9 . O6 G12",
    ],
    6: [
      "A4 O6 B11 . W12 G5 O3 B6",
      "W5 S2 D D D D D . .",
      ". . . G2 W8 S9 W10 . . A10",
      "O4 W5 G10 B5 S10 W4 B8 . .",
      "S12 G3 B12 O6 B11 O3 G9 . . O8",
      "B9 O11 . . . . . S11 W3",
      "S6 . S8 G2 . A4 . G9",
    ],
  },
};
type PortSpec = [number, number, number];
const portLocations: Record<
  Exclude<SeaScenario, AdvancedScenario>,
  Record<3 | 4 | 6, PortSpec[]>
> = {
  shores: {
    3: [
      [2, 1, 3],
      [2, 2, 0],
      [3, 0, 3],
      [3, 2, 0],
      [4, 0, 2],
      [6, 0, 3],
      [6, 1, 2],
      [6, 1, 0],
    ],
    4: [
      [2, 1, 3],
      [2, 2, 5],
      [2, 3, 0],
      [3, 0, 3],
      [4, 0, 2],
      [4, 4, 1],
      [6, 0, 3],
      [6, 1, 2],
      [6, 2, 0],
    ],
    6: [
      [0, 2, 4],
      [0, 3, 5],
      [0, 4, 0],
      [2, 2, 3],
      [2, 6, 0],
      [3, 1, 3],
      [3, 6, 1],
      [5, 2, 2],
      [5, 5, 0],
      [6, 2, 2],
      [6, 4, 1],
    ],
  },
  islands: {
    3: [
      [0, 3, 0],
      [1, 0, 3],
      [2, 1, 0],
      [2, 4, 2],
      [4, 0, 5],
      [4, 5, 1],
      [5, 0, 3],
      [5, 1, 1],
      [5, 3, 4],
    ],
    4: [
      [1, 0, 3],
      [2, 1, 2],
      [2, 3, 3],
      [2, 4, 0],
      [4, 0, 2],
      [4, 4, 5],
      [5, 1, 5],
      [5, 4, 0],
      [6, 0, 3],
    ],
    6: [
      [0, 0, 5],
      [0, 3, 5],
      [0, 6, 5],
      [1, 1, 1],
      [1, 6, 2],
      [2, 1, 2],
      [5, 0, 3],
      [5, 1, 0],
      [5, 7, 0],
      [6, 3, 3],
      [6, 5, 2],
    ],
  },
  fog: {
    3: [
      [0, 3, 5],
      [0, 4, 0],
      [1, 5, 0],
      [3, 5, 0],
      [3, 0, 2],
      [4, 1, 2],
      [5, 2, 1],
      [6, 1, 3],
    ],
    4: [
      [0, 2, 5],
      [0, 3, 5],
      [0, 4, 0],
      [1, 5, 0],
      [3, 0, 3],
      [3, 5, 0],
      [4, 0, 2],
      [6, 0, 3],
      [6, 1, 2],
    ],
    6: [
      [0, 0, 3],
      [0, 5, 5],
      [1, 6, 2],
      [1, 7, 0],
      [2, 1, 0],
      [3, 0, 3],
      [3, 7, 0],
      [4, 8, 1],
      [5, 0, 3],
      [5, 1, 0],
      [5, 7, 3],
    ],
  },
  desert: {
    3: [
      [1, 2, 5],
      [3, 1, 3],
      [3, 2, 0],
      [4, 0, 2],
      [4, 3, 1],
      [6, 0, 3],
      [6, 0, 1],
      [6, 1, 0],
    ],
    4: [
      [0, 2, 0],
      [1, 3, 0],
      [2, 4, 1],
      [3, 1, 3],
      [4, 0, 2],
      [4, 3, 1],
      [5, 0, 1],
      [5, 2, 1],
      [6, 1, 2],
    ],
    6: [
      [2, 3, 3],
      [2, 6, 0],
      [3, 0, 4],
      [4, 0, 3],
      [3, 6, 1],
      [4, 4, 2],
      [4, 6, 2],
      [5, 0, 3],
      [5, 1, 0],
      [6, 0, 2],
      [4, 3, 2],
    ],
  },
};
const names: Record<string, Terrain> = {
  W: "wood",
  B: "brick",
  S: "wool",
  G: "grain",
  O: "ore",
  A: "gold",
  D: "desert",
  ".": "sea",
  "?": "fog",
  M: "desert",
};
export function makeSeaBoard(scenario: SeaScenario, players: number, random: () => number): Board {
  const n: 3 | 4 | 6 = players > 4 ? 6 : players === 3 ? 3 : 4,
    rows =
      scenario in ADVANCED_LAYOUTS
        ? ADVANCED_LAYOUTS[scenario as AdvancedScenario][n === 6 ? 6 : 4]
        : layouts[scenario as keyof typeof layouts][n],
    tiles: Tile[] = [],
    vertices: Vertex[] = [],
    edges: Edge[] = [],
    rowIds: number[][] = [];
  const vm = new Map<string, number>(),
    em = new Map<string, number>();
  for (let row = 0; row < rows.length; row++) {
    const cells = rows[row].split(" ");
    rowIds.push([]);
    for (let col = 0; col < cells.length; col++) {
      const r = row - 3,
        q = col - (cells.length - 1) / 2 - r / 2,
        x = Math.sqrt(3) * 62 * (q + r / 2),
        y = 93 * r,
        cell = cells[col];
      const t: Tile = {
        id: tiles.length,
        q,
        r,
        x,
        y,
        resource: names[cell[0]],
        number: Number(cell.slice(1)) || 0,
        vertices: [],
      };
      rowIds[row].push(t.id);
      for (let k = 0; k < 6; k++) {
        const angle = ((k * 60 - 30) * Math.PI) / 180,
          vx = x + 62 * Math.cos(angle),
          vy = y + 62 * Math.sin(angle),
          key = `${Math.round(vx * 100)},${Math.round(vy * 100)}`;
        let id = vm.get(key);
        if (id === undefined) {
          id = vertices.length;
          vm.set(key, id);
          vertices.push({ id, x: vx, y: vy, tiles: [], edges: [], neighbors: [] });
        }
        vertices[id].tiles.push(t.id);
        t.vertices.push(id);
      }
      for (let k = 0; k < 6; k++) {
        const a = t.vertices[k],
          b = t.vertices[(k + 1) % 6],
          key = [a, b].sort((a, b) => a - b).join(",");
        let id = em.get(key);
        if (id === undefined) {
          id = edges.length;
          em.set(key, id);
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
  }
  if (scenario === "shores" && n === 6) {
    const main = rows.flatMap((r, i) =>
      r.split(" ").flatMap((c, j) => (c === "M" ? [tiles[rowIds[i][j]]] : [])),
    );
    const terrain = shuffled<Terrain>(
      [
        ...Array(6).fill("wood"),
        ...Array(5).fill("brick"),
        ...Array(6).fill("wool"),
        ...Array(6).fill("grain"),
        ...Array(5).fill("ore"),
        "desert",
        "desert",
      ],
      random,
    );
    main.forEach((t, i) => (t.resource = terrain[i]));
    const numbers = [
      2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12,
    ];
    for (let tries = 0; tries < 10000; tries++) {
      let j = 0;
      const ns = shuffled(numbers, random);
      main.forEach((t) => (t.number = t.resource === "desert" ? 0 : ns[j++]));
      if (
        edges.every(
          (e) => e.tiles.length < 2 || !e.tiles.every((id) => [6, 8].includes(tiles[id].number)),
        )
      )
        break;
    }
  }
  if (scenario === "world") {
    const terrain: Terrain[] =
      n === 6
        ? [
            ...Array(21).fill("sea"),
            ...Array(4).fill("gold"),
            ...RESOURCES.flatMap((r) => Array(7).fill(r)),
            ...Array(3).fill("desert"),
          ]
        : [
            ...Array(19).fill("sea"),
            ...Array(4).fill("brick"),
            ...Array(5).fill("wood"),
            ...Array(5).fill("wool"),
            ...Array(5).fill("grain"),
            ...Array(4).fill("ore"),
          ];
    const pool = shuffled(terrain, random);
    tiles.forEach((t, i) => (t.resource = pool[i]));
    const counts = n === 6 ? [2, 3, 4, 5, 5, 5, 5, 4, 4, 2] : [1, 3, 3, 3, 2, 2, 3, 3, 2, 1],
      values = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12];
    const numbers = counts.flatMap((count, i) => Array(count).fill(values[i]) as number[]),
      productive = tiles.filter((t) => !["sea", "desert"].includes(t.resource));
    // Select red positions as a randomized independent set, then shuffle remaining
    // tokens. Gold has no red numbers. No silent fallback to an invalid board.
    const red = numbers.filter((x) => x === 6 || x === 8),
      rest = numbers.filter((x) => x !== 6 && x !== 8);
    let reds: number[] = [];
    for (let tries = 0; tries < 10000; tries++) {
      reds = [];
      for (const t of shuffled(
        productive.filter((t) => t.resource !== "gold"),
        random,
      )) {
        if (edges.some((e) => e.tiles.includes(t.id) && e.tiles.some((id) => reds.includes(id))))
          continue;
        reds.push(t.id);
        if (reds.length === red.length) break;
      }
      if (reds.length === red.length) break;
    }
    if (reds.length !== red.length) throw isleError("isle.err.numberLayout");
    const rs = shuffled(red, random),
      ns = shuffled(rest, random);
    productive.forEach((t) => (t.number = reds.includes(t.id) ? rs.pop()! : ns.pop()!));
  }
  // Region boundaries stop at desert, deliberately separating the far-side strip.
  let region = 0;
  const seen = new Set<number>();
  for (const t of tiles) {
    if (
      seen.has(t.id) ||
      (scenario === "world" ? ["sea", "fog"] : ["sea", "fog", "desert"]).includes(t.resource)
    )
      continue;
    const queue = [t.id];
    seen.add(t.id);
    while (queue.length) {
      const id = queue.pop()!;
      tiles[id].region = region;
      for (const e of edges.filter((e) => e.tiles.includes(id)))
        for (const next of e.tiles)
          if (
            !seen.has(next) &&
            !(scenario === "world" ? ["sea", "fog"] : ["sea", "fog", "desert"]).includes(
              tiles[next].resource,
            )
          ) {
            seen.add(next);
            queue.push(next);
          }
    }
    region++;
  }
  const sizes = new Map<number, number>();
  tiles.forEach((t) => {
    if (t.region !== undefined) sizes.set(t.region, (sizes.get(t.region) || 0) + 1);
  });
  const main = [...sizes].sort((a, b) => b[1] - a[1])[0][0];
  tiles.forEach((t) => {
    if (t.region === main) t.region = 0;
    else if (t.region === 0) t.region = main;
  });
  const positions =
    scenario in ADVANCED_PORTS
      ? ADVANCED_PORTS[scenario as AdvancedScenario][n === 6 ? 6 : 4]
      : portLocations[scenario as keyof typeof portLocations][n];
  const extraWool = n === 6 && scenario !== "pirates" ? 1 : 0;
  const kinds = shuffled<Resource | "any">(
    positions.length
      ? [
          ...RESOURCES,
          ...Array(positions.length - 5 - extraWool).fill("any"),
          ...(extraWool ? (["wool"] as const) : []),
        ]
      : [],
    random,
  );
  const ports = positions.map(([row, col, side], i) => {
    const t = tiles[rowIds[row][col]],
      a = t.vertices[side],
      b = t.vertices[(side + 1) % 6],
      edge = edges.find((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))!;
    const mx = (vertices[a].x + vertices[b].x) / 2,
      my = (vertices[a].y + vertices[b].y) / 2;
    return {
      edge: edge.id,
      resource: kinds[i],
      x: mx + (mx - t.x) * 0.82,
      y: my + (my - t.y) * 0.82,
    };
  });
  const maxX = Math.max(...vertices.map((v) => Math.abs(v.x))) + 94;
  return { tiles, vertices, edges, ports, viewBox: `${-maxX} -410 ${maxX * 2} 820` };
}

// Coordinates transcribed from the 2025 Seafarers scenario diagrams, pp.12–20,
// and the matching 5–6 player diagrams, pp.8–12. Artwork is not reproduced.
import type { Board } from "./board";
export type MapPoint = [number, number, number];
export type AdvancedScenario = "tribes" | "cloth" | "pirates" | "wonders" | "world";
export const ADVANCED_LAYOUTS: Record<AdvancedScenario, Record<4 | 6, string[]>> = {
  tribes: {
    4: [
      "A O . D O G",
      ". . . . . . .",
      "G6 W9 O11 B5 W6 O4 . S",
      "S10 B8 S4 G12 W5 S2 .",
      "W11 G9 O3 S8 B10 G3 . W",
      ". . . . . . .",
      "D B . B D A",
    ],
    6: [
      "D D . A A . S S",
      ". . . . . . . . .",
      "G3 B5 O11 S8 B4 W10 G4 B3 W8 O5",
      "W11 S12 W5 G10 S5 B9 G2 S9 B10",
      "W6 O4 G9 B8 W11 O3 S4 G6 W3 O6",
      ". . . . . . . . .",
      "D D . O B . G A",
    ],
  },
  cloth: {
    4: [
      "W4 S6 B5 S11 G8",
      "G3 W12 . . W3 O9",
      "G12 . . A . . .",
      ". D . . D .",
      ". . . A . . O2",
      "B9 G2 . . S11 O4",
      "S10 W6 O5 G10 B8",
    ],
    6: [
      "W4 S6 B5 G12 B3 S11 G8",
      "G3 W12 . . . . W3 O9",
      "G11 . . D . D . . S3",
      ". A . . . . A .",
      "O8 . . D . D . . O2",
      "B9 G2 . . . . S11 O4",
      "S10 W6 O5 W11 W8 G10 B6",
    ],
  },
  pirates: {
    4: [
      "A11 O6 . . G4 B5",
      "B . . D . O9 W10",
      "G4 . . D . W3 S8 W5",
      ". O8 . . G6 B9 S12",
      "G10 . . D . S11 W8 S9",
      "B . . S . O5 W2",
      "A3 O6 . . G10 B4",
    ],
    6: [
      "A3 . O6 . . S5 G4 B9",
      ". . . . D . O3 B10 W11",
      "A11 D O8 . . . W12 W6 S4 W10",
      ". . . D . G6 G4 O5 S8",
      "A11 D O6 . . . S2 S10 B3 S5",
      ". . . . D . G11 O9 B8",
      "A3 . O8 . . W9 G5 W4",
    ],
  },
  wonders: {
    4: [
      "A8 B2 . O10 . .",
      ". . . W11 . D .",
      "O12 G6 B11 G10 S3 W9 D .",
      "O3 G4 O6 S5 B4 D .",
      "B8 S9 . . B10 . . A6",
      ". W3 . W8 G9 . W4",
      "O5 . S11 S2 . G5",
    ],
    6: [
      "A8 . S10 . G12 . . .",
      ". . B11 . W11 . . D D",
      ". B2 S5 G6 B5 G3 S8 W11 D .",
      ". G9 O3 W4 O6 G10 S9 B10 D",
      ". . B8 S5 . B4 W8 O12 . .",
      "A6 . W10 O3 . O9 G4 . W4",
      ". O5 W9 . S2 S11 . A6",
    ],
  },
  world: {
    4: [5, 6, 7, 6, 7, 6, 5].map((n) => Array(n).fill(".").join(" ")),
    6: [8, 9, 10, 9, 10, 9, 8].map((n) => Array(n).fill(".").join(" ")),
  },
};
export const ADVANCED_PORTS: Record<AdvancedScenario, Record<4 | 6, MapPoint[]>> = {
  tribes: { 4: [], 6: [] },
  world: { 4: [], 6: [] },
  cloth: {
    4: [
      [0, 0, 5],
      [0, 3, 4],
      [1, 0, 3],
      [1, 5, 0],
      [4, 6, 0],
      [5, 0, 3],
      [5, 5, 1],
      [6, 1, 2],
      [6, 3, 1],
    ],
    6: [
      [0, 0, 5],
      [0, 3, 4],
      [0, 5, 4],
      [1, 0, 3],
      [1, 7, 0],
      [4, 8, 0],
      [5, 0, 3],
      [5, 7, 1],
      [6, 1, 2],
      [6, 2, 1],
      [6, 5, 1],
    ],
  },
  pirates: {
    4: [
      [0, 4, 4],
      [0, 5, 4],
      [0, 5, 0],
      [1, 6, 0],
      [3, 6, 0],
      [4, 7, 1],
      [5, 6, 1],
      [6, 4, 1],
    ],
    6: [
      [0, 6, 4],
      [0, 7, 4],
      [0, 7, 0],
      [1, 8, 0],
      [3, 8, 0],
      [5, 8, 0],
      [6, 7, 0],
      [6, 6, 1],
      [6, 5, 1],
    ],
  },
  wonders: {
    4: [
      [2, 0, 4],
      [2, 3, 4],
      [2, 4, 5],
      [3, 0, 3],
      [3, 2, 2],
      [5, 1, 3],
      [5, 4, 5],
      [6, 2, 1],
      [6, 3, 0],
    ],
    6: [
      [1, 2, 4],
      [2, 4, 4],
      [2, 5, 5],
      [2, 6, 5],
      [3, 1, 3],
      [4, 2, 3],
      [4, 5, 3],
      [4, 7, 0],
      [6, 1, 2],
      [6, 4, 1],
      [6, 5, 0],
    ],
  },
};
export function mapTile(b: Board, row: number, col: number) {
  return b.tiles.filter((t) => t.r === row - 3)[col];
}
export function mapVertex(b: Board, [r, c, v]: MapPoint) {
  return mapTile(b, r, c).vertices[v];
}
export function mapEdge(b: Board, [r, c, k]: MapPoint) {
  const t = mapTile(b, r, c),
    a = t.vertices[k],
    v = t.vertices[(k + 1) % 6];
  return b.edges.find((e) => (e.a === a && e.b === v) || (e.a === v && e.b === a))!.id;
}
export const TRIBE_REWARDS: Record<4 | 6, { vp: MapPoint[]; dev: MapPoint[]; port: MapPoint[] }> = {
  4: {
    vp: [
      [0, 0, 5],
      [0, 3, 5],
      [0, 5, 5],
      [2, 7, 0],
      [4, 7, 0],
      [6, 0, 1],
      [6, 3, 2],
      [6, 5, 1],
    ],
    dev: [
      [0, 0, 3],
      [0, 5, 0],
      [6, 0, 3],
      [6, 5, 0],
    ],
    port: [
      [0, 0, 4],
      [0, 3, 4],
      [2, 7, 5],
      [4, 7, 1],
      [6, 0, 2],
      [6, 3, 1],
    ],
  },
  6: {
    vp: [
      [0, 0, 4],
      [0, 1, 4],
      [0, 3, 5],
      [0, 4, 4],
      [0, 6, 4],
      [6, 1, 2],
      [6, 3, 1],
      [6, 4, 2],
      [6, 6, 1],
      [6, 7, 1],
    ],
    dev: [
      [0, 0, 3],
      [0, 4, 5],
      [0, 7, 0],
      [6, 0, 3],
      [6, 3, 2],
      [6, 7, 0],
    ],
    port: [
      [0, 1, 5],
      [0, 3, 4],
      [0, 6, 5],
      [0, 7, 5],
      [6, 0, 2],
      [6, 1, 1],
      [6, 4, 1],
      [6, 6, 2],
    ],
  },
};
// Each neutral cloth village occupies the top or bottom corner of its hex.
export const CLOTH_VILLAGES: Record<4 | 6, [number, number, number, number][]> = {
  4: [
    [3, 1, 5, 10],
    [3, 1, 2, 9],
    [2, 3, 5, 11],
    [2, 3, 2, 8],
    [4, 3, 5, 6],
    [4, 3, 2, 3],
    [3, 4, 5, 4],
    [3, 4, 2, 5],
  ],
  6: [
    [2, 3, 5, 2],
    [2, 3, 2, 5],
    [2, 5, 5, 10],
    [2, 5, 2, 8],
    [3, 1, 5, 4],
    [3, 1, 2, 9],
    [3, 6, 5, 4],
    [3, 6, 2, 5],
    [4, 3, 5, 6],
    [4, 3, 2, 12],
    [4, 5, 5, 9],
    [4, 5, 2, 10],
  ],
};
export const PIRATE_MARKERS: Record<
  4 | 6,
  {
    homes: MapPoint[];
    ships: MapPoint[];
    beaches: MapPoint[];
    forts: MapPoint[];
    path: [number, number][];
  }
> = {
  4: {
    homes: [
      [0, 4, 2],
      [3, 4, 2],
      [6, 4, 5],
      [3, 4, 5],
    ],
    ships: [
      [0, 4, 2],
      [3, 4, 2],
      [6, 4, 4],
      [3, 4, 4],
    ],
    beaches: [
      [0, 1, 0],
      [3, 1, 2],
      [6, 1, 1],
      [3, 1, 5],
    ],
    forts: [
      [0, 0, 5],
      [4, 0, 1],
      [6, 0, 2],
      [2, 0, 0],
    ],
    path: [
      [6, 3],
      [6, 2],
      [5, 2],
      [4, 2],
      [3, 2],
      [2, 2],
      [1, 2],
      [0, 2],
      [0, 3],
      [1, 4],
      [2, 4],
      [3, 3],
      [4, 4],
      [5, 4],
    ],
  },
  6: {
    homes: [
      [0, 5, 4],
      [3, 5, 5],
      [3, 5, 2],
      [1, 6, 4],
      [6, 5, 5],
      [6, 5, 3],
    ],
    ships: [
      [0, 4, 5],
      [3, 5, 4],
      [3, 5, 2],
      [0, 5, 2],
      [6, 5, 4],
      [6, 4, 1],
    ],
    beaches: [
      [0, 2, 0],
      [2, 2, 1],
      [4, 2, 0],
      [0, 2, 2],
      [6, 2, 5],
      [6, 2, 1],
    ],
    forts: [
      [0, 0, 4],
      [2, 0, 1],
      [4, 0, 0],
      [0, 0, 2],
      [6, 0, 5],
      [6, 0, 3],
    ],
    path: [
      [6, 3],
      [5, 3],
      [4, 3],
      [3, 2],
      [2, 3],
      [1, 3],
      [0, 3],
      [0, 4],
      [1, 5],
      [2, 5],
      [3, 4],
      [4, 5],
      [5, 5],
      [6, 4],
    ],
  },
};

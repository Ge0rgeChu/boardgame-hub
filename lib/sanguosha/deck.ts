import { uniformIndex } from "../random";

export type Suit = "spade" | "heart" | "club" | "diamond";
export interface PlayingCard {
  id: string;
  name: string;
  suit: Suit;
  rank: number;
  ex: boolean;
}
export type RandomIndex = (size: number) => number;
export const RULESET = "classic-standard-active-skills-v4";
// Factual card inventory, independently represented by suit/rank groups.
// Sources and edition decisions: docs/SANGUOSHA_RULES.md.
const inventory: [string, string, string, string, string][] = [
  [
    "slash",
    "7 8 8 9 9 10 10",
    "10 10 11",
    "2 3 4 5 6 7 8 8 9 9 10 10 11 11",
    "6 7 8 9 10 13",
  ],
  ["jink", "", "2 2 13", "", "2 2 3 4 5 6 7 8 9 10 11 11"],
  ["peach", "", "3 4 6 7 8 9 12", "", "12"],
  ["crossbow", "", "", "1", "1"],
  ["double_sword", "2", "", "", ""],
  ["qinggang_sword", "6", "", "", ""],
  ["blade", "5", "", "", ""],
  ["spear", "12", "", "", ""],
  ["axe", "", "", "", "5"],
  ["halberd", "", "", "", "12"],
  ["kylin_bow", "", "5", "", ""],
  ["eight_diagram", "2", "", "2", ""],
  ["jueying", "5", "", "", ""],
  ["dilu", "", "", "5", ""],
  ["zhuahuangfeidian", "", "13", "", ""],
  ["chitu", "", "5", "", ""],
  ["dayuan", "13", "", "", ""],
  ["zixing", "", "", "", "13"],
  ["amazing_grace", "", "3 4", "", ""],
  ["god_salvation", "", "1", "", ""],
  ["savage_assault", "7 13", "", "7", ""],
  ["archery_attack", "", "1", "", ""],
  ["duel", "1", "", "1", "1"],
  ["ex_nihilo", "", "7 8 9 11", "", ""],
  ["snatch", "3 4 11", "", "", "3 4"],
  ["dismantlement", "3 4 12", "12", "3 4", ""],
  ["collateral", "", "", "12 13", ""],
  ["nullification", "11", "", "12 13", ""],
  ["indulgence", "6", "6", "6", ""],
  ["lightning", "1", "", "", ""],
];
export function createDeck(includeEx = true): PlayingCard[] {
  const result: PlayingCard[] = [];
  const suits: Suit[] = ["spade", "heart", "club", "diamond"];
  for (const [name, ...groups] of inventory)
    groups.forEach((ranks, index) => {
      for (const rank of ranks.split(" ").filter(Boolean).map(Number))
        result.push({
          id: `std-${result.length + 1}`,
          name,
          suit: suits[index],
          rank,
          ex: false,
        });
    });
  if (includeEx)
    (
      [
        ["ice_sword", "spade", 2],
        ["renwang_shield", "club", 2],
        ["lightning", "heart", 12],
        ["nullification", "diamond", 12],
      ] as const
    ).forEach(([name, suit, rank], index) =>
      result.push({ id: `ex-${index + 1}`, name, suit, rank, ex: true }),
    );
  return result;
}
export function shuffled<T>(
  items: readonly T[],
  random: RandomIndex = uniformIndex,
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = random(i + 1);
    if (!Number.isInteger(j) || j < 0 || j > i)
      throw new Error("Invalid random index");
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export const isRed = (card: { suit: string; color?: string }) =>
  card.color
    ? card.color === "red"
    : card.suit === "heart" || card.suit === "diamond";
export const isBlack = (card: { suit: string; color?: string }) =>
  card.color
    ? card.color === "black"
    : card.suit === "spade" || card.suit === "club";
export type Role = "lord" | "loyalist" | "rebel" | "renegade";
/** Canonical single-renegade setup, except ten players where there are two. */
export const ROLE_COUNTS: Record<
  number,
  readonly [number, number, number, number]
> = {
  4: [1, 1, 1, 1],
  5: [1, 1, 2, 1],
  6: [1, 1, 3, 1],
  7: [1, 2, 3, 1],
  8: [1, 2, 4, 1],
  9: [1, 3, 4, 1],
  10: [1, 3, 4, 2],
};
export function rolesFor(count: number): Role[] {
  const counts = ROLE_COUNTS[count];
  if (!counts) throw new Error("身份局支持 4–10 人");
  return (["lord", "loyalist", "rebel", "renegade"] as const).flatMap(
    (role, index) => Array<Role>(counts[index]).fill(role),
  );
}

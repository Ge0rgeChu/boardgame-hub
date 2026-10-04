import assert from "node:assert/strict";
import { type PlayingCard } from "../lib/sanguosha/deck";
import {
  createGame,
  applyAction,
  type Game,
  type Action,
} from "../lib/sanguosha/engine";
let serial = 0;
export const seats = Array.from({ length: 5 }, (_, i) => ({
  id: `p${i}`,
  name: `玩家${i}`,
}));
export const fixed = () => 0;
export function fixture() {
  const g = createGame(seats, true, fixed);
  g.players.sort((a, b) => a.id.localeCompare(b.id));
  g.players.forEach((p, i) => {
    p.role = (["lord", "rebel", "loyalist", "rebel", "renegade"] as const)[i];
    p.hand = [];
    p.equipment = {};
    p.judging = [];
    p.hp = p.maxHp = i === 0 ? 5 : 4;
  });
  g.deck = Object.keys(g.cards);
  g.discard = [];
  g.processing = [];
  g.market = [];
  g.turn = "p0";
  g.phase = "play";
  g.tasks = [];
  g.pending = null;
  g.events = [];
  return g;
}
export function give(
  g: Game,
  who: string,
  name: string,
  filter: (c: PlayingCard) => boolean = () => true,
) {
  const id = g.deck.find(
    (id) => g.cards[id].name === name && filter(g.cards[id]),
  );
  assert.ok(id, `missing ${name}`);
  g.deck.splice(g.deck.indexOf(id), 1);
  g.players.find((p) => p.id === who)!.hand.push(id);
  return id;
}
export function equip(
  g: Game,
  who: string,
  name: string,
  slot: "weapon" | "armor" | "offensive" | "defensive",
) {
  const id = give(g, who, name),
    p = g.players.find((p) => p.id === who)!;
  p.hand.splice(p.hand.indexOf(id), 1);
  p.equipment[slot] = id;
  return id;
}
export function putJudgment(g: Game, who: string, name: string) {
  const id = give(g, who, name),
    p = g.players.find((p) => p.id === who)!;
  p.hand.splice(p.hand.indexOf(id), 1);
  p.judging.push(id);
  return id;
}
export function top(g: Game, predicate: (c: PlayingCard) => boolean) {
  const i = g.deck.findIndex((id) => predicate(g.cards[id]));
  assert.ok(i >= 0);
  const id = g.deck.splice(i, 1)[0];
  g.deck.unshift(id);
  return id;
}
export function act(g: Game, actor: string, action: Action) {
  return applyAction(
    g,
    actor,
    action,
    { revision: g.revision, requestId: `test-request-${++serial}` },
    fixed,
  );
}
export function nullPass(g: Game) {
  let n = 0;
  while (g.pending?.kind === "nullify") {
    assert.ok(++n < 100);
    g = act(g, g.pending.actor, { type: "pass" });
  }
  return g;
}
export function rescuePass(g: Game) {
  let n = 0;
  while (g.pending?.kind === "rescue") {
    assert.ok(++n < 100);
    g = act(g, g.pending.actor, { type: "pass" });
  }
  return g;
}

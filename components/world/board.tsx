"use client";
import {
  TrainFront,
  Sun,
  Droplets,
  Mail,
  Sparkles,
  Flag,
  TreePine,
  LockKeyhole,
  ShieldAlert,
  Coins,
  Hotel,
  House,
  ArrowLeft,
  Dices,
  KeyRound,
} from "lucide-react";
import { SPACES, GROUPS, PLAYER_COLORS, coordinate, money } from "@/lib/world/data";
import type { View } from "@/lib/world/game";
import { DicePair } from "../table-motion";
export const TokenIcon = ({ token, size = 32 }: { token: number; size?: number }) => {
  const index = Number.isInteger(token) && token >= 0 && token < 6 ? token : 0;
  return (
    <span
      className="world-token-figure"
      aria-hidden="true"
      style={
        {
          "--token-size": `${size}px`,
          "--token-position": `${(index % 3) * 50}% ${Math.floor(index / 3) * 100}%`,
        } as React.CSSProperties
      }
    />
  );
};
export function SpaceIcon({
  id,
  size = 19,
  jail = false,
}: {
  id: number;
  size?: number;
  jail?: boolean;
}) {
  const s = SPACES[id],
    I =
      jail && [4, 30, 38].includes(id)
        ? ShieldAlert
        : s.kind === "rail"
          ? TrainFront
          : s.kind === "utility"
            ? id === 12
              ? Sun
              : Droplets
            : s.kind === "chance"
              ? jail
                ? KeyRound
                : Sparkles
              : s.kind === "chest"
                ? jail
                  ? Coins
                  : Mail
                : s.kind === "start"
                  ? Flag
                  : s.kind === "parking"
                    ? TreePine
                    : s.kind === "jail"
                      ? LockKeyhole
                      : s.kind === "go-jail"
                        ? ShieldAlert
                        : s.kind === "tax"
                          ? Coins
                          : House;
  return <I size={size} strokeWidth={1.7} />;
}
// The two corner tracks are 1.6 units wide; the nine other tracks are one unit.
const axisCenter = (n: number) => ((n === 0 ? 0.8 : n === 10 ? 11.4 : n + 1.1) / 12.2) * 100;
type Props = {
  g: View;
  selected: number;
  onSelect: (id: number) => void;
  positions: number[];
  moving: number | null;
  dice: number[];
  rolling: boolean;
  onDraw: () => void;
  drawReady: boolean;
  guideDraw?: boolean;
};
export default function WorldBoard({
  g,
  selected,
  onSelect,
  positions,
  moving,
  dice,
  rolling,
  onDraw,
  drawReady,
  guideDraw,
}: Props) {
  const legacy = g.j?.version === 1,
    balanced = g.j?.version === 2;
  const spaces = SPACES.map((s) =>
    balanced
      ? {
          ...s,
          name:
            s.kind === "chance"
              ? "机会"
              : s.kind === "chest"
                ? "命运"
                : s.id === 10
                  ? "监狱 / 探访"
                  : s.id === 30
                    ? "前往监狱"
                    : s.name,
        }
      : !legacy
        ? s
        : [4, 38].includes(s.id)
          ? { ...s, name: "前往监狱", kind: "go-jail" as const }
          : s.id === 10
            ? { ...s, name: "监狱 / 探访" }
            : s.id === 30
              ? { ...s, name: "入狱·超级牢" }
              : s.kind === "chance"
                ? { ...s, name: "逃脱骰" }
                : s.kind === "chest"
                  ? { ...s, name: "抢劫骰" }
                  : s,
  );
  return (
    <div className="world-board paper-board" aria-label="世界巡游，四十格纸质棋盘">
      <div className="world-board-center paper-center">
        <i className="paper-fold horizontal" aria-hidden="true" />
        <i className="paper-fold vertical" aria-hidden="true" />
        <div className="paper-board-title">
          <span>棋牌室 · 地产交易游戏</span>
          <h2>世界巡游</h2>
          <b>WORLD TOUR</b>
        </div>
        {(["chance", "chest"] as const).map((deck) => {
          const active = drawReady && g.draw === deck,
            title = balanced
              ? deck === "chance"
                ? "机会"
                : "命运"
              : legacy
                ? deck === "chance"
                  ? "逃脱骰"
                  : "抢劫骰"
                : deck === "chance"
                  ? "旅行奇遇"
                  : "城市来信";
          return (
            <button
              key={deck}
              className={`paper-deck ${deck} ${active ? "ready" : ""} ${active && guideDraw ? "guide-emphasis" : ""}`}
              onClick={() => (active ? onDraw() : onSelect(deck === "chance" ? 7 : 2))}
              aria-label={active ? `${legacy ? "投掷" : "翻开"}${title}` : `查看${title}规则`}
            >
              <span className="paper-deck-face">
                {legacy ? (
                  deck === "chance" ? (
                    <Dices />
                  ) : (
                    <Coins />
                  )
                ) : deck === "chance" ? (
                  <b>?</b>
                ) : (
                  <Mail />
                )}
                <strong>{title}</strong>
                <small>{active ? (legacy ? "点击掷骰" : "点击翻开") : "点击查看规则"}</small>
              </span>
              <span className="paper-deck-caption">
                {legacy
                  ? deck === "chance"
                    ? "½ 抽牌 · ½ 入狱"
                    : "⅔ 得现金 · ⅓ 入狱"
                  : `${g.deckCounts[deck]} 张 · ${active ? "轮到你抽牌" : "牌堆"}`}
              </span>
            </button>
          );
        })}
        <div className="paper-dice-area">
          <DicePair values={dice} rolling={rolling} />
          <span>
            {rolling
              ? "骰子正在落定…"
              : dice.length
                ? `${dice[0]} + ${dice[1]} = ${dice[0] + dice[1]}`
                : "等待掷骰"}
          </span>
        </div>
        <div className="paper-board-imprint">
          <b>经过启程广场</b>
          <strong>领取 $200</strong>
          <span>
            {balanced
              ? "踩地建设 · 机会与命运"
              : legacy
                ? "踩地建设 · 同色整组租金 ×2"
                : "2–6 位玩家 · 最后未破产者获胜"}
          </span>
        </div>
      </div>
      {spaces.map((s) => {
        const pos = coordinate(s.id),
          d = g.deeds[s.id],
          owner = d?.owner,
          color = s.group === undefined ? "#a6b6a3" : GROUPS[s.group].color,
          edge = s.id < 10 ? "south" : s.id < 20 ? "west" : s.id < 30 ? "north" : "east";
        return (
          <button
            key={s.id}
            className={`world-tile ${s.kind === "start" ? "world-start" : s.kind} edge-${edge} ${s.id % 10 === 0 ? "corner" : ""} ${selected === s.id ? "selected" : ""} ${d?.mortgaged ? "mortgaged" : ""} ${moving !== null && positions[moving] === s.id ? "walking" : ""}`}
            data-world-tile={s.id}
            style={
              {
                gridColumn: pos.x + 1,
                gridRow: pos.y + 1,
                "--district": color,
                "--owner":
                  owner !== null && owner !== undefined
                    ? PLAYER_COLORS[g.players[owner].color]
                    : "transparent",
              } as React.CSSProperties
            }
            onClick={() => onSelect(s.id)}
            aria-label={`${s.name}${s.price ? `，售价 ${s.price}` : ""}${owner !== null && owner !== undefined ? `，属于${g.players[owner].name}` : ""}`}
          >
            <span className="paper-cell-print">
              <i className="world-district-stripe" />
              <strong>{s.name}</strong>
              {s.kind !== "street" &&
                (s.kind === "chance" && !legacy ? (
                  <b className="paper-question">?</b>
                ) : s.kind === "start" ? (
                  <ArrowLeft />
                ) : (
                  <SpaceIcon id={s.id} jail={legacy} />
                ))}
              <small>
                {s.price
                  ? `$${money(s.price)}`
                  : s.kind === "start"
                    ? "领取 $200"
                    : s.kind === "tax"
                      ? `缴纳 $${s.amount}`
                      : s.kind === "jail"
                        ? legacy
                          ? "路过抽 1 牌"
                          : "探访 / 监狱"
                        : s.kind === "parking"
                          ? "免费休息"
                          : s.kind === "go-jail"
                            ? legacy && s.id === 30
                              ? "落点入普通监狱"
                              : "直接入狱"
                            : s.kind === "chance"
                              ? legacy
                                ? "抽牌或入狱"
                                : balanced
                                  ? "翻开机会"
                                  : "旅行奇遇"
                              : legacy
                                ? "奖金或入狱"
                                : balanced
                                  ? "翻开命运"
                                  : "城市来信"}
              </small>
              {d && d.level > 0 && (
                <span className="world-buildings">
                  {d.level === 5 ? (
                    <Hotel size={14} />
                  ) : (
                    Array.from({ length: d.level }, (_, i) => <House key={i} size={10} />)
                  )}
                </span>
              )}
              {d?.mortgaged && <span className="world-mortgage-mark">抵押</span>}
              <span className="world-owner-dot" />
            </span>
          </button>
        );
      })}
      <div className="world-token-layer" aria-hidden="true">
        {g.players.map((p, i) => {
          if (p.out) return null;
          const at = positions[i] ?? p.position,
            xy = coordinate(at),
            peers = g.players
              .map((p, j) => (!p.out && (positions[j] ?? p.position) === at ? j : -1))
              .filter((n) => n >= 0),
            slot = peers.indexOf(i),
            columns = Math.min(at % 10 === 0 || xy.x === 0 || xy.x === 10 ? 3 : 2, peers.length);
          return (
            <div
              key={p.id}
              data-stacked={peers.length > 1 || undefined}
              className={`world-token ${g.j?.prison[i] ? "in-prison" : ""} ${moving === i ? "moving" : ""} ${g.current === i ? "current" : ""}`}
              style={
                {
                  left: `${axisCenter(xy.x)}%`,
                  top: `${axisCenter(xy.y)}%`,
                  "--pawn-size":
                    peers.length > 3 ? "3.3cqw" : peers.length > 1 ? "3.8cqw" : "4.6cqw",
                  "--token-offset": `${((slot % columns) - (columns - 1) / 2) * 2.9}cqw`,
                  "--token-offset-y": `${(Math.floor(slot / columns) - (Math.ceil(peers.length / columns) - 1) / 2) * 3.5}cqw`,
                  "--piece": PLAYER_COLORS[p.color],
                } as React.CSSProperties
              }
            >
              <TokenIcon token={p.token} />
              <small>{p.name.slice(0, 2)}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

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
import { DicePair } from "../isle/table-motion";
import { useLang, useT } from "@/lib/i18n/react";
import { worldCards, type WorldCardKey } from "@/lib/world/card-text";
import { worldUi } from "@/lib/world/ui";
import { useLayoutEffect, useRef } from "react";

/**
 * English space names can hold a word wider than its cell (Copenhagen,
 * Montmartre), or wrap onto so many lines that the caption below is pushed
 * out (Jail / Just Visiting). Shrink just those names until they fit.
 * Chinese names always fit, so they are left alone.
 */
function fitNames(board: HTMLElement) {
  board.querySelectorAll<HTMLElement>(".paper-cell-print > strong").forEach((name) => {
    name.style.removeProperty("font-size");
    const room = name.parentElement!.clientWidth * 0.94;
    name.style.width = "min-content";
    const need = name.getBoundingClientRect().width;
    name.style.removeProperty("width");
    let size = parseFloat(getComputedStyle(name).fontSize);
    if (room > 0 && need > room) {
      size = Math.floor((size * room * 100) / need) / 100;
      name.style.fontSize = `${size}px`;
    }
    const cell = name.parentElement!;
    for (let i = 0; i < 8 && cell.scrollHeight > cell.clientHeight + 1; i++) {
      size = Math.floor(size * 90) / 100;
      name.style.fontSize = `${size}px`;
    }
  });
}
function useFittedNames(active: boolean, names: string) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const board = ref.current;
    if (!board || !active) return;
    const fit = () => fitNames(board);
    fit();
    void document.fonts?.ready.then(fit);
    const watch = new ResizeObserver(fit);
    watch.observe(board);
    return () => {
      watch.disconnect();
      board
        .querySelectorAll<HTMLElement>(".paper-cell-print > strong")
        .forEach((name) => name.style.removeProperty("font-size"));
    };
  }, [active, names]);
  return ref;
}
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
  const { lang } = useLang(),
    t = useT(worldUi),
    tc = useT(worldCards),
    jailSpace = (name: string) => tc(`world.jailSpace.${name}` as WorldCardKey);
  const spaces = SPACES.map((s) => ({
    ...s,
    name: tc(`world.space.${s.id}` as WorldCardKey),
  })).map((s) =>
    balanced
      ? {
          ...s,
          name:
            s.kind === "chance"
              ? jailSpace("chance")
              : s.kind === "chest"
                ? jailSpace("chest")
                : s.id === 10
                  ? jailSpace("jail")
                  : s.id === 30
                    ? jailSpace("goJail")
                    : s.name,
        }
      : !legacy
        ? s
        : [4, 38].includes(s.id)
          ? { ...s, name: jailSpace("goJail"), kind: "go-jail" as const }
          : s.id === 10
            ? { ...s, name: jailSpace("jail") }
            : s.id === 30
              ? { ...s, name: t("world.ui.board.superJail") }
              : s.kind === "chance"
                ? { ...s, name: jailSpace("escape") }
                : s.kind === "chest"
                  ? { ...s, name: jailSpace("heist") }
                  : s,
  );
  const boardRef = useFittedNames(lang !== "zh", spaces.map((s) => s.name).join("|"));
  return (
    <div className="world-board paper-board" ref={boardRef} aria-label={t("world.ui.board.aria")}>
      <div className="world-board-center paper-center">
        <i className="paper-fold horizontal" aria-hidden="true" />
        <i className="paper-fold vertical" aria-hidden="true" />
        <div className="paper-board-title">
          <span>{t("world.ui.board.kicker")}</span>
          <h2>{t("world.ui.board.title")}</h2>
          {lang === "zh" && <b>WORLD TOUR</b>}
        </div>
        {(["chance", "chest"] as const).map((deck) => {
          const active = drawReady && g.draw === deck,
            title = balanced
              ? jailSpace(deck)
              : legacy
                ? jailSpace(deck === "chance" ? "escape" : "heist")
                : tc(deck === "chance" ? "world.space.7" : "world.space.2");
          return (
            <button
              key={deck}
              className={`paper-deck ${deck} ${active ? "ready" : ""} ${active && guideDraw ? "guide-emphasis" : ""}`}
              onClick={() => (active ? onDraw() : onSelect(deck === "chance" ? 7 : 2))}
              aria-label={
                active
                  ? t(legacy ? "world.ui.board.rollDie" : "world.ui.board.drawDeck", { title })
                  : t("world.ui.board.deckRules", { title })
              }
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
                <small>
                  {active
                    ? t(legacy ? "world.ui.board.clickRoll" : "world.ui.board.clickDraw")
                    : t("world.ui.board.clickRules")}
                </small>
              </span>
              <span className="paper-deck-caption">
                {legacy
                  ? deck === "chance"
                    ? t("world.ui.board.escapeOdds")
                    : t("world.ui.board.heistOdds")
                  : t("world.ui.board.deckCount", {
                      count: g.deckCounts[deck],
                      state: t(active ? "world.ui.board.yourDraw" : "world.ui.board.pile"),
                    })}
              </span>
            </button>
          );
        })}
        <div className="paper-dice-area">
          <DicePair values={dice} rolling={rolling} />
          <span>
            {rolling
              ? t("world.ui.board.rolling")
              : dice.length
                ? `${dice[0]} + ${dice[1]} = ${dice[0] + dice[1]}`
                : t("world.ui.board.waitRoll")}
          </span>
        </div>
        <div className="paper-board-imprint">
          <b>{t("world.ui.board.passGo")}</b>
          <strong>{t("world.ui.board.collect")}</strong>
          <span>
            {balanced
              ? t("world.ui.board.imprintBalanced")
              : legacy
                ? t("world.ui.board.imprintLegacy")
                : t("world.ui.board.imprintClassic")}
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
            aria-label={`${s.name}${s.price ? t("world.ui.board.tilePrice", { price: s.price }) : ""}${owner !== null && owner !== undefined ? t("world.ui.board.tileOwner", { name: g.players[owner].name }) : ""}`}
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
                    ? t("world.ui.board.collect")
                    : s.kind === "tax"
                      ? t("world.ui.board.pay", { amount: s.amount ?? 0 })
                      : s.kind === "jail"
                        ? legacy
                          ? t("world.ui.board.visitDraw")
                          : t("world.ui.board.visiting")
                        : s.kind === "parking"
                          ? t("world.ui.board.rest")
                          : s.kind === "go-jail"
                            ? legacy && s.id === 30
                              ? t("world.ui.board.toRegularJail")
                              : t("world.ui.board.toJail")
                            : s.kind === "chance"
                              ? legacy
                                ? t("world.ui.board.cardOrJail")
                                : balanced
                                  ? t("world.ui.board.drawChance")
                                  : tc("world.space.7")
                              : legacy
                                ? t("world.ui.board.cashOrJail")
                                : balanced
                                  ? t("world.ui.board.drawFate")
                                  : tc("world.space.2")}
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
              {d?.mortgaged && (
                <span className="world-mortgage-mark">{t("world.ui.board.mortgaged")}</span>
              )}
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

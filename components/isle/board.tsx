"use client";
import { withBase } from "@/lib/base-path";
import { AdvancedBoard } from "./seafarers-advanced";
import { useId, useState } from "react";
import {
  Shield as ShieldIcon,
  House,
  Castle,
  HatGlasses,
  ArrowRightLeft,
  X,
  Anchor,
  Trees,
  Mountain,
  Wheat,
  BrickWall,
  Spool,
  ShipWheel,
  Ship,
  CloudFog,
  Gem,
  Skull,
  Sailboat,
} from "lucide-react";
import { Board as BoardType, COLOR, PLAYERS, hexPoints, type Terrain } from "@/lib/isle/board";
import { useIsleText } from "./isle-text";
import type { Building } from "@/lib/isle/game";
export const ResourceIcon = ({ type, size = 18 }: { type: Terrain; size?: number }) => {
  const Icon = {
    wood: Trees,
    brick: BrickWall,
    wool: Spool,
    grain: Wheat,
    ore: Mountain,
    desert: CompassIcon,
    sea: ShipWheel,
    gold: Gem,
    fog: CloudFog,
  }[type];
  return <Icon size={size} />;
};
const CompassIcon = Anchor;
const PORT_COLOR = {
  wood: "#5ac68e",
  brick: "#f1916f",
  wool: "#d1e782",
  grain: "#f4c657",
  ore: "#95b9e7",
  any: "#edcf94",
};
export type BoardGuideTarget = { type: string; at?: number };
export default function Board({
  sea,
  edgeLabel,
  board,
  buildings = {},
  roads = {},
  colors = PLAYERS,
  marks,
  robber = -1,
  legalVertices = [],
  legalEdges = [],
  legalTiles,
  guideTarget,
  selectRobber = false,
  onVertex,
  onEdge,
  onTile,
  selected = -1,
  producing = 0,
  producingTiles,
  preview,
  readable = false,
}: {
  sea?: import("@/lib/isle/seafarers").SeaPublic;
  edgeLabel?: string;
  readable?: boolean;
  preview?: { kind: string; at: number; player: number };
  board: BoardType;
  buildings?: Record<number, Building>;
  roads?: Record<number, number>;
  colors?: string[];
  /** Owner number → dots drawn on that owner's pieces (the two-player neutral players). */
  marks?: Record<number, number>;
  robber?: number;
  legalVertices?: number[];
  legalEdges?: number[];
  legalTiles?: number[];
  guideTarget?: BoardGuideTarget;
  selectRobber?: boolean;
  onVertex?: (id: number) => void;
  onEdge?: (id: number) => void;
  onTile?: (id: number) => void;
  selected?: number;
  producing?: number;
  producingTiles?: number[];
}) {
  const uid = useId().replace(/:/g, ""),
    { t: tx, terrain, res, lang } = useIsleText(),
    goal = tx("isle.ui.board.guideTarget");
  const kinds = ["wood", "brick", "wool", "grain", "ore", "desert"];
  const [portInfo, setPortInfo] = useState<number | null>(null);
  const shownPort = board.ports.find((p) => p.edge === portInfo);
  const target =
    guideTarget?.at === undefined
      ? null
      : ["road", "ship", "move-ship", "place-port"].includes(guideTarget.type)
        ? (() => {
            const e = board.edges[guideTarget.at!];
            if (!e) return null;
            const a = board.vertices[e.a],
              b = board.vertices[e.b];
            return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          })()
        : ["robber", "pirate"].includes(guideTarget.type)
          ? board.tiles[guideTarget.at]
          : ["city", "settlement"].includes(guideTarget.type)
            ? board.vertices[guideTarget.at]
            : null;
  const key = (e: React.KeyboardEvent, fn: () => void) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fn();
    }
  };
  return (
    <div
      className="board-surface"
      onKeyDown={(e) => {
        if (e.key === "Escape") setPortInfo(null);
      }}
    >
      <svg
        className="island-board"
        viewBox={
          board.viewBox ?? (board.tiles.length > 19 ? "-470 -490 940 980" : "-410 -372 820 744")
        }
        role="group"
        aria-label={tx("isle.ui.board.aria")}
      >
        <defs>
          <linearGradient id={`${uid}-robber`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#34414a" />
            <stop offset="1" stopColor="#0b1723" />
          </linearGradient>
          <pattern
            id={`${uid}-blocked`}
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(35)"
          >
            <path d="M0 0V14" stroke="#e5a489" strokeWidth="2" opacity=".24" />
          </pattern>
          <filter id={`${uid}-shadow`} x="-30%" y="-30%" width="160%" height="180%">
            <feDropShadow dx="0" dy="10" stdDeviation="10" floodOpacity=".32" />
          </filter>
          {board.tiles.map((t) => (
            <clipPath id={`${uid}-${t.id}`} key={t.id}>
              <polygon points={hexPoints(t.x, t.y, 60.4)} />
            </clipPath>
          ))}
        </defs>
        <g className="island-shore" aria-hidden="true">
          {board.edges
            .filter((e) => e.tiles.length === 1)
            .map((e) => {
              const a = board.vertices[e.a],
                b = board.vertices[e.b];
              return (
                <line
                  key={e.id}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#89d0c0"
                  strokeOpacity=".16"
                  strokeWidth="23"
                  strokeLinecap="round"
                />
              );
            })}
        </g>
        <g filter={`url(#${uid}-shadow)`}>
          {board.tiles.map((t) => {
            const idx = kinds.indexOf(t.resource),
              active =
                (producingTiles ? producingTiles.includes(t.id) : producing === t.number) &&
                t.id !== robber,
              clickable =
                selectRobber && t.id !== robber && (!legalTiles || legalTiles.includes(t.id));
            return (
              <g
                key={`${t.id}-${t.resource}`}
                className={`terrain sea-terrain-${t.resource} ${active ? "producing" : ""} ${clickable ? "tile-pick" : ""}`}
                onClick={() => clickable && onTile?.(t.id)}
                onKeyDown={(e) => clickable && key(e, () => onTile?.(t.id))}
              >
                <polygon
                  points={hexPoints(t.x, t.y + 5, 62)}
                  fill="#637965"
                  stroke="#c4cab1"
                  strokeWidth="1.4"
                />
                <polygon points={hexPoints(t.x, t.y, 61)} fill={COLOR[t.resource]} />
                {idx >= 0 && (
                  <image
                    href={withBase("/terrain-print.webp")}
                    x={t.x - 62 - (idx % 3) * 124}
                    y={t.y - 62 - Math.floor(idx / 3) * 124}
                    width="372"
                    height="248"
                    clipPath={`url(#${uid}-${t.id})`}
                  />
                )}
                {t.resource === "sea" && (
                  <image
                    href={withBase("/isle-sea-print.webp")}
                    x={t.x - 62}
                    y={t.y - 62}
                    width="124"
                    height="124"
                    preserveAspectRatio="xMidYMid slice"
                    opacity=".52"
                    clipPath={`url(#${uid}-${t.id})`}
                  />
                )}
                {["gold", "fog"].includes(t.resource) && (
                  <image
                    href={withBase("/seafarers-terrain.webp")}
                    x={t.x - 62 - (t.resource === "fog" ? 124 : 0)}
                    y={t.y - 62}
                    width="248"
                    height="124"
                    clipPath={`url(#${uid}-${t.id})`}
                  />
                )}
                {t.resource === "fog" && (
                  <g pointerEvents="none">
                    <circle cx={t.x} cy={t.y} r="22" fill="#e8eddfdd" />
                    <text x={t.x} y={t.y + 9} textAnchor="middle" fontSize="28" fill="#264955">
                      ?
                    </text>
                  </g>
                )}
                {t.resource === "gold" && (
                  <Gem x={t.x - 9} y={t.y - 46} size={18} fill="#f4d371" stroke="#725822" />
                )}
                {sea?.pirate === t.id && (
                  <g
                    className="sea-pirate"
                    transform={`translate(${t.x} ${t.y})`}
                    aria-label={tx("isle.ui.board.pirate")}
                  >
                    <circle r="28" fill="#183841" stroke="#ead6a0" strokeWidth="2" />
                    <Skull x={-15} y={-22} size={30} color="#f6ebc9" />
                    <Ship x={-19} y={0} size={38} color="#f6ebc9" />
                    <title>{tx("isle.ui.board.pirateTip")}</title>
                  </g>
                )}
                {t.id === robber && (
                  <g pointerEvents="none">
                    <polygon
                      points={hexPoints(t.x, t.y, 59)}
                      fill="#17233460"
                      stroke="#da9b73"
                      strokeWidth="2.4"
                    />
                    <polygon points={hexPoints(t.x, t.y, 58)} fill={`url(#${uid}-blocked)`} />
                  </g>
                )}
                <polygon
                  className="tile-outline"
                  data-tile-id={t.id}
                  aria-description={
                    guideTarget?.type === "robber" && guideTarget.at === t.id ? goal : undefined
                  }
                  role={clickable ? "button" : undefined}
                  tabIndex={clickable ? 0 : undefined}
                  aria-label={
                    clickable
                      ? tx(
                          t.resource === "sea"
                            ? "isle.ui.board.movePirate"
                            : "isle.ui.board.moveRobber",
                          {
                            terrain: terrain(t.resource),
                            number: t.number || "",
                            id: t.id,
                          },
                        )
                      : undefined
                  }
                  points={hexPoints(t.x, t.y, 60.5)}
                  fill={clickable ? "#f8d38522" : "none"}
                  stroke={clickable || active || selected === t.id ? "#ffe0a0" : "#d9d4a6"}
                  strokeWidth={clickable || active ? 3.5 : 1.4}
                />
                {t.number > 0 && (
                  <g
                    className="number-token"
                    pointerEvents="none"
                    transform={
                      t.id === robber
                        ? readable
                          ? "translate(-23 6)"
                          : "translate(-20 6)"
                        : undefined
                    }
                  >
                    <circle cx={t.x} cy={t.y + 1} r={readable ? 22 : 18} fill="#3e301b55" />
                    <circle
                      cx={t.x}
                      cy={t.y - 1}
                      r={readable ? 21 : 17.5}
                      fill="#f7f3e4"
                      stroke="#52634f"
                      strokeWidth="1.2"
                    />
                    <text
                      x={t.x}
                      y={t.y + 2}
                      textAnchor="middle"
                      fill={[6, 8].includes(t.number) ? "#ad4437" : "#333a31"}
                      fontSize={readable ? 22 : 18}
                      fontWeight="750"
                    >
                      {t.number}
                    </text>
                    <g
                      className="number-probability"
                      aria-hidden="true"
                      fill={[6, 8].includes(t.number) ? "#ad4437" : "#6a5b44"}
                    >
                      {Array.from({ length: 6 - Math.abs(7 - t.number) }, (_, i) => (
                        <circle
                          key={i}
                          cx={t.x + (i - (5 - Math.abs(7 - t.number)) / 2) * (readable ? 5 : 4.3)}
                          cy={t.y + (readable ? 11 : 8.5)}
                          r={readable ? 1.35 : 1.15}
                        />
                      ))}
                    </g>
                  </g>
                )}
                {t.id === robber && (
                  <g
                    className="robber-piece"
                    transform={`translate(${t.x + (t.number ? (readable ? 23 : 20) : 0)} ${t.y - 15})`}
                    role="img"
                    aria-label={tx("isle.ui.board.robber", { terrain: terrain(t.resource) })}
                  >
                    <g className="robber-arrival">
                      <ellipse cy="26" rx="24" ry="8" fill="#061321" opacity=".6" />
                      <ellipse
                        cy="20"
                        rx="21"
                        ry="8"
                        fill="#152332"
                        stroke="#ca9b64"
                        strokeWidth="1.7"
                      />
                      <circle r="23" fill="#233c43" stroke="#f2ead3" strokeWidth="2" />
                      <circle r="19" fill="none" stroke="#a28256" strokeOpacity=".5" />
                      <HatGlasses
                        x={-17}
                        y={-17}
                        width={34}
                        height={34}
                        stroke="#f7f0d9"
                        strokeWidth={2.2}
                      />
                      <path
                        d="M-13 15Q0 21 13 15"
                        fill="none"
                        stroke="#ba6950"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    </g>
                    <title>{tx("isle.ui.board.robberTip")}</title>
                  </g>
                )}
                {t.id === robber && (
                  <g pointerEvents="none" transform={`translate(${t.x} ${t.y + 36})`}>
                    <rect
                      x="-29"
                      y="-9"
                      width="58"
                      height="19"
                      rx="5"
                      fill="#993f2a"
                      stroke="#f1d9b2"
                    />
                    <text
                      textAnchor="middle"
                      y="5"
                      fill="#ffe2bd"
                      fontSize="13"
                      fontWeight="700"
                      letterSpacing="2"
                    >
                      {tx("isle.ui.board.blocked")}
                    </text>
                  </g>
                )}
                <title>
                  {terrain(t.resource) +
                    " · " +
                    (t.number
                      ? tx("isle.ui.board.produces", { number: t.number })
                      : tx("isle.ui.board.barren")) +
                    (t.id === robber ? tx("isle.ui.board.robbed") : "")}
                </title>
              </g>
            );
          })}
        </g>
        <AdvancedBoard board={board} sea={sea} colors={colors} />
        <g className="port-layer">
          {board.ports.map((port, i) => {
            const e = board.edges[port.edge],
              a = board.vertices[e.a],
              b = board.vertices[e.b],
              mx = (a.x + b.x) / 2,
              my = (a.y + b.y) / 2,
              len = Math.hypot(mx, my),
              x = port.x ?? mx + (mx / (len || 1)) * 80,
              y = port.y ?? my + (my / (len || 1)) * 80;
            const label =
                port.resource === "any"
                  ? tx("isle.ui.board.portAny")
                  : tx("isle.ui.board.port", { resource: res(port.resource) }),
              ratio = port.resource === "any" ? "3:1" : "2:1",
              tint = PORT_COLOR[port.resource],
              active = portInfo === port.edge;
            const toggle = () => setPortInfo(active ? null : port.edge);
            return (
              <g key={port.edge} className={`harbor ${active ? "harbor-selected" : ""}`}>
                <path
                  className="harbor-connection"
                  d={`M${a.x} ${a.y}L${x} ${y}L${b.x} ${b.y}`}
                  fill="none"
                  stroke={tint}
                  strokeWidth={active ? 3 : 1.8}
                  strokeDasharray={active ? undefined : "4 3"}
                  opacity={active ? 1 : 0.6}
                />
                <g
                  transform={`translate(${x} ${y})`}
                  className="harbor-control"
                  tabIndex={0}
                  role="button"
                  aria-expanded={active}
                  aria-controls={`${uid}-port-details`}
                  aria-label={tx("isle.ui.board.portAria", { label, ratio })}
                  onClick={toggle}
                  onKeyDown={(e) => key(e, toggle)}
                  style={{ color: tint }}
                >
                  <rect
                    className="harbor-hit-area"
                    x="-42"
                    y="-39"
                    width="84"
                    height="91"
                    rx="12"
                    fill="transparent"
                  />
                  <ellipse cy="11" rx="30" ry="7" fill={tint} opacity=".16" />
                  <g className="harbor-boat" style={{ animationDelay: -(i * 0.43) + "s" }}>
                    <path
                      d="M-27 3 Q-22 19 -7 19H12Q24 14 29 3Z"
                      fill="#90613c"
                      stroke="#f2d5a4"
                      strokeWidth="1.5"
                    />
                    <path d="M-21 9h43" stroke={tint} strokeWidth="4" />
                    <path d="M-8 5V-34" stroke="#f2d5a4" strokeWidth="2.5" />
                    <path d="M-12-27V0H-29Z" fill="#f5e4ba" />
                    <path d="M-4-30V0H27Z" fill={tint} stroke="#fff1c3" strokeWidth="1.3" />
                    <path d="M-8-37h16l-5 5H-8Z" fill={tint} />
                    <circle cx="7" cy="-13" r="14" fill="#102f37" stroke={tint} strokeWidth="2" />
                    <g transform="translate(-3 -23)" color={tint}>
                      {port.resource === "any" ? (
                        <ArrowRightLeft size={20} strokeWidth={2.4} />
                      ) : (
                        <ResourceIcon type={port.resource} size={20} />
                      )}
                    </g>
                  </g>
                  {lang === "zh" ? (
                    <>
                      <rect
                        className="harbor-label"
                        x="-39"
                        y="19"
                        width="78"
                        height="32"
                        rx="8"
                        fill="#113744"
                        stroke={tint}
                        strokeWidth="1.6"
                      />
                      <text
                        x="-17"
                        y="40"
                        fill={tint}
                        textAnchor="middle"
                        fontSize={readable ? 18 : 15}
                        fontWeight="750"
                      >
                        {port.resource === "any" ? tx("isle.ui.board.any") : res(port.resource)}
                      </text>
                      <text
                        x="18"
                        y="41"
                        fill="#fff0ce"
                        textAnchor="middle"
                        fontSize="20"
                        fontWeight="800"
                      >
                        {ratio}
                      </text>
                    </>
                  ) : (
                    (() => {
                      // English names are longer than the two-character Chinese ones:
                      // one centered line on a tag that grows with the word.
                      const name =
                          port.resource === "any" ? tx("isle.ui.board.any") : res(port.resource),
                        width = Math.max(78, Math.round(name.length * (readable ? 9.5 : 8) + 50));
                      return (
                        <>
                          <rect
                            className="harbor-label"
                            x={-width / 2}
                            y="19"
                            width={width}
                            height="32"
                            rx="8"
                            fill="#113744"
                            stroke={tint}
                            strokeWidth="1.6"
                          />
                          <text
                            x="0"
                            y="40"
                            fill={tint}
                            textAnchor="middle"
                            fontSize={readable ? 17 : 14}
                            fontWeight="750"
                          >
                            {name}
                            <tspan dx="5" fontSize="19" fontWeight="800">
                              {ratio}
                            </tspan>
                          </text>
                        </>
                      );
                    })()
                  )}
                  <title>{tx("isle.ui.board.portTip", { label, ratio })}</title>
                </g>
              </g>
            );
          })}
        </g>
        <g>
          {Object.entries(roads).map(([id, p]) => {
            const e = board.edges[+id],
              a = board.vertices[e.a],
              b = board.vertices[e.b];
            return (
              <g key={id} className="built-piece">
                <line
                  x1={a.x}
                  y1={a.y + 2}
                  x2={b.x}
                  y2={b.y + 2}
                  stroke="#172b2b"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={colors[p]}
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <line
                  x1={a.x}
                  y1={a.y - 1}
                  x2={b.x}
                  y2={b.y - 1}
                  stroke="#fff7d9"
                  strokeOpacity=".3"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                {marks?.[p] &&
                  Array.from({ length: marks[p] }, (_, i) => {
                    // Dots along the middle of the road, spaced on its own direction.
                    const offset = (i - (marks[p] - 1) / 2) * 9,
                      length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
                    return (
                      <circle
                        key={i}
                        className="duo-piece-mark"
                        cx={(a.x + b.x) / 2 + ((b.x - a.x) / length) * offset}
                        cy={(a.y + b.y) / 2 + ((b.y - a.y) / length) * offset}
                        r="2.3"
                      />
                    );
                  })}
              </g>
            );
          })}
        </g>
        <g>
          {Object.entries(sea?.ships ?? {}).map(([id, p]) => {
            const e = board.edges[+id],
              a = board.vertices[e.a],
              b = board.vertices[e.b];
            return (
              <g
                key={id}
                className="sea-ship built-piece"
                transform={`translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2})`}
              >
                <circle r="17" fill="#163e48" stroke={colors[p]} strokeWidth="2" />
                {sea?.advanced?.warships?.includes(+id) ? (
                  <ShieldIcon x={-12} y={-15} size={24} fill={colors[p]} stroke="#faf1d4" />
                ) : (
                  <Sailboat
                    x={-15}
                    y={-16}
                    size={30}
                    fill={colors[p]}
                    stroke="#faf1d4"
                    strokeWidth={1.5}
                  />
                )}
                <title>{tx("isle.ui.board.ship", { n: p + 1 })}</title>
              </g>
            );
          })}
        </g>
        <g>
          {legalEdges.map((id) => {
            const e = board.edges[id],
              a = board.vertices[e.a],
              b = board.vertices[e.b];
            return (
              <g
                key={id}
                className="legal-road"
                aria-description={
                  guideTarget?.type === "road" && guideTarget.at === id ? goal : undefined
                }
                role="button"
                tabIndex={0}
                aria-label={`${edgeLabel ?? tx("isle.ui.piece.road")} ${id}`}
                onClick={() => onEdge?.(id)}
                onKeyDown={(e) => key(e, () => onEdge?.(id))}
              >
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#f6d891"
                  strokeWidth="5"
                  strokeDasharray="5 5"
                  strokeLinecap="round"
                />
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="transparent"
                  strokeWidth={readable ? 30 : 24}
                />
                <circle
                  cx={(a.x + b.x) / 2}
                  cy={(a.y + b.y) / 2}
                  r={readable ? 27 : 16}
                  fill="transparent"
                />
              </g>
            );
          })}
        </g>
        <g>
          {Object.entries(buildings).map(([id, b]) => {
            const v = board.vertices[+id],
              Icon = b.level === 2 ? Castle : House;
            return (
              <g
                className="built-piece"
                key={`${id}-${b.level}`}
                transform={`translate(${v.x} ${v.y})`}
              >
                <circle cy="2" r={b.level === 2 ? 15 : 12} fill="#162d31" />
                <Icon
                  x={b.level === 2 ? -15 : -12}
                  y={b.level === 2 ? -18 : -15}
                  width={b.level === 2 ? 30 : 24}
                  height={b.level === 2 ? 30 : 24}
                  fill={colors[b.owner]}
                  stroke="#fff4d2"
                  strokeWidth={1.7}
                />
                {marks?.[b.owner] &&
                  Array.from({ length: marks[b.owner] }, (_, i) => (
                    <circle
                      key={i}
                      className="duo-piece-mark"
                      cx={(i - (marks[b.owner] - 1) / 2) * 6}
                      cy="1.5"
                      r="2"
                    />
                  ))}
                <title>
                  {b.level === 2 ? tx("isle.ui.piece.city") : tx("isle.ui.piece.settlement")}
                </title>
              </g>
            );
          })}
        </g>
        <g>
          {legalVertices.map((id) => {
            const v = board.vertices[id];
            return (
              <g
                key={id}
                className="legal-vertex"
                aria-description={
                  guideTarget?.at === id && ["settlement", "city"].includes(guideTarget.type)
                    ? goal
                    : undefined
                }
                role="button"
                tabIndex={0}
                aria-label={tx(buildings[id] ? "isle.ui.board.upgrade" : "isle.ui.board.settle", {
                  id,
                  tiles: v.tiles
                    .map((t) => terrain(board.tiles[t].resource))
                    .join(lang === "zh" ? "、" : ", "),
                })}
                onClick={() => onVertex?.(id)}
                onKeyDown={(e) => key(e, () => onVertex?.(id))}
              >
                <circle cx={v.x} cy={v.y} r={readable ? 27 : 19} fill="transparent" />
                <circle
                  className="pulse-ring"
                  cx={v.x}
                  cy={v.y}
                  r="10"
                  fill="#153b40"
                  stroke="#ffe2a1"
                  strokeWidth="2"
                />
                <path
                  d={`M${v.x - 4} ${v.y}h8M${v.x} ${v.y - 4}v8`}
                  stroke="#ffe2a1"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}
        </g>
        {preview && (
          <g
            className="isle-build-ghost"
            pointerEvents="none"
            aria-label={tx("isle.ui.board.ghost")}
          >
            {["road", "ship", "port"].includes(preview.kind)
              ? (() => {
                  const e = board.edges[preview.at],
                    a = board.vertices[e.a],
                    b = board.vertices[e.b];
                  return preview.kind === "port" ? (
                    <Anchor
                      x={(a.x + b.x) / 2 - 18}
                      y={(a.y + b.y) / 2 - 18}
                      size={36}
                      fill="#f6e9c8"
                      stroke="#294b50"
                    />
                  ) : preview.kind === "ship" ? (
                    <g transform={`translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2})`}>
                      <circle
                        r="22"
                        fill="#163e48"
                        stroke="#fff3c6"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                      />
                      <Sailboat
                        x={-17}
                        y={-18}
                        size={34}
                        fill={colors[preview.player]}
                        stroke="#faf1d4"
                        strokeWidth={1.5}
                      />
                    </g>
                  ) : (
                    <>
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke="#fff3c6"
                        strokeWidth="14"
                        strokeLinecap="round"
                      />
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={colors[preview.player]}
                        strokeWidth="9"
                        strokeLinecap="round"
                      />
                    </>
                  );
                })()
              : (() => {
                  const v = board.vertices[preview.at],
                    Icon = preview.kind === "city" ? Castle : House;
                  return (
                    <g transform={"translate(" + v.x + " " + v.y + ")"}>
                      <circle
                        r="23"
                        fill="#143c43"
                        stroke="#fff3c6"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                      />
                      <Icon
                        x={-17}
                        y={-20}
                        width={34}
                        height={34}
                        fill={colors[preview.player]}
                        stroke="#fff3c6"
                      />
                    </g>
                  );
                })()}
          </g>
        )}
        {shownPort && (
          <g className="port-endpoints" pointerEvents="none">
            {[board.edges[shownPort.edge].a, board.edges[shownPort.edge].b].map((v) => (
              <circle
                key={v}
                cx={board.vertices[v].x}
                cy={board.vertices[v].y}
                r="18"
                fill="none"
                stroke={PORT_COLOR[shownPort.resource]}
                strokeWidth="3"
              />
            ))}
          </g>
        )}
        {target && (
          <g
            className="guide-board-ring"
            aria-hidden="true"
            data-guide-target={guideTarget!.at}
            pointerEvents="none"
            transform={`translate(${target.x} ${target.y})`}
          >
            <circle
              r={guideTarget!.type === "robber" ? 36 : 24}
              fill="none"
              stroke="#351f25"
              strokeWidth="8"
            />
            <circle
              className="guide-ring-pulse"
              r={guideTarget!.type === "robber" ? 36 : 24}
              fill="none"
              stroke="#ff7971"
              strokeWidth="4"
            />
            <path d="M-4-36h8l-4 6Z" fill="#ff7971" />
          </g>
        )}
      </svg>
      {shownPort && (
        <div
          className="board-port-details"
          id={`${uid}-port-details`}
          role="status"
          style={{ "--port-color": PORT_COLOR[shownPort.resource] } as React.CSSProperties}
        >
          <span className="port-detail-icon">
            {shownPort.resource === "any" ? (
              <ArrowRightLeft size={26} />
            ) : (
              <ResourceIcon type={shownPort.resource} size={26} />
            )}
          </span>
          <div>
            <strong>
              {shownPort.resource === "any"
                ? tx("isle.ui.bank.rate3")
                : tx("isle.ui.bank.rate2", { resource: res(shownPort.resource) })}
            </strong>
            <p>
              {shownPort.resource === "any"
                ? tx("isle.ui.board.rule3")
                : tx("isle.ui.board.rule2", { resource: res(shownPort.resource) })}
            </p>
            <small>{tx("isle.ui.board.portWhere")}</small>
          </div>
          <button aria-label={tx("isle.ui.board.closePort")} onClick={() => setPortInfo(null)}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

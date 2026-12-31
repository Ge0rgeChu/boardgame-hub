"use client";
import {
  Anchor,
  BookOpen,
  Castle,
  Flag,
  Landmark,
  Library,
  Spool,
  Star,
  Swords,
  TowerControl,
  Waypoints,
} from "lucide-react";
import type { Board as BoardType } from "@/lib/isle/board";
import { RESOURCES, PLAYERS } from "@/lib/isle/board";
import type { SeaPublic } from "@/lib/isle/seafarers";
import { advanced, WONDERS, wonderEligible, type WonderId } from "@/lib/isle/seafarers-advanced";
import { fortressRoute } from "@/lib/isle/seafarers-pirates";
import { canAfford, type GameView, type Action } from "@/lib/isle/game";
import { ResourceIcon } from "./board";
import { Dice } from "./table-motion";
import { useIsleText } from "./isle-text";
import type { IsleTextKey } from "@/lib/isle/text";
const icons = {
  wall: Castle,
  bridge: Waypoints,
  theater: Landmark,
  castle: Castle,
  monument: Landmark,
  lighthouse: TowerControl,
  library: Library,
};
export function AdvancedBoard({
  board,
  sea,
  colors,
}: {
  board: BoardType;
  sea?: SeaPublic;
  colors: string[];
}) {
  const { t, res } = useIsleText();
  const a = sea?.advanced;
  if (!a) return null;
  return (
    <g className="sea-special-markers" pointerEvents="none">
      {a.fleetPath && (
        <g className="sea-fleet-track">
          {a.fleetPath.map((id, i) => {
            const t = board.tiles[id],
              next = board.tiles[a.fleetPath![(i + 1) % a.fleetPath!.length]],
              x = t.x + (next.x - t.x) * 0.55,
              y = t.y + (next.y - t.y) * 0.55,
              angle = (Math.atan2(next.y - t.y, next.x - t.x) * 180) / Math.PI;
            return (
              <g key={id}>
                <line
                  x1={t.x}
                  y1={t.y}
                  x2={next.x}
                  y2={next.y}
                  stroke="#ddce9f"
                  strokeWidth="2"
                  strokeDasharray="5 6"
                  opacity=".65"
                />
                <path
                  d="M-5-4L2 0-5 4"
                  transform={`translate(${x} ${y}) rotate(${angle})`}
                  fill="none"
                  stroke="#f3dfac"
                  strokeWidth="2.5"
                />
                {a.fleetSkip === id && (
                  <text x={t.x} y={t.y + 9} textAnchor="middle" fontSize="25" fill="#f7e1a9">
                    !
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}
      {a.rewards
        ?.filter((r) => r.owner === undefined)
        .map((r) => {
          const e = board.edges[r.edge],
            v = board.vertices[e.a],
            w = board.vertices[e.b],
            Icon = r.kind === "vp" ? Star : r.kind === "dev" ? BookOpen : Anchor;
          return (
            <g
              key={r.edge}
              transform={`translate(${(v.x + w.x) / 2} ${(v.y + w.y) / 2})`}
              role="img"
              aria-label={
                r.kind === "vp"
                  ? t("isle.ui.adv.rewardVp")
                  : r.kind === "dev"
                    ? t("isle.ui.adv.rewardDev")
                    : r.resource === "any"
                      ? t("isle.ui.adv.rewardPortAny")
                      : t("isle.ui.adv.rewardPort", { resource: res(r.resource!) })
              }
            >
              <circle
                r="20"
                fill={r.kind === "vp" ? "#a84835" : "#f2e9d2"}
                stroke="#cfaa62"
                strokeWidth="2"
              />
              <Icon x={-11} y={-12} size={22} color={r.kind === "vp" ? "#fff0c7" : "#244c50"} />
              {r.kind === "port" && (
                <g transform="translate(0 24)">
                  <rect x="-25" y="-9" width="50" height="17" rx="4" fill="#f2e9d2" />
                  <text textAnchor="middle" y="4" fontSize="11" fill="#244c50">
                    {r.resource === "any"
                      ? t("isle.ui.adv.portAny")
                      : t("isle.ui.adv.port", { resource: res(r.resource!) })}
                  </text>
                </g>
              )}
              <title>{t("isle.ui.adv.rewardTip")}</title>
            </g>
          );
        })}
      {a.villages?.map((v) => {
        const at = board.vertices[v.vertex];
        return (
          <g
            key={v.vertex}
            className="sea-cloth-village"
            transform={`translate(${at.x} ${at.y})`}
            role="img"
            aria-label={t("isle.ui.adv.village", {
              number: v.number,
              stock: v.stock,
              partners: v.partners.length,
            })}
          >
            <circle
              r="21"
              fill={v.stock ? "#f7e4ab" : "#dbd9cc"}
              stroke="#745d34"
              strokeWidth="2"
            />
            <text
              y="5"
              textAnchor="middle"
              fontSize="21"
              fontWeight="700"
              fill={[6, 8].includes(v.number) ? "#a84835" : "#284a4d"}
            >
              {v.number}
            </text>
            <rect x="20" y="-12" width="36" height="24" rx="5" fill="#f3eedc" stroke="#745d34" />
            <Spool x={23} y={-8} size={15} color="#745d34" />
            <text x="46" y="5" textAnchor="middle" fontSize="14" fill="#284a4d">
              {v.stock}
            </text>
            {v.partners.map((p, i) => (
              <circle
                key={p}
                cx={(i - (v.partners.length - 1) / 2) * 10}
                cy="25"
                r="4"
                fill={colors[p]}
                stroke="#fff3d2"
              />
            ))}
            <title>{t("isle.ui.adv.villageTip")}</title>
          </g>
        );
      })}
      {a.forts?.map((f) => {
        const at = board.vertices[f.vertex],
          beach = board.vertices[f.beach];
        return (
          <g key={f.owner}>
            <g transform={`translate(${beach.x} ${beach.y})`}>
              <circle r="17" fill="#f4ecd5" stroke={colors[f.owner]} strokeWidth="4" />
              <Flag x={-10} y={-11} size={20} color="#274c51" />
              <title>{t("isle.ui.adv.beach", { n: f.owner + 1 })}</title>
            </g>
            {f.health > 0 && (
              <g
                transform={`translate(${at.x} ${at.y})`}
                role="img"
                aria-label={t("isle.ui.adv.fort", { n: f.owner + 1, count: f.health })}
              >
                <circle r="24" fill="#253e43" stroke={colors[f.owner]} strokeWidth="4" />
                <Castle x={-17} y={-22} size={34} color="#f4ecd5" />
                {[0, 1, 2].map((i) => (
                  <rect
                    key={i}
                    x={-14 + i * 10}
                    y="15"
                    width="8"
                    height="7"
                    rx="1"
                    fill={i < f.health ? colors[f.owner] : "#667576"}
                  />
                ))}
                <title>{t("isle.ui.adv.fortTip")}</title>
              </g>
            )}
          </g>
        );
      })}
      {a.markers &&
        (["wall", "bridge", "lighthouse"] as const).flatMap((kind) =>
          a.markers![kind].map((id) => {
            const v = board.vertices[id],
              Icon = icons[kind];
            return (
              <g key={kind + id} transform={`translate(${v.x} ${v.y})`}>
                <rect
                  x="-15"
                  y="-15"
                  width="30"
                  height="30"
                  rx="5"
                  fill="#f5e7c6"
                  stroke="#9a793e"
                  strokeWidth="2"
                />
                <Icon x={-11} y={-11} size={22} color="#294d50" />
                <title>
                  {t("isle.ui.adv.marker", {
                    wonder: t(`isle.wonder.${kind}` as IsleTextKey),
                  })}
                </title>
              </g>
            );
          }),
        )}
    </g>
  );
}
export function AdvancedPanel({
  g,
  send,
  busy,
  guide,
}: {
  g: GameView;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
  guide?: Action;
}) {
  const { t, res } = useIsleText();
  const a = advanced(g);
  if (!a) return null;
  const mine = g.self === g.current && g.phase === "main",
    me = g.players[g.self],
    battle = a.battle;
  const emphasize = (type: string, id?: WonderId) =>
    guide?.type === type && (!id || guide.wonderId === id) ? " guide-emphasis" : "";
  return (
    <section className="sea-advanced-panel" aria-label={t("isle.ui.adv.progress")}>
      {a.villages && (
        <>
          <div className="sea-panel-heading">
            <Spool />
            <strong>{t("isle.ui.adv.cloth")}</strong>
            <span>
              {t("isle.ui.adv.soldOut", { count: a.villages.filter((v) => !v.stock).length })}
            </span>
          </div>
          <div className="sea-progress-roster">
            {g.players.map((p, i) => (
              <div key={p.id} style={{ borderColor: PLAYERS[p.color] }}>
                <strong>{i === g.self ? t("isle.ui.you") : p.name}</strong>
                <span>
                  {t("isle.ui.adv.clothCount", {
                    cloth: a.cloth?.[i] ?? 0,
                    points: Math.floor((a.cloth?.[i] ?? 0) / 2),
                  })}
                </span>
                <small>
                  {t("isle.ui.adv.partners", {
                    count: a.villages!.filter((v) => v.partners.includes(i)).length,
                  })}
                </small>
              </div>
            ))}
          </div>
          <p>{t("isle.ui.adv.clothRule")}</p>
        </>
      )}
      {a.forts && (
        <>
          <div className="sea-panel-heading">
            <Swords />
            <strong>{t("isle.scenario.pirates")}</strong>
            <span>{t("isle.ui.adv.piratesGoal")}</span>
          </div>
          <div className="sea-progress-roster">
            {g.players.map((p, i) => {
              const f = a.forts?.[i];
              return (
                <div key={p.id} style={{ borderColor: PLAYERS[p.color] }}>
                  <strong>{i === g.self ? t("isle.ui.you") : p.name}</strong>
                  <span>
                    {t("isle.ui.adv.warships", {
                      count: a.warships!.filter((id) => g.sea!.ships[id] === i).length,
                    })}
                  </span>
                  <small>
                    {f?.health
                      ? t("isle.ui.adv.fortLeft", { count: f.health })
                      : t("isle.ui.adv.fortTaken")}
                  </small>
                </div>
              );
            })}
          </div>
          {battle && (
            <div className={"sea-battle-result " + battle.result} key={battle.id} role="status">
              <Dice value={battle.die} />
              <div>
                <strong>
                  {g.players[battle.player].name} ·{" "}
                  {battle.kind === "fort" ? t("isle.ui.adv.attack") : t("isle.ui.adv.defend")}
                </strong>
                <p>
                  {t("isle.ui.adv.versus", { strength: battle.strength, die: battle.die })}{" "}
                  {battle.result === "win"
                    ? t("isle.ui.adv.win")
                    : battle.result === "tie"
                      ? t("isle.ui.adv.tie")
                      : t("isle.ui.adv.lose")}
                </p>
                <small>
                  {battle.kind === "fort"
                    ? battle.result === "win"
                      ? t("isle.ui.adv.fortLeft", { count: battle.remaining ?? 0 })
                      : t("isle.ui.adv.shipsLost", { count: battle.removed.length })
                    : t("isle.ui.adv.fleetFirst")}
                </small>
              </div>
            </div>
          )}
          {mine && a.forts[g.self]?.health > 0 && fortressRoute(g, g.self) && (
            <p className="sea-important">{t("isle.ui.adv.reached")}</p>
          )}
          <p>{t("isle.ui.adv.piratesRule")}</p>
        </>
      )}
      {a.wonders && (
        <>
          <div className="sea-panel-heading">
            <Landmark />
            <strong>{t("isle.ui.adv.wonders")}</strong>
            <span>{t("isle.ui.adv.wondersGoal")}</span>
          </div>
          <div className="sea-wonder-grid">
            {a.wonders.map((w) => {
              const spec = WONDERS[w.id],
                Icon = icons[w.id],
                eligible = wonderEligible(g, g.self, w.id, me.points, me.roadLength),
                owned = w.owner === g.self,
                canBuild = owned && w.level < 4 && canAfford(me.hand!, spec.cost);
              return (
                <article key={w.id} className={owned ? "owned" : ""}>
                  <Icon className="sea-wonder-art" size={44} />
                  <div>
                    <h3>{t(`isle.wonder.${w.id}` as IsleTextKey)}</h3>
                    <small>
                      {w.owner === null
                        ? t("isle.ui.adv.unclaimed")
                        : t("isle.ui.adv.claimedBy", { name: g.players[w.owner].name })}
                    </small>
                  </div>
                  <ol aria-label={t("isle.ui.adv.level", { level: w.level })}>
                    {[1, 2, 3, 4].map((n) => (
                      <li key={n} className={w.level >= n ? "complete" : ""}>
                        {n}
                      </li>
                    ))}
                  </ol>
                  <p>{t(`isle.ui.adv.requires.${w.id}` as IsleTextKey)}</p>
                  <div className="sea-wonder-cost">
                    {RESOURCES.filter((r) => spec.cost[r]).map((r) => (
                      <span key={r} title={res(r)}>
                        <ResourceIcon type={r} />
                        {spec.cost[r]}
                      </span>
                    ))}
                    <small>{t("isle.ui.adv.perLevel")}</small>
                  </div>
                  {w.owner === null ? (
                    <button
                      className={"secondary compact" + emphasize("claim-wonder", w.id)}
                      disabled={busy || !mine || !eligible}
                      onClick={() => send({ type: "claim-wonder", wonderId: w.id })}
                    >
                      {eligible ? t("isle.ui.adv.claim") : t("isle.ui.adv.notYet")}
                    </button>
                  ) : owned ? (
                    <button
                      className={"primary compact" + emphasize("build-wonder", w.id)}
                      disabled={busy || !mine || !canBuild}
                      onClick={() => send({ type: "build-wonder", wonderId: w.id })}
                    >
                      {w.level === 4
                        ? t("isle.ui.adv.done")
                        : t("isle.ui.adv.buildLevel", { level: w.level + 1 })}
                    </button>
                  ) : (
                    <span className="sea-wonder-taken">
                      {t("isle.ui.adv.builtBy", { name: g.players[w.owner].name })}
                    </span>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
      {a.rewards && (
        <p className="sea-reward-key">
          <Star size={18} /> {t("isle.ui.adv.keyVp")} <BookOpen size={18} />{" "}
          {t("isle.ui.adv.keyDev")} <Anchor size={18} /> {t("isle.ui.adv.keyPort")}
        </p>
      )}
      {a.heldPorts?.[g.self]?.length ? (
        <p>{t("isle.ui.adv.heldPorts", { count: a.heldPorts[g.self].length })}</p>
      ) : null}
    </section>
  );
}

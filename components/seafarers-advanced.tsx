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
import type { Board as BoardType } from "@/lib/board";
import { LABEL, RESOURCES, PLAYERS } from "@/lib/board";
import type { SeaPublic } from "@/lib/seafarers";
import { advanced, WONDERS, wonderEligible, type WonderId } from "@/lib/seafarers-advanced";
import { fortressRoute } from "@/lib/seafarers-pirates";
import { canAfford, type GameView, type Action } from "@/lib/game";
import { ResourceIcon } from "./board";
import { Dice } from "./table-motion";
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
                  ? "部族奖励：1 分"
                  : r.kind === "dev"
                    ? "部族奖励：发展卡"
                    : `可迁移${r.resource === "any" ? "通用" : LABEL[r.resource!]}港口`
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
                    {r.resource === "any" ? "通用 3:1" : LABEL[r.resource!] + " 2:1"}
                  </text>
                </g>
              )}
              <title>船驶到此边时领取；每份奖励只能领取一次。</title>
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
            aria-label={`${v.number} 号村落，剩余 ${v.stock} 匹布，${v.partners.length} 位贸易伙伴`}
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
            <title>数字是村落产布骰点；旁边是库存，彩点代表已建立贸易的玩家。</title>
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
              <title>玩家 {f.owner + 1} 的登陆点：航线接通后可付费建村庄。</title>
            </g>
            {f.health > 0 && (
              <g
                transform={`translate(${at.x} ${at.y})`}
                role="img"
                aria-label={`玩家 ${f.owner + 1} 的要塞，剩余 ${f.health} 层防御`}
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
                <title>攻城胜利移除一层；三层移除后恢复为自己的村庄。</title>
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
                <title>{WONDERS[kind].name}建设条件位置；初始村庄不可放在这里。</title>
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
  const a = advanced(g);
  if (!a) return null;
  const mine = g.self === g.current && g.phase === "main",
    me = g.players[g.self],
    battle = a.battle;
  const emphasize = (type: string, id?: WonderId) =>
    guide?.type === type && (!id || guide.wonderId === id) ? " guide-emphasis" : "";
  return (
    <section className="sea-advanced-panel" aria-label="场景进度">
      {a.villages && (
        <>
          <div className="sea-panel-heading">
            <Spool />
            <strong>布匹贸易</strong>
            <span>售罄 {a.villages.filter((v) => !v.stock).length} / 5 个村落</span>
          </div>
          <div className="sea-progress-roster">
            {g.players.map((p, i) => (
              <div key={p.id} style={{ borderColor: PLAYERS[p.color] }}>
                <strong>{i === g.self ? "你" : p.name}</strong>
                <span>
                  {a.cloth?.[i] ?? 0} 匹布 · {Math.floor((a.cloth?.[i] ?? 0) / 2)} 分
                </span>
                <small>
                  贸易伙伴 {a.villages!.filter((v) => v.partners.includes(i)).length} 个
                </small>
              </div>
            ))}
          </div>
          <p>
            两匹布得 1 分，不计入手牌。已有 5
            个村落售罄时，本次行动结束即结算；比较总分，再比较布匹。
          </p>
        </>
      )}
      {a.forts && (
        <>
          <div className="sea-panel-heading">
            <Swords />
            <strong>海盗群岛</strong>
            <span>10 分＋夺回自己的要塞</span>
          </div>
          <div className="sea-progress-roster">
            {g.players.map((p, i) => {
              const f = a.forts?.[i];
              return (
                <div key={p.id} style={{ borderColor: PLAYERS[p.color] }}>
                  <strong>{i === g.self ? "你" : p.name}</strong>
                  <span>{a.warships!.filter((id) => g.sea!.ships[id] === i).length} 艘战船</span>
                  <small>{f?.health ? `要塞剩余 ${f.health} 层` : "已夺回要塞"}</small>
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
                  {battle.kind === "fort" ? "进攻要塞" : "防御舰队"}
                </strong>
                <p>
                  战船 {battle.strength} 对海盗 {battle.die} ·{" "}
                  {battle.result === "win" ? "获胜" : battle.result === "tie" ? "相同战力" : "落败"}
                </p>
                <small>
                  {battle.kind === "fort"
                    ? battle.result === "win"
                      ? `要塞剩余 ${battle.remaining} 层`
                      : `损失 ${battle.removed.length} 艘船`
                    : "先结算海盗，再生产资源或处理七点。"}
                </small>
              </div>
            </div>
          )}
          {mine && a.forts[g.self]?.health > 0 && fortressRoute(g, g.self) && (
            <p className="sea-important">
              航线已到达你的要塞。结束行动时将掷一颗战斗骰，自动进攻；战斗后立即交接回合。
            </p>
          )}
          <p>
            骑士升级普通船。七点不移动强盗，可从任意一位对手处偷牌。本场景没有最长路线和最大骑士军队。
          </p>
        </>
      )}
      {a.wonders && (
        <>
          <div className="sea-panel-heading">
            <Landmark />
            <strong>奇迹建设</strong>
            <span>完成四级，或进度领先且达到 10 分</span>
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
                    <h3>{spec.name}</h3>
                    <small>
                      {w.owner === null ? "尚未领取" : g.players[w.owner].name + " · 已领取"}
                    </small>
                  </div>
                  <ol aria-label={`建设进度 ${w.level} / 4`}>
                    {[1, 2, 3, 4].map((n) => (
                      <li key={n} className={w.level >= n ? "complete" : ""}>
                        {n}
                      </li>
                    ))}
                  </ol>
                  <p>{spec.requires}</p>
                  <div className="sea-wonder-cost">
                    {RESOURCES.filter((r) => spec.cost[r]).map((r) => (
                      <span key={r} title={LABEL[r]}>
                        <ResourceIcon type={r} />
                        {spec.cost[r]}
                      </span>
                    ))}
                    <small>每一级</small>
                  </div>
                  {w.owner === null ? (
                    <button
                      className={"secondary compact" + emphasize("claim-wonder", w.id)}
                      disabled={busy || !mine || !eligible}
                      onClick={() => send({ type: "claim-wonder", wonderId: w.id })}
                    >
                      {eligible ? "领取奇迹" : "尚未满足条件"}
                    </button>
                  ) : owned ? (
                    <button
                      className={"primary compact" + emphasize("build-wonder", w.id)}
                      disabled={busy || !mine || !canBuild}
                      onClick={() => send({ type: "build-wonder", wonderId: w.id })}
                    >
                      {w.level === 4 ? "建设完成" : `建造第 ${w.level + 1} 级`}
                    </button>
                  ) : (
                    <span className="sea-wonder-taken">由 {g.players[w.owner].name} 建造</span>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
      {a.rewards && (
        <p className="sea-reward-key">
          <Star size={18} /> 红色奖章：1 分 <BookOpen size={18} /> 书本：发展卡 <Anchor size={18} />{" "}
          锚：可迁移港口。船落在标记所在的边时领取。
        </p>
      )}
      {a.heldPorts?.[g.self]?.length ? (
        <p>你有 {a.heldPorts[g.self].length} 个待放港口；有合法沿海建筑时，系统会要求先放置。</p>
      ) : null}
    </section>
  );
}

"use client";
import { ArrowRight, ArrowRightLeft, Crown, House, Route, Shield } from "lucide-react";
import { LABEL, PLAYERS, blankHand } from "@/lib/board";
import { canAfford, roadLength, type Action, type GameView } from "@/lib/game";
import {
  resourceText,
  shortageText,
  scoreRows,
  offerRecipients,
  type ScoreRow,
} from "@/lib/table-insights";
import { Cost } from "./cost-display";

export type BuildChoice = { kind: "road" | "ship" | "settlement" | "city"; at: number };
export function BuildPreview({
  g,
  choice,
  valid,
  busy,
  guided,
  onConfirm,
  onCancel,
}: {
  g: GameView;
  choice: BuildChoice;
  valid: boolean;
  busy: boolean;
  guided: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const free = g.phase !== "main",
    label = { ship: "船", road: "道路", settlement: "村庄", city: "城市" }[choice.kind];
  const tiles = ["road", "ship"].includes(choice.kind)
    ? []
    : g.board.vertices[choice.at].tiles
        .map((id) => g.board.tiles[id])
        .filter((t) => !["desert", "sea", "fog"].includes(t.resource));
  const ports = ["road", "ship"].includes(choice.kind)
    ? []
    : g.board.ports.filter((p) => {
        const e = g.board.edges[p.edge];
        return e.a === choice.at || e.b === choice.at;
      });
  const length =
    choice.kind === "ship"
      ? roadLength(
          { ...g, sea: { ...g.sea!, ships: { ...g.sea!.ships, [choice.at]: g.self } } },
          g.self,
        )
      : choice.kind === "road"
        ? roadLength({ ...g, roads: { ...g.roads, [choice.at]: g.self } }, g.self)
        : 0;
  return (
    <section className="isle-build-preview" aria-label="建造预览">
      <div>
        <span className="isle-eyebrow">建造预览 · 尚未落子</span>
        <h3>{label} · 请确认此处</h3>
        <p>
          {["road", "ship"].includes(choice.kind)
            ? `最长连续路线：${g.players[g.self].roadLength} → ${length} 段。`
            : `胜利点 +1；${choice.kind === "city" ? "相邻地块每次产出由 1 张增加到 2 张。" : "相邻地块命中骰点时获得资源。"}`}
        </p>
        {tiles.length > 0 && (
          <p>
            相邻产地：{tiles.map((t) => LABEL[t.resource] + " " + t.number).join(" / ")}
            {ports.length > 0 ? " · 可使用此处港口" : ""}
          </p>
        )}
        <div className="isle-preview-cost">
          {free ? (
            <strong>本次免费</strong>
          ) : (
            <>
              <span>需要支付</span>
              <Cost kind={choice.kind} hand={g.players[g.self].hand!} />
            </>
          )}
        </div>
      </div>
      <div className="isle-preview-actions">
        <button
          className={"primary compact" + (guided ? " guide-emphasis" : "")}
          disabled={busy || !valid}
          onClick={onConfirm}
        >
          确认建造
          <House size={17} />
        </button>
        <button className="text-button" onClick={onCancel}>
          取消预览
        </button>
        {!valid && !busy && <small>位置或资源已变化，请重新选择。</small>}
      </div>
    </section>
  );
}

export function HarvestReceipt({ g }: { g: GameView }) {
  const roll = g.events.findLast((e) => e.type === "roll");
  if (!roll || roll.type !== "roll") return null;
  const afterRoll = g.events.slice(g.events.indexOf(roll) + 1),
    cut = afterRoll.findIndex(
      (e) => e.type === "build" || e.type === "move-ship" || e.type === "card",
    );
  const gold = (cut < 0 ? afterRoll : afterRoll.slice(0, cut)).flatMap((e) =>
      e.type === "sea-harvest" ? e.harvest : [],
    ),
    pending = g.phase === "gold-choice" && cut < 0 ? (g.sea?.pendingGold[g.self] ?? 0) : 0;
  const own = [...roll.harvest, ...gold].filter((h) => h.player === g.self),
    hand = blankHand();
  for (const h of own) hand[h.resource] += h.amount;
  const total = roll.dice.reduce((a, b) => a + b, 0),
    missed = roll.missed?.find((m) => m.player === g.self),
    count = own.reduce((n, h) => n + h.amount, 0);
  const reason = pending
    ? `另有 ${pending} 张金矿资源等待你选择。`
    : total === 7
      ? "7 不生产资源，先处理弃牌与强盗。"
      : missed?.blocked || missed?.shortage
        ? [
            missed.blocked ? `${missed.blocked} 张被强盗封锁` : null,
            missed.shortage ? `${missed.shortage} 张因银行库存不足未发放` : null,
          ]
            .filter(Boolean)
            .join("；")
        : count
          ? "已按实际产出加入你的手牌。"
          : roll.missed
            ? "这次命中的地块旁没有你的村庄或城市。"
            : "这次没有收到资源，可查看对局记录。";
  return (
    <details className="isle-harvest-receipt" key={roll.id} open>
      <summary>
        <span>
          上次掷骰收获 · {roll.dice.join(" + ")} = {total}
        </span>
        <strong>{pending ? `+${count} 张 · 金矿待选` : count ? `+${count} 张` : "无收获"}</strong>
      </summary>
      <p>{count ? resourceText(hand) : "你本次获得 0 张资源"}</p>
      <small>{reason}</small>
      {count > 0 && (
        <div className="isle-harvest-sources">
          {[...new Set(own.map((h) => h.tile))].map((tile) => {
            const h = blankHand();
            own.filter((x) => x.tile === tile).forEach((x) => (h[x.resource] += x.amount));
            return (
              <span key={tile}>
                {LABEL[g.board.tiles[tile].resource]} · {g.board.tiles[tile].number} 点地块 →{" "}
                {resourceText(h)}
              </span>
            );
          })}
        </div>
      )}
    </details>
  );
}

export function TradeSummary({
  give,
  want,
  counterpart,
}: {
  give: Parameters<typeof resourceText>[0];
  want: Parameters<typeof resourceText>[0];
  counterpart: string;
}) {
  return (
    <div className="isle-trade-summary">
      <small>交易对象 · {counterpart}</small>
      <div>
        <span>
          你付出<strong>{resourceText(give)}</strong>
        </span>
        <ArrowRightLeft size={20} />
        <span>
          你获得<strong>{resourceText(want)}</strong>
        </span>
      </div>
    </div>
  );
}
export function TableOffers({
  g,
  busy,
  send,
  guide,
}: {
  g: GameView;
  busy: boolean;
  send: (a: Action) => Promise<boolean>;
  guide?: Action;
}) {
  if (!g.offers.length) return null;
  return (
    <section className="offers">
      <h3>桌上报价 · {g.offers.length}</h3>
      {g.offers.map((o) => {
        const recipients = offerRecipients(g, o),
          rejected = recipients.filter((i) => o.rejected?.includes(i)),
          declined = rejected.includes(g.self);
        const mine = o.from === g.self,
          eligible = recipients.includes(g.self),
          affordable = canAfford(g.players[g.self].hand!, o.want),
          counterpart = mine
            ? o.to === null
              ? "所有朋友"
              : g.players[o.to].name
            : g.players[o.from].name;
        return (
          <article
            className={"offer isle-offer" + (eligible && !declined ? " isle-offer-incoming" : "")}
            key={o.id}
          >
            <strong>
              {mine ? "你的报价" : `${g.players[o.from].name} 的报价`}
              {eligible && <small>{declined ? "你已拒绝" : "待你回应"}</small>}
            </strong>
            {mine || eligible ? (
              <TradeSummary
                give={mine ? o.give : o.want}
                want={mine ? o.want : o.give}
                counterpart={counterpart}
              />
            ) : (
              <p>
                {g.players[o.from].name} 付出 {resourceText(o.give)}，向{" "}
                {o.to === null ? "所有朋友" : g.players[o.to].name} 换取 {resourceText(o.want)}。
              </p>
            )}
            <div className="isle-offer-responses" role="status">
              <b>
                {rejected.length}/{recipients.length} 已拒绝
              </b>
              <span>
                {rejected.length === recipients.length
                  ? "所有接收人均已拒绝"
                  : `${recipients.length - rejected.length} 人尚未回应`}
              </span>
              {rejected.length > 0 && (
                <small>已拒绝：{rejected.map((i) => g.players[i].name).join("、")}</small>
              )}
            </div>
            {mine ? (
              <button
                className="text-button"
                disabled={busy}
                onClick={() => send({ type: "cancel-offer", offerId: o.id })}
              >
                撤回报价
              </button>
            ) : eligible ? (
              declined ? (
                <small>已通知报价者，等待新的报价。</small>
              ) : (
                <>
                  <div className="isle-offer-actions">
                    <button
                      className={
                        "accept-button" + (guide?.offerId === o.id ? " guide-emphasis" : "")
                      }
                      disabled={busy || !affordable}
                      onClick={() => send({ type: "accept", offerId: o.id })}
                    >
                      接受交易
                    </button>
                    <button
                      className="isle-reject-button"
                      disabled={busy}
                      onClick={() => send({ type: "reject", offerId: o.id })}
                    >
                      拒绝交易
                    </button>
                  </div>
                  {!affordable && (
                    <p className="isle-trade-error">
                      你还缺 {shortageText(g.players[g.self].hand!, o.want)}
                    </p>
                  )}
                </>
              )
            ) : (
              <small>这笔报价发给其他玩家</small>
            )}
          </article>
        );
      })}
    </section>
  );
}

export function ScoreCards({ rows }: { rows: ScoreRow[] }) {
  return (
    <div className="isle-score-grid">
      {rows.map((p) => (
        <article
          key={p.id}
          className={p.winner ? "isle-score-winner" : ""}
          style={{ "--player-color": PLAYERS[p.color] } as React.CSSProperties}
        >
          <h3>
            <span>
              {p.winner && <Crown size={17} />} {p.name}
            </span>
            <b>{p.total} 分</b>
          </h3>
          <dl>
            <div>
              <dt>村庄</dt>
              <dd>{p.settlements} × 1</dd>
            </div>
            <div>
              <dt>城市</dt>
              <dd>{p.cities} × 2</dd>
            </div>
            <div>
              <dt>胜利点卡</dt>
              <dd>{p.victoryCards}</dd>
            </div>
            <div>
              <dt>最长道路奖励</dt>
              <dd>+{p.longest}</dd>
            </div>
            {!!p.bonus && (
              <div>
                <dt>场景奖励与布匹</dt>
                <dd>+{p.bonus}</dd>
              </div>
            )}
            <div>
              <dt>最大骑士军队奖励</dt>
              <dd>+{p.army}</dd>
            </div>
          </dl>
          <footer>
            <span>
              <Route size={14} />
              最长 {p.roads} 段
            </span>
            <span>
              <Shield size={14} />
              {p.knights} 骑士
            </span>
          </footer>
        </article>
      ))}
    </div>
  );
}
export function GameResult({
  g,
  send,
  busy,
  onHome,
  tutorial,
}: {
  g: GameView;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
  onHome: () => void;
  tutorial: boolean;
}) {
  const host = g.players[g.self].id === g.host;
  return (
    <section id="isle-game-result" className="isle-game-result" aria-label="本局得分复盘">
      <div className="isle-result-heading">
        <Crown size={32} />
        <div>
          <span className="isle-eyebrow">
            本局得分复盘 · {g.paired ? Math.ceil(g.turn / 2) : g.turn} 回合
          </span>
          <h2>
            {(g.sea?.advanced?.sharedWinners ?? [g.winner!])
              .map((i) => g.players[i].name)
              .join("、")}{" "}
            赢得本局
          </h2>
          <p>所有胜利点已公开，下面是每位玩家的最终得分。</p>
        </div>
      </div>
      <ScoreCards rows={scoreRows(g)} />
      <div className="isle-result-actions">
        {!tutorial &&
          (host ? (
            <button
              className="primary compact"
              disabled={busy}
              onClick={async () => {
                if (await send({ type: "rematch" }))
                  window.scrollTo({ top: 0, behavior: "instant" });
              }}
            >
              再来一局
              <ArrowRight size={18} />
            </button>
          ) : (
            <p>等待房主 {g.players.find((p) => p.id === g.host)?.name} 准备下一局。</p>
          ))}
        <button className="secondary compact" onClick={onHome}>
          {tutorial ? "完成教学，回到首页" : "回到首页"}
        </button>
      </div>
      {!tutorial && (
        <small>再来一局会保留房间码和所有座位，重新生成岛屿。朋友重新准备后由房主开始。</small>
      )}
    </section>
  );
}

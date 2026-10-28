"use client";
import { GENERALS, ROLES, CARDS, cardById } from "@/lib/sanguosha/catalog";
import type { RoomView } from "@/lib/sanguosha/room";
import type { CardState } from "@/lib/sanguosha/interaction";
import { MODE_INFO } from "@/lib/sanguosha/mode-info";
type View = NonNullable<RoomView["game"]>;
type Card = View["discard"][number];
type Player = View["players"][number];
const cardName = (id: string) => cardById(id)?.name ?? id;
export function CardFace({
  card,
}: {
  card: Pick<Card, "id" | "name" | "rank"> & { suit: Card["suit"] | "none" };
}) {
  const def = cardById(card.name);
  return (
    <span className="sg-online-card">
      {def && (
        <svg viewBox={`${def.column * 136} ${def.row * 191} 136 190`} aria-hidden="true">
          <image href="/sanguosha/cards.webp" width="2046" height="2015" />
        </svg>
      )}
      <span className={"sg-card-value " + (["heart", "diamond"].includes(card.suit) ? "red" : "")}>
        {
          (
            {
              spade: "♠",
              heart: "♥",
              club: "♣",
              diamond: "♦",
              none: "—",
            } as const
          )[card.suit]
        }{" "}
        {["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"][card.rank] ?? ""}
      </span>
      <span className="sg-card-name">{cardName(card.name)}</span>
    </span>
  );
}

export function PlayerCard({
  player,
  number,
  self,
  current,
  waiting,
  targetIndex,
  disabled,
  showIdentity,
  materials,
  selectedCards,
  description,
  onTarget,
  onCard,
  cardStates,
  onInspect,
  targetHint,
  identityLabel,
}: {
  player: Player;
  number: number;
  self: boolean;
  current: boolean;
  waiting: boolean;
  targetIndex: number;
  disabled: boolean;
  showIdentity: boolean;
  materials: boolean;
  selectedCards: string[];
  description: string;
  onTarget: () => void;
  onCard: (id: string) => void;
  cardStates?: ReadonlyMap<string, CardState>;
  onInspect?: () => void;
  targetHint?: string;
  identityLabel?: string;
}) {
  const hero = GENERALS.find((g) => g.id === player.general);
  const identity =
    identityLabel ??
    (self && !showIdentity
      ? "身份已收起"
      : (ROLES.find((r) => r.id === player.role)?.name ?? "身份未公开"));
  return (
    <article
      className={`sg-seat sg-player-card ${self ? "self" : "opponent"} ${current ? "turn" : ""} ${waiting ? "responding" : ""} ${!player.alive ? "dead" : ""} ${targetIndex >= 0 ? "selected" : ""}`}
      data-faction={hero?.faction}
      data-seat-id={player.id}
      data-targetable={!disabled}
    >
      <span className="sg-health-fx" aria-hidden="true" />
      <button
        className="sg-seat-select"
        disabled={disabled}
        aria-pressed={targetIndex >= 0}
        onClick={onTarget}
        title={targetIndex >= 0 ? `目标 ${targetIndex + 1}，再次点击取消` : targetHint}
        aria-label={`${hero?.name ?? "武将"} ${number} · ${player.name}${self ? "（你）" : ""}，${identity}，体力 ${player.hp}/${player.maxHp}，手牌 ${player.handCount}${!player.alive ? "，阵亡" : ""}${targetIndex >= 0 ? `，目标 ${targetIndex + 1}` : ""}`}
      >
        <span className="sg-portrait">
          {hero && <img src={hero.image} alt={hero.name} />}
          <span className="sg-faction-seal" aria-hidden="true">
            {hero?.faction}
          </span>
          <span className="sg-hero-name">{hero?.name}</span>
          {!self && player.handCount > 0 && (
            <span className="sg-concealed-hand" aria-hidden="true">
              {Array.from({ length: Math.min(player.handCount, 4) }, (_, i) => (
                <i key={i} style={{ transform: `rotate(${(i - 1.5) * 9}deg)` }} />
              ))}
            </span>
          )}
          {(waiting || current || !player.alive) && (
            <span className="sg-seat-state">
              {!player.alive ? "阵亡" : waiting ? "正在响应" : "当前回合"}
            </span>
          )}
          {targetIndex >= 0 && <span className="sg-target-order">目标 {targetIndex + 1}</span>}
        </span>
        <span className="sg-player-caption">
          <strong>
            <small>{String(number).padStart(2, "0")}</small> {player.name}
            {self ? "（你）" : ""}
          </strong>
          <span className="sg-player-meta">
            <span className="sg-identity-label">{identity}</span>
            <span className="sg-hand-count">{player.handCount} 张手牌</span>
          </span>
          <span className="sg-hp" role="img" aria-label={`体力 ${player.hp} / ${player.maxHp}`}>
            <span aria-hidden="true">
              {Array.from({ length: player.maxHp }, (_, i) => (
                <i key={i} className={i < player.hp ? "filled" : ""} />
              ))}
            </span>
            <small>
              {player.hp} / {player.maxHp}
            </small>
          </span>
          {!disabled && targetIndex < 0 && <span className="sg-target-availability">可选目标</span>}
        </span>
      </button>
      <div className="sg-card-zones">
        {Object.values(player.equipment).map((c) => (
          <button
            key={c.id}
            disabled={!materials}
            aria-disabled={materials && cardStates?.get(c.id)?.selectable === false}
            title={cardStates?.get(c.id)?.reason || cardById(c.name)?.summary}
            aria-pressed={selectedCards.includes(c.id)}
            onClick={() => onCard(c.id)}
          >
            {cardName(c.name)} {selectedCards.includes(c.id) ? "✓" : ""}
          </button>
        ))}
        {Object.keys(player.equipment).length === 0 && (
          <span className="sg-empty-zone">装备 · 无</span>
        )}
        {player.judging.length > 0 && (
          <span className="sg-delayed-cards">
            判定 · {player.judging.map((c) => cardName(c.name)).join("、")}
          </span>
        )}
      </div>
      {hero && onInspect ? (
        <button
          className="sg-player-skills sg-inspect-hero"
          onClick={onInspect}
          aria-haspopup="dialog"
          aria-label={`查看${hero.name}的武将和技能`}
        >
          {hero.skills.join(" · ")} <span aria-hidden="true">ⓘ</span>
        </button>
      ) : (
        hero && (
          <details className="sg-player-skills">
            <summary>{hero.skills.join(" · ")}</summary>
            <p>{description}</p>
          </details>
        )
      )}
    </article>
  );
}

export function TableCenter({
  game,
  actorName,
  contextCard,
  onInspect,
  summary,
}: {
  game: View;
  actorName: string;
  contextCard?: Card | null;
  onInspect?: (card: Card) => void;
  summary?: import("react").ReactNode;
}) {
  const cards = contextCard
    ? [contextCard]
    : game.processing.length
      ? game.processing.slice(-3)
      : game.discard.slice(-1);
  const event = game.events.at(-1);
  const text = event
    ? CARDS.reduce(
        (t, c) => t.replaceAll(c.id, c.name),
        ROLES.reduce((t, r) => t.replaceAll(r.id, r.name), event),
      )
    : "选择手牌，再选择目标。";
  return (
    <section className="sg-table-stage" aria-label="出牌区">
      <div className="sg-table-heading">
        <span>
          {MODE_INFO[game.mode ?? "identity"].name}
          {game.players.length > 5 ? " · 座位可左右滑动" : ""}
        </span>
        <strong>{game.status === "finished" ? "对局结束" : actorName}</strong>
        <small>
          {game.status === "finished" ? "本局已结算" : game.pending ? "等待响应" : "当前回合"}
        </small>
      </div>
      <div className="sg-piles">
        <div className="sg-draw-pile" aria-label={`牌堆 ${game.deckCount} 张`}>
          <span className="sg-card-back" aria-hidden="true">
            <span>三国杀</span>
          </span>
          <small>
            牌堆 <b>{game.deckCount}</b>
          </small>
        </div>
        <div className="sg-public-play">
          <div className="sg-played-cards">
            {cards.length ? (
              cards.map((c) => (
                <button
                  key={c.id}
                  className="sg-table-card"
                  data-public-card={c.id}
                  onClick={() => onInspect?.(c)}
                  aria-label={`查看公开牌${cardName(c.name)}`}
                >
                  <CardFace card={c} />
                </button>
              ))
            ) : (
              <span className="sg-empty-play">出牌区</span>
            )}
          </div>
          <small>
            {contextCard ? "当前相关牌" : game.processing.length ? "结算中" : "最近弃牌"} · 弃牌{" "}
            {game.discard.length} 张
          </small>
        </div>
      </div>
      {summary ?? (
        <p className="sg-last-event" title={text}>
          {text}
        </p>
      )}
    </section>
  );
}

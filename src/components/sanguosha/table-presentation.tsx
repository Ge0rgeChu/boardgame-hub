"use client";
import { withBase } from "@/lib/base-path";
import { GENERALS, ROLES, cardById } from "@/lib/sanguosha/catalog";
import type { RoomView } from "@/lib/sanguosha/room";
import type { CardState } from "@/lib/sanguosha/interaction";
import { modeText } from "@/lib/sanguosha/mode-info";
import { useLang, useT } from "@/lib/i18n/react";
import { eventLines } from "@/lib/sanguosha/view-text";
import { sgsUi } from "@/lib/sanguosha/ui";
import { useNames } from "./use-names";
import { CardArtLabel } from "./art-labels";
type View = NonNullable<RoomView["game"]>;
type Card = View["discard"][number];
type Player = View["players"][number];
export function CardFace({
  card,
}: {
  card: Pick<Card, "id" | "name" | "rank"> & { suit: Card["suit"] | "none" };
}) {
  const def = cardById(card.name);
  const n = useNames();
  return (
    <span className="sg-online-card">
      {def && (
        <svg viewBox={`${def.column * 136} ${def.row * 191} 136 190`} aria-hidden="true">
          <image href={withBase("/sanguosha/cards.webp")} width="2046" height="2015" />
          <CardArtLabel x={def.column * 136} y={def.row * 191} name={n.card(card.name)} />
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
      <span className="sg-card-name" data-long={n.card(card.name).length > 12 || undefined}>
        {n.card(card.name)}
      </span>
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
  const { lang } = useLang();
  const t = useT(sgsUi),
    n = useNames();
  const heroName = hero && n.general(hero.id),
    skills = hero ? n.skills(hero.id).join(" · ") : "";
  const identity =
    identityLabel ??
    (self && !showIdentity
      ? t("sgs.ui.seat.roleFolded")
      : ROLES.some((r) => r.id === player.role)
        ? n.role(player.role!)
        : t("sgs.ui.roleHidden"));
  const you = self ? t("sgs.ui.seat.you") : "";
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
        title={targetIndex >= 0 ? t("sgs.ui.seat.targetAgain", { n: targetIndex + 1 }) : targetHint}
        aria-label={t("sgs.ui.seat.aria", {
          general: heroName ?? t("sgs.ui.seat.general"),
          number,
          name: player.name,
          you,
          role: identity,
          hp: player.hp,
          maxHp: player.maxHp,
          hand: player.handCount,
          dead: !player.alive ? t("sgs.ui.seat.ariaDead") : "",
          target: targetIndex >= 0 ? t("sgs.ui.seat.ariaTarget", { n: targetIndex + 1 }) : "",
        })}
      >
        <span className="sg-portrait">
          {hero && <img src={hero.image} alt={heroName} />}
          <span className="sg-faction-seal" aria-hidden="true">
            {hero && n.faction(hero.faction)}
          </span>
          <span
            className="sg-hero-name"
            data-long={(lang !== "zh" && heroName && /\S{8}/.test(heroName)) || undefined}
          >
            {heroName}
          </span>
          {!self && player.handCount > 0 && (
            <span className="sg-concealed-hand" aria-hidden="true">
              {Array.from({ length: Math.min(player.handCount, 4) }, (_, i) => (
                <i key={i} style={{ transform: `rotate(${(i - 1.5) * 9}deg)` }} />
              ))}
            </span>
          )}
          {(waiting || current || !player.alive) && (
            <span className="sg-seat-state">
              {t(
                !player.alive
                  ? "sgs.ui.seat.dead"
                  : waiting
                    ? "sgs.ui.seat.responding"
                    : "sgs.ui.seat.currentTurn",
              )}
            </span>
          )}
          {targetIndex >= 0 && (
            <span className="sg-target-order">
              {t("sgs.ui.seat.target", { n: targetIndex + 1 })}
            </span>
          )}
        </span>
        <span className="sg-player-caption">
          <strong>
            <small>{String(number).padStart(2, "0")}</small> {player.name}
            {you}
          </strong>
          <span className="sg-player-meta">
            <span className="sg-identity-label">{identity}</span>
            <span className="sg-hand-count">
              {t("sgs.ui.seat.handCount", { count: player.handCount })}
            </span>
          </span>
          <span
            className="sg-hp"
            role="img"
            aria-label={t("sgs.ui.health", { hp: player.hp, max: player.maxHp })}
          >
            <span aria-hidden="true">
              {Array.from({ length: player.maxHp }, (_, i) => (
                <i key={i} className={i < player.hp ? "filled" : ""} />
              ))}
            </span>
            <small>
              {player.hp} / {player.maxHp}
            </small>
          </span>
          {!disabled && targetIndex < 0 && (
            <span className="sg-target-availability">{t("sgs.ui.seat.targetable")}</span>
          )}
        </span>
      </button>
      <div className="sg-card-zones">
        {Object.values(player.equipment).map((c) => (
          <button
            key={c.id}
            disabled={!materials}
            aria-disabled={materials && cardStates?.get(c.id)?.selectable === false}
            title={cardStates?.get(c.id)?.reason || (cardById(c.name) && n.cardText(c.name))}
            aria-pressed={selectedCards.includes(c.id)}
            onClick={() => onCard(c.id)}
          >
            {n.card(c.name)} {selectedCards.includes(c.id) ? "✓" : ""}
          </button>
        ))}
        {Object.keys(player.equipment).length === 0 && (
          <span className="sg-empty-zone">{t("sgs.ui.seat.noEquipment")}</span>
        )}
        {player.judging.length > 0 && (
          <span className="sg-delayed-cards">
            {t("sgs.ui.seat.judging", {
              cards: player.judging.map((c) => n.card(c.name)).join(t("sgs.ui.listSep")),
            })}
          </span>
        )}
      </div>
      {hero && onInspect ? (
        <button
          className="sg-player-skills sg-inspect-hero"
          onClick={onInspect}
          aria-haspopup="dialog"
          aria-label={t("sgs.ui.seat.inspect", { name: heroName! })}
        >
          {skills} <span aria-hidden="true">ⓘ</span>
        </button>
      ) : (
        hero && (
          <details className="sg-player-skills">
            <summary>{skills}</summary>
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
  const t = useT(sgsUi),
    n = useNames(),
    { lang } = useLang();
  const text = eventLines(game, lang).at(-1) ?? t("sgs.ui.center.hint");
  return (
    <section className="sg-table-stage" aria-label={t("sgs.ui.center.aria")}>
      <div className="sg-table-heading">
        <span>
          {modeText(game.mode ?? "identity", lang).name}
          {game.players.length > 5 ? t("sgs.ui.center.scroll") : ""}
        </span>
        <strong>{game.status === "finished" ? t("sgs.ui.center.gameOver") : actorName}</strong>
        <small>
          {t(
            game.status === "finished"
              ? "sgs.ui.center.settled"
              : game.pending
                ? "sgs.ui.center.waiting"
                : "sgs.ui.seat.currentTurn",
          )}
        </small>
      </div>
      <div className="sg-piles">
        <div
          className="sg-draw-pile"
          aria-label={t("sgs.ui.center.deckAria", { count: game.deckCount })}
        >
          <span className="sg-card-back" aria-hidden="true">
            <span data-latin={lang !== "zh" || undefined}>{t("sgs.ui.title")}</span>
          </span>
          <small>
            {t("sgs.ui.center.deck")} <b>{game.deckCount}</b>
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
                  aria-label={t("sgs.ui.center.inspectCard", { name: n.card(c.name) })}
                >
                  <CardFace card={c} />
                </button>
              ))
            ) : (
              <span className="sg-empty-play">{t("sgs.ui.center.aria")}</span>
            )}
          </div>
          <small>
            {t(
              contextCard
                ? "sgs.ui.center.current"
                : game.processing.length
                  ? "sgs.ui.center.resolving"
                  : "sgs.ui.center.lastDiscard",
            )}{" "}
            · {t("sgs.ui.center.discardCount")}{" "}
            {t("sgs.ui.center.cards", { count: game.discard.length })}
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

"use client";
import { useState } from "react";
import { Check, Compass, Route, Shield, ArrowRightLeft, Dices } from "lucide-react";
import { COLOR, PLAYERS, RESOURCES, blankHand } from "@/lib/isle/board";
import { canAfford, handCount, type Action, type GameView } from "@/lib/isle/game";
import { DUO_KNIGHT_TOKENS, DUO_NEUTRALS } from "@/lib/isle/duo";
import type { IsleTextKey } from "@/lib/isle/text";
import { rich } from "@/lib/i18n/react";
import { ResourceIcon } from "./board";
import { Counter } from "./game-panels";
import { useIsleText } from "./isle-text";
import { UiButton } from "../shared/ui-button";

/** Piece colours of the two neutral players; the values live in src/app/isle-duo.css. */
export const NEUTRAL_COLORS = ["var(--duo-neutral-a)", "var(--duo-neutral-b)"];
/** Dots drawn on neutral pieces, so they are not told apart by colour alone. */
export const NEUTRAL_MARKS: Record<number, number> = { [DUO_NEUTRALS[0]]: 1, [DUO_NEUTRALS[1]]: 2 };

/** A plain trade token: a stamped disc with two crossing strokes. */
export function TokenIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      className="duo-token-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.2" />
      <circle cx="12" cy="12" r="6" strokeWidth="1.1" strokeDasharray="1.6 2.6" />
      <path d="M9.6 10.4h5.2M14.4 13.6H9.2" />
      <path d="M13.3 8.9l1.6 1.5M10.7 15.1l-1.6-1.5" />
    </svg>
  );
}

function Pips({ owner }: { owner: number }) {
  return (
    <span className="duo-pips" aria-hidden="true">
      {Array.from({ length: NEUTRAL_MARKS[owner] }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}

/** Strip under the turn header: both rolls of the turn, trade tokens and their actions. */
export function DuoTurn({
  g,
  send,
  blocked,
  hideLast,
}: {
  g: GameView;
  send: (a: Action) => Promise<boolean>;
  blocked: boolean;
  /** The newest roll is still tumbling on screen, so its result is not shown yet. */
  hideLast: boolean;
}) {
  const { t, res, lang } = useIsleText(),
    duo = g.duo;
  if (!duo || g.phase.startsWith("setup") || g.phase === "finished") return null;
  const me = g.players[g.self],
    other = g.players[1 - g.self],
    myTurn = g.current === g.self,
    window = g.phase === "main" || (g.phase === "roll" && duo.rolls === 0),
    desert = g.board.tiles.find((x) => x.resource === "desert")!.id;
  const common = !myTurn ? "isle.ui.reason.notTurn" : !window ? "isle.ui.duo.reason.time" : "";
  const spend = (extra: string) =>
    common ||
    (duo.spent
      ? "isle.ui.duo.reason.once"
      : duo.tokens[g.self] < duo.cost
        ? "isle.ui.duo.reason.short"
        : extra);
  const actions = [
    {
      type: "duo-forced-trade",
      label: t("isle.ui.duo.forced"),
      Icon: ArrowRightLeft,
      price: t("isle.ui.duo.price", { count: duo.cost }),
      reason: spend(
        !other.handCount
          ? "isle.ui.duo.reason.forcedEmpty"
          : me.handCount + Math.min(2, other.handCount) < 2
            ? "isle.ui.duo.reason.forcedShort"
            : "",
      ),
    },
    {
      type: "duo-robber-home",
      label: t("isle.ui.duo.robber"),
      Icon: Compass,
      price: t("isle.ui.duo.price", { count: duo.cost }),
      reason: spend(g.robber === desert ? "isle.ui.duo.reason.robberHome" : ""),
    },
    {
      type: "duo-sell-knight",
      label: t("isle.ui.duo.knight"),
      Icon: Shield,
      price: t("isle.ui.duo.gain", { count: Math.min(DUO_KNIGHT_TOKENS, duo.supply) }),
      reason:
        common ||
        (duo.knightSold
          ? "isle.ui.duo.reason.knightOnce"
          : !me.knights
            ? "isle.ui.duo.reason.noKnight"
            : !duo.supply
              ? "isle.ui.duo.reason.noSupply"
              : ""),
    },
  ];
  const list = (cards: string[]) => cards.map(res).join(lang === "zh" ? "、" : ", ");
  return (
    <section className="paired-turn duo-turn" aria-label={t("isle.ui.duo.aria")}>
      <div className="paired-turn-roles">
        {[0, 1].map((i) => {
          const dice = duo.dice[i],
            shown = dice && !(hideLast && i === duo.dice.length - 1),
            next = !g.rolled && duo.rolls === i && g.phase === "roll";
          return (
            <div
              className={next ? "current" : dice ? "duo-rolled" : ""}
              key={i}
              style={
                { "--player-color": PLAYERS[g.players[g.current].color] } as React.CSSProperties
              }
              aria-label={
                shown
                  ? t("isle.ui.duo.rollAria", {
                      n: i + 1,
                      white: dice[0],
                      gold: dice[1],
                      total: dice[0] + dice[1],
                    })
                  : undefined
              }
            >
              <b>{i === 0 ? "Ⅰ" : "Ⅱ"}</b>
              <span>
                <strong>{t("isle.ui.duo.roll", { n: i + 1 })}</strong>
                <small className="duo-roll-result">
                  {shown ? (
                    <>
                      {dice[0]} + {dice[1]} = <em>{dice[0] + dice[1]}</em>
                    </>
                  ) : dice ? (
                    t("isle.ui.dice.settling")
                  ) : (
                    t("isle.ui.duo.rollPending")
                  )}
                </small>
              </span>
              {next && (
                <i>
                  <Dices size={13} /> {t("isle.ui.duo.rollNext")}
                </i>
              )}
            </div>
          );
        })}
      </div>
      <div className="duo-tokens">
        <span className="duo-token-count">
          <TokenIcon size={18} />
          <strong>{t("isle.ui.duo.tokens")}</strong>
          <span>{t("isle.ui.duo.tokensYou", { count: duo.tokens[g.self] })}</span>
          <span>
            {t("isle.ui.duo.tokensOf", { name: other.name, count: duo.tokens[1 - g.self] })}
          </span>
          <span>{t("isle.ui.duo.supply", { count: duo.supply })}</span>
        </span>
        <div className="duo-actions">
          {actions.map(({ type, label, Icon, price, reason }) => (
            <button
              key={type}
              className="secondary compact duo-action"
              disabled={blocked || !!reason}
              title={`${label} · ${reason ? t(reason as IsleTextKey) : price}`}
              onClick={() => send({ type })}
            >
              <Icon size={16} />
              <span>
                {label}
                <small>{reason ? t(reason as IsleTextKey) : price}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
      <p>
        {duo.forced?.taken && !myTurn
          ? t("isle.ui.duo.return.lost", {
              name: g.players[g.current].name,
              cards: list(duo.forced.taken),
            })
          : t(duo.cost === 1 ? "isle.ui.duo.costOne" : "isle.ui.duo.costTwo")}
      </p>
    </section>
  );
}

/** Sidebar legend for the two neutral players: colour, dot mark, pieces and road length. */
export function DuoLegend({ g }: { g: GameView }) {
  const { t } = useIsleText();
  if (!g.duo) return null;
  return (
    <div className="duo-legend">
      <h3>{t("isle.ui.duo.legend")}</h3>
      {g.duo.neutrals.map((n, i) => (
        <div
          key={n.owner}
          style={{ "--player-color": NEUTRAL_COLORS[i] } as React.CSSProperties}
          title={t("isle.ui.duo.mark", { count: NEUTRAL_MARKS[n.owner] })}
        >
          <span className="duo-swatch">
            <Pips owner={n.owner} />
          </span>
          <strong>{t(`isle.neutral.${n.owner}` as IsleTextKey)}</strong>
          <small>
            {t("isle.ui.duo.neutralMeta", { roads: n.roads, settlements: n.settlements })}
          </small>
          <span className="duo-legend-road" title={t("isle.ui.meta.road")}>
            <Route size={12} />
            {n.roadLength}
          </span>
        </div>
      ))}
      <p>{t("isle.ui.duo.legendNote")}</p>
    </div>
  );
}

/** Token count shown on a player card. */
export function DuoTokens({ g, seat }: { g: GameView; seat: number }) {
  const { t } = useIsleText();
  if (!g.duo) return null;
  return (
    <span title={t("isle.ui.duo.tokens")} className="duo-player-tokens">
      <TokenIcon size={12} />
      {g.duo.tokens[seat]}
    </span>
  );
}

/** Two neutral players could both build on one spot: ask which. */
export function NeutralChoice({
  owners,
  busy,
  onPick,
  onCancel,
}: {
  owners: number[];
  busy: boolean;
  onPick: (owner: number) => void;
  onCancel: () => void;
}) {
  const { t } = useIsleText();
  return (
    <div
      className="victim-options duo-neutral-choice"
      role="group"
      aria-label={t("isle.ui.duo.which")}
    >
      <span>{t("isle.ui.duo.which")}</span>
      {owners.map((owner) => (
        <UiButton
          key={owner}
          disabled={busy}
          onClick={() => onPick(owner)}
          style={
            {
              "--player-color": NEUTRAL_COLORS[DUO_NEUTRALS.indexOf(owner as 2 | 3)],
            } as React.CSSProperties
          }
        >
          <span className="duo-swatch">
            <Pips owner={owner} />
          </span>
          {t(`isle.neutral.${owner}` as IsleTextKey)}
        </UiButton>
      ))}
      <UiButton kind="quiet" onClick={onCancel}>
        {t("isle.ui.cancel")}
      </UiButton>
    </div>
  );
}

/** The current player picks the two cards that go back after a forced trade. */
export function ForcedReturnPanel({
  g,
  send,
  busy,
}: {
  g: GameView;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
}) {
  const { t, res, lang } = useIsleText();
  const [cards, setCards] = useState(blankHand),
    hand = g.players[g.self].hand!,
    selected = handCount(cards),
    taken = g.duo?.forced?.taken ?? [];
  return (
    <div className="isle-discard-panel">
      <p className="small-note">
        {t("isle.ui.duo.return.drawn", {
          cards: taken.map(res).join(lang === "zh" ? "、" : ", "),
        })}
      </p>
      <div className="isle-discard-cards">
        {RESOURCES.map((r) => (
          <div
            key={r}
            className={hand[r] ? "" : "empty"}
            style={{ "--resource-color": COLOR[r] } as React.CSSProperties}
          >
            <div className="isle-discard-resource">
              <ResourceIcon type={r} size={27} />
              <strong>{res(r)}</strong>
              <span>{rich(t("isle.ui.discard.held", { count: hand[r] }))}</span>
            </div>
            <Counter
              label={t("isle.ui.duo.return.counter", { resource: res(r) })}
              value={cards[r]}
              max={Math.min(hand[r], cards[r] + 2 - selected)}
              onChange={(n) => setCards({ ...cards, [r]: n })}
            />
          </div>
        ))}
      </div>
      <div className="isle-discard-progress" role="status">
        {t("isle.ui.duo.return.progress")} <strong>{selected} / 2</strong>
      </div>
      <button
        className="primary"
        disabled={busy || selected !== 2 || !canAfford(hand, cards)}
        onClick={() => send({ type: "duo-return", cards })}
      >
        {t("isle.ui.duo.return.confirm")}
        <Check size={18} />
      </button>
    </div>
  );
}

/** Short rules summary shown the first time someone sits at a two-player table. */
export function DuoIntro({ onClose, onManual }: { onClose: () => void; onManual?: () => void }) {
  const { t } = useIsleText();
  return (
    <div className="duo-intro">
      <ol>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <li key={n}>{t(`isle.ui.duo.intro.${n}` as IsleTextKey)}</li>
        ))}
      </ol>
      <div className="duo-intro-actions">
        <button className="primary" onClick={onClose}>
          {t("isle.ui.duo.intro.ok")}
          <Check size={18} />
        </button>
        {onManual && (
          <button className="text-button" onClick={onManual}>
            {t("isle.ui.duo.intro.manual")}
          </button>
        )}
      </div>
    </div>
  );
}

const BOOK = ["setup", "rolls", "neutral", "tokens", "actions", "other"] as const;
const EXTRA: Partial<Record<(typeof BOOK)[number], string[]>> = {
  neutral: ["note"],
  actions: ["forced", "robber"],
};
/** The two-player chapter of the manual, laid out like the Seafarers chapters. */
export function DuoManual() {
  const { t } = useIsleText(),
    [section, setSection] = useState(0),
    key = BOOK[section];
  const title = (k: string) => t(`isle.ui.duo.book.${k}.title` as IsleTextKey);
  return (
    <div className="sea-manual duo-manual">
      <nav aria-label={t("isle.ui.duo.manualNav")}>
        {BOOK.map((k, i) => (
          <button
            key={k}
            aria-current={i === section ? "page" : undefined}
            onClick={() => setSection(i)}
          >
            {String(i + 1).padStart(2, "0")} {title(k)}
          </button>
        ))}
      </nav>
      <article>
        <TokenIcon size={30} />
        <h2>{title(key)}</h2>
        {section === 0 && <p>{t("isle.ui.duo.book.lead")}</p>}
        <p>{t(`isle.ui.duo.book.${key}.text` as IsleTextKey)}</p>
        {(EXTRA[key] ?? []).map((k) => (
          <p key={k}>{t(`isle.ui.duo.book.${key}.${k}` as IsleTextKey)}</p>
        ))}
        <footer>
          {t("isle.ui.duo.book.source")}
          <a
            href="https://cdn.shopify.com/s/files/1/0024/8617/3749/files/029877030798.pdf"
            target="_blank"
            rel="noreferrer"
          >
            {t("isle.ui.duo.book.linkRules")}
          </a>{" "}
          <a href="https://www.catan.com/node/284" target="_blank" rel="noreferrer">
            {t("isle.ui.duo.book.linkFaq")}
          </a>
        </footer>
      </article>
    </div>
  );
}

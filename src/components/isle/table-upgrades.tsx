"use client";
import { ArrowRight, ArrowRightLeft, Crown, House, Route, Shield } from "lucide-react";
import { PLAYERS, blankHand } from "@/lib/isle/board";
import { canAfford, roadLength, type Action, type GameView } from "@/lib/isle/game";
import {
  resourceText,
  shortageText,
  scoreRows,
  offerRecipients,
  type ScoreRow,
} from "@/lib/isle/table-insights";
import { Cost } from "./cost-display";
import { UiButton } from "../shared/ui-button";
import { useIsleText } from "./isle-text";
import type { IsleTextKey } from "@/lib/isle/text";
import type { BotLevel } from "@/lib/isle/ai/types";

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
  const { t, terrain } = useIsleText();
  const free = g.phase !== "main",
    label = t(`isle.ui.piece.${choice.kind}` as IsleTextKey);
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
    <section className="isle-build-preview" aria-label={t("isle.ui.preview.aria")}>
      <div>
        <span className="isle-eyebrow">{t("isle.ui.preview.eyebrow")}</span>
        <h3>{t("isle.ui.preview.title", { label })}</h3>
        <p>
          {["road", "ship"].includes(choice.kind)
            ? t("isle.ui.preview.route", { from: g.players[g.self].roadLength, to: length })
            : choice.kind === "city"
              ? t("isle.ui.preview.city")
              : t("isle.ui.preview.settlement")}
        </p>
        {tiles.length > 0 && (
          <p>
            {t("isle.ui.preview.tiles", {
              tiles: tiles.map((x) => terrain(x.resource) + " " + x.number).join(" / "),
            })}
            {ports.length > 0 ? t("isle.ui.preview.port") : ""}
          </p>
        )}
        <div className="isle-preview-cost">
          {free ? (
            <strong>{t("isle.ui.preview.free")}</strong>
          ) : (
            <>
              <span>{t("isle.ui.preview.pay")}</span>
              <Cost kind={choice.kind} hand={g.players[g.self].hand!} />
            </>
          )}
        </div>
      </div>
      <div className="isle-preview-actions">
        <UiButton
          kind="primary"
          className={guided ? "guide-emphasis" : undefined}
          disabled={busy || !valid}
          onClick={onConfirm}
        >
          {t("isle.ui.preview.confirm")}
          <House size={17} />
        </UiButton>
        <UiButton kind="quiet" onClick={onCancel}>
          {t("isle.ui.preview.cancel")}
        </UiButton>
        {!valid && !busy && <small>{t("isle.ui.preview.stale")}</small>}
      </div>
    </section>
  );
}

export function HarvestReceipt({ g }: { g: GameView }) {
  const { t, lang, terrain } = useIsleText();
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
    ? t("isle.ui.harvest.pending", { count: pending })
    : total === 7
      ? t("isle.ui.harvest.seven")
      : missed?.blocked || missed?.shortage
        ? [
            missed.blocked ? t("isle.ui.harvest.blocked", { count: missed.blocked }) : null,
            missed.shortage ? t("isle.ui.harvest.shortage", { count: missed.shortage }) : null,
          ]
            .filter(Boolean)
            .join(lang === "zh" ? "；" : "; ")
        : count
          ? t("isle.ui.harvest.added")
          : roll.missed
            ? t("isle.ui.harvest.noBuilding")
            : t("isle.ui.harvest.none");
  return (
    <details className="isle-harvest-receipt" key={roll.id} open>
      <summary>
        <span>{t("isle.ui.harvest.summary", { dice: roll.dice.join(" + "), total })}</span>
        <strong>
          {pending
            ? t("isle.ui.harvest.countGold", { count })
            : count
              ? t("isle.ui.harvest.count", { count })
              : t("isle.ui.harvest.nothing")}
        </strong>
      </summary>
      <p>{count ? resourceText(hand, lang) : t("isle.ui.harvest.zero")}</p>
      <small>{reason}</small>
      {count > 0 && (
        <div className="isle-harvest-sources">
          {[...new Set(own.map((h) => h.tile))].map((tile) => {
            const h = blankHand();
            own.filter((x) => x.tile === tile).forEach((x) => (h[x.resource] += x.amount));
            return (
              <span key={tile}>
                {t("isle.ui.harvest.source", {
                  terrain: terrain(g.board.tiles[tile].resource),
                  number: g.board.tiles[tile].number,
                })}{" "}
                {resourceText(h, lang)}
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
  const { t, lang } = useIsleText();
  return (
    <div className="isle-trade-summary">
      <small>{t("isle.ui.trade.partner", { name: counterpart })}</small>
      <div>
        <span>
          {t("isle.ui.trade.give")}
          <strong>{resourceText(give, lang)}</strong>
        </span>
        <ArrowRightLeft size={20} />
        <span>
          {t("isle.ui.trade.get")}
          <strong>{resourceText(want, lang)}</strong>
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
  const { t, lang } = useIsleText();
  if (!g.offers.length) return null;
  return (
    <section className="offers">
      <h3>{t("isle.ui.offers.title", { count: g.offers.length })}</h3>
      {g.offers.map((o) => {
        const recipients = offerRecipients(g, o),
          rejected = recipients.filter((i) => o.rejected?.includes(i)),
          declined = rejected.includes(g.self);
        const mine = o.from === g.self,
          eligible = recipients.includes(g.self),
          affordable = canAfford(g.players[g.self].hand!, o.want),
          counterpart = mine
            ? o.to === null
              ? t("isle.ui.offers.everyone")
              : g.players[o.to].name
            : g.players[o.from].name;
        return (
          <article
            className={"offer isle-offer" + (eligible && !declined ? " isle-offer-incoming" : "")}
            key={o.id}
          >
            <strong>
              {mine
                ? t("isle.ui.offers.mine")
                : t("isle.ui.offers.theirs", { name: g.players[o.from].name })}
              {eligible && (
                <small>
                  {declined ? t("isle.ui.offers.declined") : t("isle.ui.offers.awaiting")}
                </small>
              )}
            </strong>
            {mine || eligible ? (
              <TradeSummary
                give={mine ? o.give : o.want}
                want={mine ? o.want : o.give}
                counterpart={counterpart}
              />
            ) : (
              <p>
                {t("isle.ui.offers.summary", {
                  from: g.players[o.from].name,
                  give: resourceText(o.give, lang),
                  to: o.to === null ? t("isle.ui.offers.everyone") : g.players[o.to].name,
                  want: resourceText(o.want, lang),
                })}
              </p>
            )}
            <div className="isle-offer-responses" role="status">
              <b>
                {t("isle.ui.offers.rejectedCount", {
                  rejected: rejected.length,
                  total: recipients.length,
                })}
              </b>
              <span>
                {rejected.length === recipients.length
                  ? t("isle.ui.offers.allRejected")
                  : t("isle.ui.offers.pending", { count: recipients.length - rejected.length })}
              </span>
              {rejected.length > 0 && (
                <small>
                  {t("isle.ui.offers.rejectedBy", {
                    names: rejected.map((i) => g.players[i].name).join(lang === "zh" ? "、" : ", "),
                  })}
                </small>
              )}
            </div>
            {mine ? (
              <button
                className="text-button"
                disabled={busy}
                onClick={() => send({ type: "cancel-offer", offerId: o.id })}
              >
                {t("isle.ui.offers.withdraw")}
              </button>
            ) : eligible ? (
              declined ? (
                <small>{t("isle.ui.offers.notified")}</small>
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
                      {t("isle.ui.offers.accept")}
                    </button>
                    <button
                      className="isle-reject-button"
                      disabled={busy}
                      onClick={() => send({ type: "reject", offerId: o.id })}
                    >
                      {t("isle.ui.offers.reject")}
                    </button>
                  </div>
                  {!affordable && (
                    <p className="isle-trade-error">
                      {t("isle.ui.trade.short", {
                        missing: shortageText(g.players[g.self].hand!, o.want, lang),
                      })}
                    </p>
                  )}
                </>
              )
            ) : (
              <small>{t("isle.ui.offers.others")}</small>
            )}
          </article>
        );
      })}
    </section>
  );
}

/** "AI · level" beside a name; narrow player cards keep only the level. */
export function BotTag({ level }: { level: BotLevel }) {
  const { t } = useIsleText(),
    name = t(`isle.bot.${level}`),
    full = t("isle.ui.bot.tag", { level: name });
  return (
    <small className="bot-tag" title={full}>
      <span className="bot-tag-full">{full}</span>
      <span className="bot-tag-short" aria-hidden="true">
        {name}
      </span>
    </small>
  );
}
export function ScoreCards({ rows }: { rows: ScoreRow[] }) {
  const { t } = useIsleText();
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
              {p.bot && <BotTag level={p.bot} />}
            </span>
            <b>{t("isle.ui.score.total", { count: p.total })}</b>
          </h3>
          <dl>
            <div>
              <dt>{t("isle.ui.score.settlements")}</dt>
              <dd>{p.settlements} × 1</dd>
            </div>
            <div>
              <dt>{t("isle.ui.score.cities")}</dt>
              <dd>{p.cities} × 2</dd>
            </div>
            <div>
              <dt>{t("isle.ui.score.vp")}</dt>
              <dd>{p.victoryCards}</dd>
            </div>
            <div>
              <dt>{t("isle.ui.score.longest")}</dt>
              <dd>+{p.longest}</dd>
            </div>
            {!!p.bonus && (
              <div>
                <dt>{t("isle.ui.score.bonus")}</dt>
                <dd>+{p.bonus}</dd>
              </div>
            )}
            <div>
              <dt>{t("isle.ui.score.army")}</dt>
              <dd>+{p.army}</dd>
            </div>
          </dl>
          <footer>
            <span>
              <Route size={14} />
              {t("isle.ui.score.roads", { count: p.roads })}
            </span>
            <span>
              <Shield size={14} />
              {t("isle.ui.score.knights", { count: p.knights })}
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
  const host = g.players[g.self].id === g.host,
    { t, lang } = useIsleText();
  return (
    <section
      id="isle-game-result"
      className="isle-game-result"
      aria-label={t("isle.ui.result.aria")}
    >
      <div className="isle-result-heading">
        <Crown size={32} />
        <div>
          <span className="isle-eyebrow">
            {t("isle.ui.result.eyebrow", { count: g.paired ? Math.ceil(g.turn / 2) : g.turn })}
          </span>
          <h2>
            {t("isle.ui.result.won", {
              names: (g.sea?.advanced?.sharedWinners ?? [g.winner!])
                .map((i) => g.players[i].name)
                .join(lang === "zh" ? "、" : " and "),
            })}
          </h2>
          <p>{t("isle.ui.result.note")}</p>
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
              {t("isle.ui.result.rematch")}
              <ArrowRight size={18} />
            </button>
          ) : (
            <p>
              {t("isle.ui.result.waitHost", {
                name: g.players.find((p) => p.id === g.host)?.name ?? "",
              })}
            </p>
          ))}
        <button className="secondary compact" onClick={onHome}>
          {tutorial ? t("isle.ui.result.homeTutorial") : t("isle.ui.result.home")}
        </button>
      </div>
      {!tutorial && <small>{t("isle.ui.result.rematchNote")}</small>}
    </section>
  );
}

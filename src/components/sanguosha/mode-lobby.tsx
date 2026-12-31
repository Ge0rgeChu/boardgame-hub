"use client";
import { useEffect, useState } from "react";
import type { RoomAction, RoomSettings, RoomView } from "@/lib/sanguosha/room";
import type { GameMode } from "@/lib/sanguosha/modes";
import type { GeneralId } from "@/lib/sanguosha/skills";
import { GAME_MODES, MODE_INFO, modeText, teamLabel } from "@/lib/sanguosha/mode-info";
import { GENERALS } from "@/lib/sanguosha/catalog";
import { CardFace } from "./table-presentation";
import { useLang, useT } from "@/lib/i18n/react";
import { sgsUi } from "@/lib/sanguosha/ui";
import { useNames } from "./use-names";

export function ModeSettings({
  value,
  onChange,
  disabled = false,
}: {
  value: Required<RoomSettings>;
  onChange: (s: RoomSettings) => void;
  disabled?: boolean;
}) {
  const t = useT(sgsUi);
  const { lang } = useLang();
  return (
    <div className="sg-mode-settings">
      <label>
        {t("sgs.ui.mode.setting")}
        <select
          aria-label={t("sgs.ui.mode.setting")}
          disabled={disabled}
          value={value.mode}
          onChange={(e) => {
            const mode = e.target.value as GameMode;
            onChange({
              mode,
              playerCount: mode === "identity" ? 5 : MODE_INFO[mode].players[0],
              dualRenegade: false,
            });
          }}
        >
          {GAME_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {modeText(mode, lang).name}
            </option>
          ))}
        </select>
      </label>
      {value.mode === "identity" && (
        <label>
          {t("sgs.ui.mode.players")}
          <select
            aria-label={t("sgs.ui.mode.players")}
            disabled={disabled}
            value={value.playerCount}
            onChange={(e) => onChange({ playerCount: Number(e.target.value), dualRenegade: false })}
          >
            {MODE_INFO.identity.players.map((n) => (
              <option key={n} value={n}>
                {t("sgs.ui.mode.playerCount", { count: n })}
              </option>
            ))}
          </select>
        </label>
      )}
      {value.mode === "identity" && [6, 8].includes(value.playerCount) && (
        <label>
          {t("sgs.ui.mode.spies")}
          <select
            aria-label={t("sgs.ui.mode.spies")}
            value={value.dualRenegade ? "double" : "single"}
            disabled={disabled}
            onChange={(e) => onChange({ dualRenegade: e.target.value === "double" })}
          >
            <option value="single">{t("sgs.ui.mode.singleSpy")}</option>
            <option value="double">{t("sgs.ui.mode.doubleSpy")}</option>
          </select>
        </label>
      )}
      <p className="sg-muted">
        {modeText(value.mode, lang).edition} · {modeText(value.mode, lang).summary}
      </p>
    </div>
  );
}
export function ModeSelection({
  room,
  act,
  busy,
  descriptions,
}: {
  room: RoomView;
  act: (a: RoomAction) => void;
  busy: boolean;
  descriptions: Record<string, string>;
}) {
  const [order, setOrder] = useState<GeneralId[]>([]);
  const t = useT(sgsUi),
    n = useNames(),
    { lang } = useLang();
  const offersKey = room.offers.join(",");
  useEffect(() => setOrder([]), [room.code, offersKey]);
  const s = room.selection,
    me = room.players.find((p) => p.id === room.you)!;
  const label = (id: string) =>
    room.players.find((p) => p.id === id)?.name ?? t("sgs.ui.select.player");
  const hero = (id: GeneralId) => GENERALS.find((g) => g.id === id)!;
  const assembling = s?.stage === "lineup";
  const choose = (id: GeneralId) => {
    if (assembling)
      setOrder((o) => (o.includes(id) ? o.filter((x) => x !== id) : o.length < 3 ? [...o, id] : o));
    else act({ type: "select", general: id });
  };
  return (
    <section className="sg-paper sg-mode-selection">
      <h1>
        {t(
          s?.stage === "draft"
            ? "sgs.ui.select.title.draft"
            : s?.stage === "bid"
              ? "sgs.ui.select.title.bid"
              : s?.stage === "first"
                ? "sgs.ui.select.title.first"
                : assembling
                  ? room.mode === "duel"
                    ? "sgs.ui.select.title.lineupDuel"
                    : "sgs.ui.select.title.lineupLeader"
                  : room.offers.length
                    ? "sgs.ui.select.title.choose"
                    : me.selected
                      ? "sgs.ui.select.title.waitOthers"
                      : "sgs.ui.select.title.wait",
        )}
      </h1>
      <p>{modeText(room.mode, lang).summary}</p>
      {room.mode !== "identity" && (
        <p className="sg-muted">
          {t("sgs.ui.select.classicNote", { edition: modeText(room.mode, lang).edition })}
        </p>
      )}
      {s?.comparison.length ? (
        <details>
          <summary>{t("sgs.ui.select.comparison")}</summary>
          <p>
            {s.comparison.map((x, i) => (
              <span key={i}>
                {i > 0 && lang !== "zh" ? " · " : ""}
                {t("sgs.ui.select.comparisonEntry", { name: label(x.id), rank: x.rank })}
              </span>
            ))}
          </p>
        </details>
      ) : null}
      {s?.actor && (
        <p role="status">
          {t("sgs.ui.select.waitingOn", { name: label(s.actor) })}
          {s.actor === room.you ? t("sgs.ui.select.you") : ""}
        </p>
      )}
      {s?.stage === "draft" && (
        <>
          <p>{t("sgs.ui.select.draftHelp")}</p>
          <div className="sg-generals sg-draft-pool">
            {s.pool.map((entry) => (
              <button
                key={entry.index}
                disabled={busy || s.actor !== room.you || !!entry.owner}
                onClick={() => act({ type: "draft", index: entry.index })}
              >
                {entry.general ? (
                  <img src={hero(entry.general).image} alt={n.general(entry.general)} />
                ) : (
                  <span
                    className="sg-unknown-general"
                    aria-label={t("sgs.ui.select.hiddenGeneral")}
                  >
                    ?
                  </span>
                )}
                <strong>
                  {entry.general
                    ? n.general(entry.general)
                    : t("sgs.ui.select.hiddenN", { n: entry.index - 5 })}
                </strong>
                <span>
                  {entry.owner
                    ? t("sgs.ui.select.takenBy", { name: label(entry.owner) })
                    : t("sgs.ui.select.pickSpot")}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      {s?.stage === "bid" && (
        <>
          <p>{t("sgs.ui.select.bidHelp")}</p>
          <p>
            {s.bids
              .map((b) =>
                t("sgs.ui.select.bidEntry", {
                  name: label(b.id),
                  bid: b.score
                    ? t("sgs.ui.select.points", { count: b.score })
                    : t("sgs.ui.select.noBid"),
                }),
              )
              .join(" · ") || t("sgs.ui.select.noBidsYet")}
          </p>
          <div className="sg-buttons">
            {[0, 1, 2, 3].map((score) => (
              <button
                key={score}
                disabled={
                  busy ||
                  s.actor !== room.you ||
                  (score > 0 && score <= Math.max(0, ...s.bids.map((b) => b.score)))
                }
                onClick={() => act({ type: "bid", score })}
              >
                {score ? t("sgs.ui.select.bid", { count: score }) : t("sgs.ui.select.noBid")}
              </button>
            ))}
          </div>
        </>
      )}
      {s?.stage === "first" && s.actor === room.you && (
        <div className="sg-buttons">
          {(["warm", "cool"] as const).map((team) => (
            <button key={team} disabled={busy} onClick={() => act({ type: "first-team", team })}>
              {t(team === "warm" ? "sgs.ui.select.warmFirst" : "sgs.ui.select.coolFirst")}
            </button>
          ))}
        </div>
      )}
      {s?.stage === "first" && room.game && (
        <section aria-label={t("sgs.ui.select.startHandAria")}>
          <h2>{t("sgs.ui.select.startHand")}</h2>
          <div className="sg-hand">
            {room.game.players
              .find((p) => p.id === room.you)
              ?.hand?.map((card) => (
                <span key={card.id}>
                  <CardFace card={card} />
                </span>
              ))}
          </div>
        </section>
      )}
      {room.offers.length > 0 && s?.stage !== "draft" && (
        <>
          {assembling && (
            <>
              <p>
                {t(
                  room.mode === "duel"
                    ? "sgs.ui.select.lineupDuelHelp"
                    : "sgs.ui.select.lineupLeaderHelp",
                )}
              </p>
              <p role="status">
                {order.length
                  ? order
                      .map((id, i) =>
                        t("sgs.ui.select.orderEntry", { n: i + 1, name: n.general(id) }),
                      )
                      .join(" → ")
                  : t("sgs.ui.select.noOrder")}
              </p>
            </>
          )}
          <div className="sg-generals">
            {room.offers.map((id) => (
              <button
                key={id}
                disabled={busy || s?.stage === "bid" || s?.stage === "first"}
                aria-pressed={assembling ? order.includes(id) : undefined}
                onClick={() => choose(id)}
              >
                <img src={hero(id).image} alt={n.general(id)} />
                <strong>
                  {t("sgs.ui.select.heroHp", { name: n.general(id), hp: hero(id).hp })}
                </strong>
                <span>{descriptions[id] ?? n.skills(id).join(" · ")}</span>
                <b>
                  {assembling
                    ? order.includes(id)
                      ? t("sgs.ui.select.position", { n: order.indexOf(id) + 1 })
                      : t("sgs.ui.select.addToOrder")
                    : s?.stage === "bid"
                      ? t("sgs.ui.select.previewBeforeBid")
                      : t("sgs.ui.select.choose", { name: n.general(id) })}
                </b>
              </button>
            ))}
          </div>
          {assembling && (
            <div className="sg-buttons">
              <button
                className="sg-primary"
                disabled={busy || order.length !== 3}
                onClick={() => act({ type: "lineup", generals: order })}
              >
                {t("sgs.ui.select.confirmOrder")}
              </button>
              <button disabled={busy || !order.length} onClick={() => setOrder([])}>
                {t("sgs.ui.select.resetOrder")}
              </button>
            </div>
          )}
        </>
      )}
      <ul>
        {room.players.map((p) => (
          <li key={p.id}>
            {t("sgs.ui.select.playerLine", {
              name: p.name,
              you: p.id === room.you ? t("sgs.ui.select.you") : "",
              state: t(p.selected ? "sgs.ui.select.ready" : "sgs.ui.select.preparing"),
            })}
            {p.general ? ` · ${n.general(p.general)}` : ""}
            {s?.teams[p.id]
              ? ` · ${teamLabel(room.mode, s.teams[p.id], Object.values(s.leaders).includes(p.id), lang)}`
              : ""}
          </li>
        ))}
      </ul>
    </section>
  );
}

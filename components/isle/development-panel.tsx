"use client";
import { nextWarship } from "@/lib/isle/seafarers-pirates";
import { useState } from "react";
import { ArrowLeft, BookOpen, Check, LockKeyhole } from "lucide-react";
import {
  DEVELOPMENT_CARDS,
  DEVELOPMENT_ORDER,
  developmentCard,
} from "@/lib/isle/development-cards";
import { RESOURCES, blankHand, type Resource } from "@/lib/isle/board";
import { handCount, canAfford, type Action, type GameView } from "@/lib/isle/game";
import DevelopmentCard from "./development-card";
import { ResourceSelect } from "./game-panels";
import { useIsleText } from "./isle-text";

export default function DevPanel({
  g,
  send,
  busy,
  onClose,
}: {
  g: GameView;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
  onClose: () => void;
}) {
  const { t, lang, res } = useIsleText();
  const [chosen, setChosen] = useState<string | null>(null),
    [r1, setR1] = useState<Resource>("wood"),
    [r2, setR2] = useState<Resource>("grain"),
    [catalog, setCatalog] = useState(false);
  const cards = g.players[g.self].dev || [],
    selected = cards.find((c) => c.id === chosen),
    canPlay = g.current === g.self && ["main", "roll"].includes(g.phase) && !g.devPlayed;
  const status = (card: (typeof cards)[number]) =>
    card.kind === "vp"
      ? t("isle.ui.dev.hidden")
      : card.bought >= g.turn
        ? g.paired
          ? g.paired.stage === 2
            ? t("isle.ui.dev.newMain")
            : t("isle.ui.dev.newExtra")
          : t("isle.ui.dev.newTurn")
        : g.current !== g.self
          ? t("isle.ui.dev.waitTurn")
          : g.devPlayed
            ? t("isle.ui.dev.played")
            : !["roll", "main"].includes(g.phase)
              ? t("isle.ui.dev.finishFirst")
              : t("isle.ui.dev.ready");
  const resources = handCount(g.bank) === 0 ? [] : handCount(g.bank) === 1 ? [r1] : [r1, r2];
  const wanted = blankHand();
  for (const r of resources) wanted[r]++;
  const pirate = !!g.sea?.advanced?.forts;
  const available =
    selected?.kind === "knight" && pirate
      ? nextWarship(g, g.self) !== undefined
      : !selected || selected.kind !== "plenty" || canAfford(g.bank, wanted);
  function choose(card: (typeof cards)[number]) {
    setChosen(card.id);
    if (card.kind === "plenty") {
      const bankCards = RESOURCES.flatMap((r) => Array(g.bank[r]).fill(r) as Resource[]);
      setR1(bankCards[0] || "wood");
      setR2(bankCards[1] || bankCards[0] || "grain");
    }
  }
  return (
    <div className="development-panel">
      <div className="dev-panel-heading">
        <span>
          <LockKeyhole size={14} />
          {t("isle.ui.dev.private")}
        </span>
        <button className="text-button" onClick={() => setCatalog((v) => !v)}>
          {catalog ? t("isle.ui.dev.backToHand") : t("isle.ui.dev.viewAll")}
        </button>
      </div>
      {catalog ? (
        <>
          <p className="small-note">{t("isle.ui.dev.catalogNote")}</p>
          <div className="development-grid">
            {DEVELOPMENT_ORDER.filter((kind) => !pirate || kind !== "vp").map((kind) => (
              <DevelopmentCard
                pirate={pirate}
                key={kind}
                kind={kind}
                status={t("isle.ui.dev.deck", {
                  count:
                    pirate && kind === "knight"
                      ? g.capacity > 4
                        ? 25
                        : g.players.length === 3
                          ? 14
                          : 19
                      : g.capacity > 4
                        ? { knight: 20, roads: 3, plenty: 3, monopoly: 3, vp: 5 }[kind]
                        : DEVELOPMENT_CARDS[kind].count,
                })}
                compact
              />
            ))}
          </div>
        </>
      ) : selected ? (
        <div className="dev-selected">
          <button className="text-button" onClick={() => setChosen(null)}>
            <ArrowLeft size={15} />
            {t("isle.ui.dev.back")}
          </button>
          <div className="dev-choice-layout">
            <DevelopmentCard pirate={pirate} kind={selected.kind} status={status(selected)} />
            <div className="dev-choice-content">
              <h3>
                {t("isle.ui.dev.prepare", { name: developmentCard(selected.kind, lang).name })}
              </h3>
              <ol>
                {(pirate && selected.kind === "knight"
                  ? [t("isle.ui.dev.warship1"), t("isle.ui.dev.warship2")]
                  : developmentCard(selected.kind, lang).steps
                ).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              {["monopoly", "plenty"].includes(selected.kind) && (
                <div className="dev-choices">
                  <label>
                    {selected.kind === "plenty" ? t("isle.ui.dev.first") : t("isle.ui.dev.pick")}
                  </label>
                  {(selected.kind !== "plenty" || resources.length > 0) && (
                    <ResourceSelect
                      value={r1}
                      onChange={setR1}
                      label={t("isle.ui.dev.firstAria")}
                    />
                  )}
                  {selected.kind === "plenty" && resources.length > 1 && (
                    <>
                      <label>{t("isle.ui.dev.second")}</label>
                      <ResourceSelect
                        value={r2}
                        onChange={setR2}
                        label={t("isle.ui.dev.secondAria")}
                      />
                    </>
                  )}
                  {selected.kind === "plenty" && (
                    <p className="bank-availability">
                      {t("isle.ui.dev.bank", {
                        stock: RESOURCES.map((r) => `${res(r)} ${g.bank[r]}`).join(" · "),
                      })}
                    </p>
                  )}
                  {!available && (
                    <p className="form-error" role="status">
                      {t("isle.ui.dev.bankShort")}
                    </p>
                  )}
                </div>
              )}
              <p className="card-caution">
                {pirate && selected.kind === "knight"
                  ? t("isle.ui.dev.warshipNote")
                  : developmentCard(selected.kind, lang).note}
              </p>
              <button
                className="primary"
                disabled={busy || !canPlay || selected.bought >= g.turn || !available}
                onClick={async () => {
                  if (
                    await send({ type: "play-dev", cardId: selected.id, resource: r1, resources })
                  )
                    onClose();
                }}
              >
                {t("isle.ui.dev.confirm")}
                <Check size={18} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {!cards.length ? (
            <div className="empty-development">
              <div className="card-back" />
              <div>
                <BookOpen size={25} />
                <h3>{t("isle.ui.dev.none")}</h3>
                <p>
                  {t("isle.ui.dev.cost")}
                  <br />
                  {t("isle.ui.dev.random")}
                </p>
                <button className="text-button" onClick={() => setCatalog(true)}>
                  {t("isle.ui.dev.viewKinds", { count: pirate ? 4 : 5 })}
                </button>
              </div>
            </div>
          ) : (
            <div className="development-grid">
              {cards.map((card) => (
                <DevelopmentCard
                  pirate={pirate}
                  key={card.id}
                  kind={card.kind}
                  status={status(card)}
                >
                  {card.kind !== "vp" && (
                    <button
                      className="card-action"
                      disabled={busy || !canPlay || card.bought >= g.turn}
                      onClick={() => choose(card)}
                    >
                      {t("isle.ui.dev.use")}
                    </button>
                  )}
                </DevelopmentCard>
              ))}
            </div>
          )}
        </>
      )}
      <div className="dev-timing-note">
        <BookOpen size={17} />
        <p>
          {pirate
            ? t("isle.ui.dev.rulePirates")
            : g.paired
              ? t("isle.ui.dev.rulePaired")
              : t("isle.ui.dev.ruleBase")}
        </p>
      </div>
    </div>
  );
}

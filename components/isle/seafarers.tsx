"use client";
import { useState } from "react";
import { uniformIndex } from "@/lib/random";
import {
  Sailboat,
  Compass,
  Gem,
  CloudFog,
  Route,
  Skull,
  Map,
  Anchor,
  Spool,
  Landmark,
  Globe,
  Shuffle,
} from "lucide-react";
import { SEA_SCENARIOS, type SeaScenario } from "@/lib/isle/seafarers-maps";
import { RESOURCES, blankHand } from "@/lib/isle/board";
import { goldPlayer, seaTarget } from "@/lib/isle/seafarers";
import { handCount, type GameView, type Action } from "@/lib/isle/game";
import { rich, useT } from "@/lib/i18n/react";
import { isle } from "@/lib/isle/messages";
import { isleBook, type BookKey } from "@/lib/isle/book";
import { ResourceIcon } from "./board";

const scenarioDesc = (id: SeaScenario) => `isle.sea.desc.${id}` as const;

export function ScenarioPicker({
  value,
  onChange,
}: {
  value: SeaScenario;
  onChange: (s: SeaScenario) => void;
}) {
  const [drawn, setDrawn] = useState(false);
  const t = useT(isleBook),
    ti = useT(isle);
  const ids = Object.keys(SEA_SCENARIOS) as SeaScenario[];
  return (
    <>
      <div className="sea-random-row">
        <button
          type="button"
          onClick={() => {
            onChange(ids[uniformIndex(ids.length)]);
            setDrawn(true);
          }}
        >
          <Shuffle size={18} />
          {t("isle.sea.random")}
        </button>
        <p role="status">
          {drawn
            ? t("isle.sea.randomPicked", { name: ti(`isle.scenario.${value}`) })
            : t("isle.sea.randomHint")}
        </p>
      </div>
      <div className="sea-scenario-picker" role="radiogroup" aria-label={t("isle.sea.pickerLabel")}>
        {(Object.keys(SEA_SCENARIOS) as SeaScenario[]).map((id, i) => {
          const s = SEA_SCENARIOS[id],
            Icon = [Sailboat, Map, CloudFog, Route, Anchor, Spool, Skull, Landmark, Globe][i];
          return (
            <button
              type="button"
              role="radio"
              aria-checked={value === id}
              key={id}
              onClick={() => {
                onChange(id);
                setDrawn(false);
              }}
              className={value === id ? "selected" : ""}
            >
              <Icon size={24} />
              <span>
                <strong>
                  {ti(`isle.scenario.${id}`)}
                  <small>
                    {id === "wonders"
                      ? t("isle.sea.wonderRace")
                      : id === "pirates"
                        ? t("isle.sea.piratesGoal")
                        : t("isle.sea.points", { target: s.target })}
                  </small>
                </strong>
                <em>{t(scenarioDesc(id))}</em>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
export function SeaStatus({ g }: { g: GameView }) {
  const t = useT(isleBook),
    ti = useT(isle);
  if (!g.sea) return null;
  const id = g.sea.scenario,
    description = t(scenarioDesc(id)),
    bonus = g.sea.bonus[g.self] ?? 0;
  return (
    <section className="sea-status">
      <Sailboat size={23} />
      <div>
        <strong>
          {t("isle.sea.status", { name: ti(`isle.scenario.${id}`) })}
          <span>
            {id === "wonders"
              ? t("isle.sea.wonderRace")
              : id === "pirates"
                ? t("isle.sea.statusPirates")
                : ti("isle.goal.points", { target: seaTarget(g) })}
          </span>
        </strong>
        <p>{description}</p>
      </div>
      <details>
        <summary>{t("isle.sea.summary")}</summary>
        <p>{t("isle.sea.shipRule")}</p>
        <p>
          {id === "shores" || id === "desert"
            ? t("isle.sea.startMain")
            : id === "islands"
              ? t("isle.sea.startIslands")
              : id === "fog"
                ? t("isle.sea.startFog")
                : description}
        </p>
        <p>{t("isle.sea.bonus", { count: bonus })}</p>
      </details>
    </section>
  );
}
export function GoldChoice({
  g,
  send,
  busy,
  guided,
}: {
  g: GameView;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
  guided?: boolean;
}) {
  const t = useT(isleBook),
    ti = useT(isle);
  const [cards, setCards] = useState(blankHand),
    p = goldPlayer(g),
    need = Math.min(g.sea?.pendingGold[p] ?? 0, handCount(g.bank)),
    count = handCount(cards);
  return (
    <div className="sea-gold-choice">
      <p>
        {g.sea?.advanced?.pendingRoll !== undefined
          ? t("isle.sea.goldPirates")
          : t("isle.sea.goldField")}
        {rich(t("isle.sea.goldCount", { count: need, chosen: count }))}
      </p>
      <div>
        {RESOURCES.map((r) => {
          const resource = ti(`isle.res.${r}`);
          return (
            <label key={r}>
              <ResourceIcon type={r} />
              <strong>{resource}</strong>
              <small>
                {t("isle.sea.goldStock", {
                  bank: g.bank[r],
                  have: g.players[g.self].hand?.[r] ?? 0,
                })}
              </small>
              <span>
                <button
                  type="button"
                  aria-label={t("isle.sea.goldLess", { resource })}
                  disabled={busy || !cards[r]}
                  onClick={() => setCards({ ...cards, [r]: cards[r] - 1 })}
                >
                  −
                </button>
                <output>{cards[r]}</output>
                <button
                  type="button"
                  aria-label={t("isle.sea.goldMore", { resource })}
                  disabled={busy || count >= need || cards[r] >= g.bank[r]}
                  onClick={() => setCards({ ...cards, [r]: cards[r] + 1 })}
                >
                  {t("isle.sea.goldPlus")}
                </button>
              </span>
            </label>
          );
        })}
      </div>
      <button
        className={"primary" + (guided ? " guide-emphasis" : "")}
        disabled={busy || count !== need || RESOURCES.some((r) => cards[r] > g.bank[r])}
        onClick={() => send({ type: "gold-choice", cards })}
      >
        {t("isle.sea.goldTake", { count: need })}
      </button>
      <p className="small-note">{t("isle.sea.goldNote")}</p>
    </div>
  );
}

// Each chapter's title and paragraphs are isle.sea.ch{n}.title and isle.sea.ch{n}.p{i}.
const chapters = [
  { icon: Compass, paragraphs: 3 },
  { icon: Sailboat, paragraphs: 3 },
  { icon: Sailboat, paragraphs: 4 },
  { icon: Skull, paragraphs: 3 },
  { icon: Gem, paragraphs: 3 },
  { icon: Map, paragraphs: 4 },
  { icon: CloudFog, paragraphs: 3 },
  { icon: Route, paragraphs: 3 },
  { icon: Anchor, paragraphs: 4 },
  { icon: Spool, paragraphs: 5 },
  { icon: Skull, paragraphs: 5 },
  { icon: Skull, paragraphs: 4 },
  { icon: Landmark, paragraphs: 5 },
  { icon: Globe, paragraphs: 4 },
  { icon: Compass, paragraphs: 3 },
];
export function SeaManual() {
  const t = useT(isleBook);
  const title = (i: number) => t(`isle.sea.ch${i}.title` as BookKey);
  const [section, setSection] = useState(0),
    c = chapters[section];
  const body = Array.from({ length: c.paragraphs }, (_, i) =>
    t(`isle.sea.ch${section}.p${i}` as BookKey),
  );
  return (
    <div className="sea-manual">
      <nav aria-label={t("isle.sea.manualNav")}>
        {chapters.map((_, i) => (
          <button
            key={i}
            aria-current={i === section ? "page" : undefined}
            onClick={() => setSection(i)}
          >
            {String(i + 1).padStart(2, "0")} {title(i)}
          </button>
        ))}
      </nav>
      <article>
        <c.icon size={30} />
        <h2>{title(section)}</h2>
        {body.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <footer>
          {t("isle.sea.source")}
          <a href="https://www.catan.com/seafarers" target="_blank" rel="noreferrer">
            {t("isle.sea.sourceLink")}
          </a>
          {t("isle.sea.sourceEnd")}
        </footer>
      </article>
    </div>
  );
}

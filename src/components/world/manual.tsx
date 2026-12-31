"use client";
import BalancedManual from "./balanced-manual";
import JailManual from "./jail-manual";
import { useState } from "react";
import { CARDS, SPACES, GROUPS, type Space } from "@/lib/world/data";
import { worldBook, type WorldBookKey } from "@/lib/world/book";
import { cardTextKeys, worldCards, type WorldCardKey } from "@/lib/world/card-text";
import { useLang, useT } from "@/lib/i18n/react";
// Paragraphs per chapter; the text is in src/lib/world/book.ts (world.book.classic.*).
const CHAPTERS = [2, 2, 2, 2, 2, 2, 2, 2, 2, 2];
const TABS = ["rules", "cards", "properties"] as const;
export default function WorldManual({
  classic = false,
  legacy = false,
}: {
  classic?: boolean;
  legacy?: boolean;
}) {
  return classic ? <ClassicManual /> : legacy ? <JailManual /> : <BalancedManual />;
}
function ClassicManual() {
  const { lang } = useLang(),
    t = useT(worldBook),
    tc = useT(worldCards);
  const [tab, setTab] = useState("rules"),
    [q, setQ] = useState("");
  const zh = lang === "zh",
    query = q.trim().toLowerCase();
  const chapters = CHAPTERS.map((n, i) => [
    t(`world.book.classic.c${i}.title` as WorldBookKey),
    ...Array.from({ length: n }, (_, j) => t(`world.book.classic.c${i}.p${j}` as WorldBookKey)),
  ]);
  const cards = CARDS.map((c) => {
    const keys = cardTextKeys(c.id, true);
    return { ...c, title: tc(keys.title as WorldCardKey), body: tc(keys.body as WorldCardKey) };
  });
  // In English a property shows its board name, with its color group or kind underneath.
  const names = (s: Space) =>
    zh
      ? [s.name, s.en]
      : [
          tc(`world.space.${s.id}` as WorldCardKey),
          s.group !== undefined
            ? tc(`world.group.${s.group}` as WorldCardKey)
            : t(s.kind === "rail" ? "world.book.prop.rail" : "world.book.prop.utility"),
        ];
  // Chinese matches exactly as before; English searches the English text shown, ignoring case.
  const chapterMatch = (c: string[]) =>
      zh ? c.join("").includes(q) : c.join(" ").toLowerCase().includes(query),
    cardMatch = (c: { title: string; body: string }) =>
      zh ? (c.title + c.body).includes(q) : `${c.title} ${c.body}`.toLowerCase().includes(query),
    propertyMatch = (s: Space) =>
      !!s.price &&
      (zh
        ? (s.name + s.en).toLowerCase().includes(q.toLowerCase())
        : names(s).join(" ").toLowerCase().includes(query));
  const tabLabel = {
    rules: t("world.book.tab.rules"),
    cards: t("world.book.classic.tab.cards"),
    properties: t("world.book.tab.properties"),
  };
  return (
    <div className="world-manual">
      <nav>
        {TABS.map((id) => (
          <button className={tab === id ? "active" : ""} key={id} onClick={() => setTab(id)}>
            {tabLabel[id]}
          </button>
        ))}
      </nav>
      <input
        aria-label={t("world.book.searchLabel")}
        placeholder={t("world.book.classic.search")}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {tab === "rules" ? (
        chapters.filter(chapterMatch).map(([title, ...paras], i) => (
          <section key={title}>
            <span>{t("world.book.chapter", { n: String(i + 1).padStart(2, "0") })}</span>
            <h3>{title}</h3>
            {paras.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </section>
        ))
      ) : tab === "cards" ? (
        <div className="world-card-catalog">
          {cards.filter(cardMatch).map((c) => (
            <article key={c.id} className={c.deck}>
              <small>{tc(c.deck === "chance" ? "world.space.7" : "world.space.2")}</small>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </article>
          ))}
        </div>
      ) : (
        <div className="world-property-catalog">
          {SPACES.filter(propertyMatch).map((s) => {
            const [name, sub] = names(s);
            return (
              <article
                key={s.id}
                style={{
                  borderLeftColor: s.group === undefined ? "#91b6ad" : GROUPS[s.group].color,
                }}
              >
                <h3>
                  {name}
                  <small>{sub}</small>
                </h3>
                <p>
                  {t("world.book.prop.price", { price: s.price!, mortgage: s.price! / 2 })}
                  {s.group !== undefined
                    ? t("world.book.prop.build", { cost: GROUPS[s.group].cost })
                    : ""}
                </p>
                <small>
                  {s.rent
                    ? t("world.book.prop.rent", { rents: s.rent.join(" / ") })
                    : s.kind === "rail"
                      ? t("world.book.prop.railRent")
                      : t("world.book.prop.utilityRent")}
                </small>
              </article>
            );
          })}
        </div>
      )}
      {!(tab === "rules"
        ? chapters.some(chapterMatch)
        : tab === "cards"
          ? cards.some(cardMatch)
          : SPACES.some(propertyMatch)) && (
        <div className="manual-search-empty" role="status">
          {t("world.book.empty")}
          <button className="text-button" onClick={() => setQ("")}>
            {t("world.book.clearSearch")}
          </button>
        </div>
      )}
      <footer>
        {t("world.book.classic.source")}{" "}
        <a
          href="https://instructions.hasbro.com/en-us/instruction/monopoly-board-game-classic-game-with-storage-tray-and-larger-tokens-family-games-8"
          target="_blank"
          rel="noreferrer"
        >
          {t("world.book.classic.sourceLink")}
        </a>{" "}
        {t("world.book.classic.sourceEnd")}
      </footer>
    </div>
  );
}

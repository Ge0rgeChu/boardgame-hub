"use client";
import { useState } from "react";
import { JAIL_CARDS, timingLabel, type JailCard } from "@/lib/world/jail-cards";
import { SPACES, GROUPS, type Space } from "@/lib/world/data";
import { worldBook, type WorldBookKey } from "@/lib/world/book";
import { cardTextKeys, worldCards, type WorldCardKey } from "@/lib/world/card-text";
import { useLang, useT } from "@/lib/i18n/react";
import { CardFace } from "./jail-table";
// Paragraphs per chapter; the text is in src/lib/world/book.ts (world.book.jail.*).
const CHAPTERS = [3, 3, 3, 4, 4, 4, 4, 5, 3, 4, 4, 4];
const TABS = ["rules", "items", "properties"] as const;
export default function JailManual() {
  const { lang } = useLang(),
    t = useT(worldBook),
    tc = useT(worldCards);
  const [tab, setTab] = useState("rules"),
    [q, setQ] = useState(""),
    [deck, setDeck] = useState("all");
  const zh = lang === "zh",
    query = q.trim().toLowerCase();
  const chapters = CHAPTERS.map((n, i) => [
    t(`world.book.jail.c${i}.title` as WorldBookKey),
    ...Array.from({ length: n }, (_, j) => t(`world.book.jail.c${i}.p${j}` as WorldBookKey)),
  ]);
  const timing = (c: JailCard) => tc(`world.timing.${c.timing}` as WorldCardKey);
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
  // Chinese matches exactly as before; English searches the English text shown.
  const chapterMatch = (c: string[]) =>
      c
        .join(zh ? "" : " ")
        .toLowerCase()
        .includes(query),
    cardMatch = (c: JailCard) => {
      if (deck !== "all" && c.deck !== deck) return false;
      if (zh)
        return (c.title + c.en + c.body + timingLabel[c.timing]).toLowerCase().includes(query);
      const keys = cardTextKeys(c.id);
      return [tc(keys.title as WorldCardKey), tc(keys.body as WorldCardKey), timing(c)]
        .join(" ")
        .toLowerCase()
        .includes(query);
    },
    propertyMatch = (s: Space) =>
      !!s.price &&
      names(s)
        .join(zh ? "" : " ")
        .toLowerCase()
        .includes(query);
  const tabLabel = {
    rules: t("world.book.tab.rules"),
    items: t("world.book.jail.tab.items"),
    properties: t("world.book.tab.properties"),
  };
  return (
    <div className="world-manual">
      <nav>
        {TABS.map((id) => (
          <button key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>
            {tabLabel[id]}
          </button>
        ))}
      </nav>
      <input
        aria-label={t("world.book.searchLabel")}
        placeholder={t("world.book.jail.search")}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <p className="jail-manual-intro">{t("world.book.jail.intro")}</p>
      {tab === "rules" ? (
        <>
          <div className="jail-rules-index">
            {chapters.map(([title], i) => (
              <a key={i} href={`#jail-rule-${i}`}>
                {i + 1}. {title}
              </a>
            ))}
          </div>
          {chapters.map(
            ([title, ...paras], i) =>
              chapterMatch([title, ...paras]) && (
                <section id={`jail-rule-${i}`} key={i}>
                  <span>{t("world.book.chapter", { n: String(i + 1).padStart(2, "0") })}</span>
                  <h3>{title}</h3>
                  {paras.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </section>
              ),
          )}
        </>
      ) : tab === "items" ? (
        <>
          <label className="world-field">
            {t("world.book.jail.deck")}
            <select
              aria-label={t("world.book.jail.deck")}
              value={deck}
              onChange={(e) => setDeck(e.target.value)}
            >
              <option value="all">{t("world.book.jail.deck.all")}</option>
              <option value="normal">{t("world.book.jail.deck.normal")}</option>
              <option value="super">{t("world.book.jail.deck.super")}</option>
            </select>
          </label>
          <div className="jail-manual-grid">
            {JAIL_CARDS.filter(cardMatch).map((c) => (
              <CardFace
                key={c.id}
                id={c.id}
                footer={t("world.book.jail.copies", { count: c.copies, timing: timing(c) })}
              />
            ))}
          </div>
        </>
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
                    ? t("world.book.prop.buildLevel", { cost: GROUPS[s.group].cost })
                    : ""}
                </p>
                <small>
                  {s.rent
                    ? t("world.book.prop.levels", { rents: s.rent.join(" / ") })
                    : s.kind === "rail"
                      ? t("world.book.prop.railRent")
                      : t("world.book.prop.utilityRent")}
                </small>
                {s.rent && (
                  <p>
                    {t("world.book.prop.setRentAll", {
                      rents: s.rent.map((n) => n * 2).join(" / "),
                    })}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
      {!(tab === "rules"
        ? chapters.some(chapterMatch)
        : tab === "items"
          ? JAIL_CARDS.some(cardMatch)
          : SPACES.some(propertyMatch)) && (
        <div className="manual-search-empty" role="status">
          {t("world.book.empty")}
          <button
            className="text-button"
            onClick={() => {
              setQ("");
              setDeck("all");
            }}
          >
            {t("world.book.clearFilters")}
          </button>
        </div>
      )}
      <footer>
        {t("world.book.jail.source")}{" "}
        <a
          href="https://instructions.hasbro.com/en-us/instruction/monopoly-go-to-jail"
          target="_blank"
          rel="noreferrer"
        >
          {t("world.book.jail.sourceLink1")}
        </a>
        {t("world.book.jail.sourceSep1")}
        <a
          href="https://www.hasbro.com/common/instruct/monins.pdf"
          target="_blank"
          rel="noreferrer"
        >
          {t("world.book.jail.sourceLink2")}
        </a>
        {t("world.book.jail.sourceSep2")}
        <a
          href="https://www.geekyhobbies.com/monopoly-go-to-jail-expansion-rules/"
          target="_blank"
          rel="noreferrer"
        >
          {t("world.book.jail.sourceLink3")}
        </a>
        {t("world.book.jail.sourceEnd")}
      </footer>
    </div>
  );
}

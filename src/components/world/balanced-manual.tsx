"use client";
import { useState } from "react";
import { BALANCED_EVENTS, BALANCED_ITEMS } from "@/lib/world/balanced-cards";
import { SPACES, GROUPS, type Space } from "@/lib/world/data";
import { worldBook, type WorldBookKey } from "@/lib/world/book";
import { cardTextKeys, worldCards, type WorldCardKey } from "@/lib/world/card-text";
import { useLang, useT } from "@/lib/i18n/react";
import { CardFace } from "./jail-table";
import { EventFace } from "./event-face";

// Paragraphs per chapter; the text is in src/lib/world/book.ts (world.book.balanced.*).
const CHAPTERS = [2, 2, 2, 3, 3, 3, 4, 3, 3, 3, 3];
const TABS = ["rules", "events", "items", "properties"] as const;
export default function BalancedManual() {
  const { lang } = useLang(),
    t = useT(worldBook),
    tc = useT(worldCards);
  const [tab, setTab] = useState("rules"),
    [query, setQuery] = useState(""),
    [deck, setDeck] = useState("all");
  const zh = lang === "zh";
  const q = query.trim().toLowerCase();
  const match = (s: string) => s.toLowerCase().includes(q);
  // Chinese matches exactly as before; English searches the English text shown.
  const cardText = (id: string, title: string, body: string) => {
    if (zh) return title + body;
    const keys = cardTextKeys(id);
    return `${tc(keys.title as WorldCardKey)} ${tc(keys.body as WorldCardKey)}`;
  };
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
  const all = CHAPTERS.map((n, i) => [
    t(`world.book.balanced.c${i}.title` as WorldBookKey),
    ...Array.from({ length: n }, (_, j) => t(`world.book.balanced.c${i}.p${j}` as WorldBookKey)),
  ]);
  const chapters = all.map((c, i) => ({ c, i })).filter(({ c }) => match(c.join(zh ? "" : " "))),
    events = BALANCED_EVENTS.filter(
      (c) => (deck === "all" || c.deck === deck) && match(cardText(c.id, c.title, c.body)),
    ),
    items = BALANCED_ITEMS.filter((c) => match(cardText(c.id, c.title, c.body))),
    properties = SPACES.filter((s) => s.price && match(names(s).join(zh ? "" : " ")));
  const empty = !(tab === "rules"
    ? chapters.length
    : tab === "events"
      ? events.length
      : tab === "items"
        ? items.length
        : properties.length);
  const tabLabel = {
    rules: t("world.book.tab.rules"),
    events: t("world.book.balanced.tab.events"),
    items: t("world.book.balanced.tab.items"),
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
        placeholder={t("world.book.balanced.search")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <p className="jail-manual-intro">{t("world.book.balanced.intro")}</p>
      {tab === "rules" ? (
        <>
          <div className="jail-rules-index">
            {all.map(([title], i) => (
              <a key={i} href={`#balanced-rule-${i}`}>
                {i + 1}. {title}
              </a>
            ))}
          </div>
          {chapters.map(({ c: [title, ...paras], i }) => (
            <section id={`balanced-rule-${i}`} key={i}>
              <h3>{title}</h3>
              {paras.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </section>
          ))}
        </>
      ) : tab === "events" ? (
        <>
          <label className="world-field">
            {t("world.book.balanced.deck")}
            <select
              aria-label={t("world.book.balanced.deck")}
              value={deck}
              onChange={(e) => setDeck(e.target.value)}
            >
              <option value="all">{t("world.book.balanced.deck.all")}</option>
              <option value="chance">{t("world.book.balanced.deck.chance")}</option>
              <option value="chest">{t("world.book.balanced.deck.chest")}</option>
            </select>
          </label>
          <div className="jail-manual-grid">
            {events.map((c) => (
              <EventFace key={c.id} card={c} />
            ))}
          </div>
        </>
      ) : tab === "items" ? (
        <>
          <p>{t("world.book.balanced.itemsIntro")}</p>
          <div className="jail-manual-grid">
            {items.map((c) => (
              <CardFace
                key={c.id}
                id={c.id}
                footer={t("world.book.balanced.copies", { count: c.copies })}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="world-property-catalog">
          {properties.map((s) => {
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
                    {t("world.book.prop.setRent", {
                      rents: s.rent.map((n, i) => (i === 0 ? n * 2 : n)).join(" / "),
                    })}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
      {empty && (
        <div className="manual-search-empty" role="status">
          {t("world.book.emptyShort")}
          <button
            className="text-button"
            onClick={() => {
              setQuery("");
              setDeck("all");
            }}
          >
            {t("world.book.clearFilters")}
          </button>
        </div>
      )}
      <footer>
        {t("world.book.balanced.source1")}{" "}
        <a
          href="https://www.hasbro.com/common/instruct/Monopoly_Vintage.pdf"
          target="_blank"
          rel="noreferrer"
        >
          {t("world.book.balanced.sourceLink1")}
        </a>
        {t("world.book.balanced.source2")}{" "}
        <a href="https://hasbro.gcs-web.com/node/32896" target="_blank" rel="noreferrer">
          {t("world.book.balanced.sourceLink2")}
        </a>
        {t("world.book.balanced.sourceEnd")}
      </footer>
    </div>
  );
}

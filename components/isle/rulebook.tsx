"use client";
import { useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Anchor,
  BookOpen,
  Castle,
  Compass,
  House,
  Route,
  Search,
  Shield,
  Star,
  Users,
} from "lucide-react";
import { RESOURCES } from "@/lib/isle/board";
import { DEVELOPMENT_ORDER, developmentCard } from "@/lib/isle/development-cards";
import { rich, useLang, useT } from "@/lib/i18n/react";
import { isle } from "@/lib/isle/messages";
import { isleBook, type BookKey } from "@/lib/isle/book";
import { ResourceIcon } from "./board";
import { Cost } from "./cost-display";
import DevelopmentCard from "./development-card";

// Chapter titles and search keywords are isle.book.ch{n}.title and isle.book.ch{n}.keywords.
const CHAPTERS = Array.from({ length: 11 }, (_, i) => ({
  title: `isle.book.ch${i}.title` as BookKey,
  keywords: `isle.book.ch${i}.keywords` as BookKey,
}));
function Example({ children }: { children: ReactNode }) {
  const t = useT(isleBook);
  return (
    <aside className="book-example">
      <b>{t("isle.book.example")}</b>
      <div>{children}</div>
    </aside>
  );
}
function Note({ children }: { children: ReactNode }) {
  return (
    <aside className="book-note">
      <Compass size={18} />
      <div>{children}</div>
    </aside>
  );
}
function Sub({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="book-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}
function Chapter({ page }: { page: number }) {
  const { lang } = useLang(),
    t = useT(isleBook),
    ti = useT(isle),
    r = (key: BookKey, params?: Record<string, string | number>) => rich(t(key, params));
  if (page === 10)
    return (
      <>
        <p>{t("isle.book.c10.intro")}</p>
        <Sub title={t("isle.book.c10.sizeTitle")}>
          <table className="expansion-rules-table">
            <thead>
              <tr>
                <th>{t("isle.book.c10.item")}</th>
                <th>{t("isle.book.c10.base")}</th>
                <th>{t("isle.book.c10.ext")}</th>
              </tr>
            </thead>
            <tbody>
              {(["hexes", "mix", "robber", "supply", "cards", "harbors", "goal"] as const).map(
                (row) => (
                  <tr key={row}>
                    {(["", "Base", "Ext"] as const).map((col, i) => (
                      <td key={i}>{t(`isle.book.c10.${row}${col}`)}</td>
                    ))}
                  </tr>
                ),
              )}
            </tbody>
          </table>
          <p>{t("isle.book.c10.deck")}</p>
        </Sub>
        <Sub title={t("isle.book.c10.orderTitle")}>
          <ol className="book-steps">
            <li>{r("isle.book.c10.order1")}</li>
            <li>{r("isle.book.c10.order2")}</li>
            <li>{r("isle.book.c10.order3")}</li>
          </ol>
          <Example>{t("isle.book.c10.orderExample")}</Example>
        </Sub>
        <Sub title={t("isle.book.c10.extraTitle")}>
          <ul>
            <li>{t("isle.book.c10.extra1")}</li>
            <li>{t("isle.book.c10.extra2")}</li>
            <li>{t("isle.book.c10.extra3")}</li>
            <li>{r("isle.book.c10.extra4")}</li>
            <li>{t("isle.book.c10.extra5")}</li>
          </ul>
          <p>{t("isle.book.c10.extraNote")}</p>
        </Sub>
        <Sub title={t("isle.book.c10.cardsTitle")}>
          <p>{t("isle.book.c10.cards1")}</p>
          <p>{t("isle.book.c10.cards2")}</p>
        </Sub>
        <Sub title={t("isle.book.c10.winTitle")}>
          <p>{t("isle.book.c10.win")}</p>
        </Sub>
        <Sub title={t("isle.book.c10.setupTitle")}>
          <p>{t("isle.book.c10.setup1")}</p>
          <p>{t("isle.book.c10.setup2")}</p>
          <p>{t("isle.book.c10.setup3")}</p>
        </Sub>
        <Note>{t("isle.book.c10.note")}</Note>
        <div className="book-sources">
          <a
            href="https://www.catan.com/sites/default/files/2025-03/CN3082%20CATAN%20%E2%80%93%205-6%20Rulebook%202025%20reduced.pdf"
            target="_blank"
            rel="noreferrer"
          >
            {t("isle.book.c10.link")}
          </a>
        </div>
      </>
    );

  if (page === 0)
    return (
      <>
        <div className="book-lead">
          <span className="book-cover-mark">
            <Compass size={44} />
          </span>
          <p>{t("isle.book.c0.lead")}</p>
        </div>
        <div className="book-facts">
          <span>
            <Users />
            {t("isle.book.c0.players")}
          </span>
          <span>
            <Star />
            {t("isle.book.c0.goal")}
          </span>
          <span>
            <BookOpen />
            {t("isle.book.c0.editions")}
          </span>
        </div>
        <Sub title={t("isle.book.c0.threeTitle")}>
          <ol className="book-steps">
            <li>{r("isle.book.c0.three1")}</li>
            <li>{r("isle.book.c0.three2")}</li>
            <li>{r("isle.book.c0.three3")}</li>
          </ol>
        </Sub>
        <Sub title={t("isle.book.c0.scoreTitle")}>
          <div className="scoring-grid">
            <span>
              <House />
              {r("isle.book.c0.scoreSettlement")}
            </span>
            <span>
              <Castle />
              {r("isle.book.c0.scoreCity")}
            </span>
            <span>
              <Route />
              {r("isle.book.c0.scoreRoad")}
            </span>
            <span>
              <Shield />
              {r("isle.book.c0.scoreArmy")}
            </span>
            <span>
              <Star />
              {r("isle.book.c0.scoreVp")}
            </span>
          </div>
        </Sub>
        <Note>{r("isle.book.c0.note")}</Note>
        <Sub title={t("isle.book.c0.boardTitle")}>
          <p>{t("isle.book.c0.board1")}</p>
          <p>{t("isle.book.c0.board2")}</p>
        </Sub>
      </>
    );
  if (page === 1)
    return (
      <>
        <p>{t("isle.book.c1.intro")}</p>
        <div className="book-resources">
          {RESOURCES.map((res) => (
            <div key={res}>
              <ResourceIcon type={res} size={27} />
              <strong>{ti(`isle.res.${res}`)}</strong>
              <span>{t(`isle.book.c1.terrain.${res}`)}</span>
              <small>{t("isle.book.c1.bank")}</small>
            </div>
          ))}
        </div>
        <p>{t("isle.book.c1.desert")}</p>
        <Sub title={t("isle.book.c1.placesTitle")}>
          <ul>
            <li>{r("isle.book.c1.place1")}</li>
            <li>{r("isle.book.c1.place2")}</li>
            <li>{r("isle.book.c1.place3")}</li>
          </ul>
        </Sub>
        <Sub title={t("isle.book.c1.oddsTitle")}>
          <p>{t("isle.book.c1.odds")}</p>
          <div className="probability-chart" aria-label={t("isle.book.c1.chart")}>
            {Array.from({ length: 11 }, (_, i) => i + 2).map((n) => (
              <div key={n} className={n === 7 ? "seven" : n === 6 || n === 8 ? "likely" : ""}>
                <span style={{ height: (6 - Math.abs(7 - n)) * 10 + 10 }} />
                <b>{n}</b>
                <small>{6 - Math.abs(7 - n)}/36</small>
              </div>
            ))}
          </div>
        </Sub>
        <Example>{t("isle.book.c1.example")}</Example>
      </>
    );
  if (page === 2)
    return (
      <>
        <p>{t("isle.book.c2.intro")}</p>
        <Sub title={t("isle.book.c2.setsTitle")}>
          <ol className="book-steps">
            <li>{r("isle.book.c2.set1")}</li>
            <li>{r("isle.book.c2.set2")}</li>
            <li>{r("isle.book.c2.set3")}</li>
          </ol>
        </Sub>
        <div className="setup-sequence">
          <span>{t("isle.book.c2.sequence")}</span>
          <b>A → B → C → D</b>
          <b>D → C → B → A</b>
        </div>
        <Sub title={t("isle.book.c2.distanceTitle")}>
          <p>{t("isle.book.c2.distance1")}</p>
          <p>{t("isle.book.c2.distance2")}</p>
        </Sub>
        <Example>{t("isle.book.c2.example")}</Example>
        <Note>{t("isle.book.c2.note")}</Note>
      </>
    );
  if (page === 3)
    return (
      <>
        <div className="turn-flow">
          <span>{t("isle.book.c3.flowCard")}</span>
          <ArrowRight />
          <span>{t("isle.book.c3.flowRoll")}</span>
          <ArrowRight />
          <span>{t("isle.book.c3.flowProduce")}</span>
          <ArrowRight />
          <span>{t("isle.book.c3.flowBuild")}</span>
          <ArrowRight />
          <span>{t("isle.book.c3.flowEnd")}</span>
        </div>
        <Sub title={t("isle.book.c3.rollTitle")}>
          <p>{t("isle.book.c3.roll1")}</p>
          <p>{t("isle.book.c3.roll2")}</p>
        </Sub>
        <Sub title={t("isle.book.c3.sevenTitle")}>
          <p>{t("isle.book.c3.seven")}</p>
        </Sub>
        <Sub title={t("isle.book.c3.buildTitle")}>
          <p>{t("isle.book.c3.build1")}</p>
          <p>{t("isle.book.c3.build2")}</p>
        </Sub>
        <Sub title={t("isle.book.c3.endTitle")}>
          <p>{t("isle.book.c3.end")}</p>
        </Sub>
        <Sub title={t("isle.book.c3.shortTitle")}>
          <p>{t("isle.book.c3.short")}</p>
        </Sub>
        <Example>{t("isle.book.c3.example")}</Example>
      </>
    );
  if (page === 4)
    return (
      <>
        <p>{t("isle.book.c4.intro")}</p>
        <div className="book-cost-table">
          {(["road", "settlement", "city", "development"] as const).map((kind) => (
            <div key={kind}>
              <strong>
                {t(`isle.book.c4.${kind}`)}
                <small>{t(`isle.book.c4.${kind}Note`)}</small>
              </strong>
              <Cost kind={kind} />
            </div>
          ))}
        </div>
        <Sub title={t("isle.book.c4.roadsTitle")}>
          <p>{t("isle.book.c4.roads")}</p>
        </Sub>
        <Sub title={t("isle.book.c4.settlementsTitle")}>
          <p>{t("isle.book.c4.settlements")}</p>
        </Sub>
        <Sub title={t("isle.book.c4.citiesTitle")}>
          <p>{t("isle.book.c4.cities")}</p>
        </Sub>
        <Sub title={t("isle.book.c4.blockedTitle")}>
          <ul>
            <li>{t("isle.book.c4.blocked1")}</li>
            <li>{t("isle.book.c4.blocked2")}</li>
            <li>{t("isle.book.c4.blocked3")}</li>
            <li>{t("isle.book.c4.blocked4")}</li>
          </ul>
        </Sub>
        <Example>{t("isle.book.c4.example")}</Example>
      </>
    );
  if (page === 5)
    return (
      <>
        <Sub title={t("isle.book.c5.friendsTitle")}>
          <p>{t("isle.book.c5.friends1")}</p>
          <p>{t("isle.book.c5.friends2")}</p>
          <ul>
            <li>{t("isle.book.c5.rule1")}</li>
            <li>{t("isle.book.c5.rule2")}</li>
            <li>{t("isle.book.c5.rule3")}</li>
            <li>{t("isle.book.c5.rule4")}</li>
          </ul>
        </Sub>
        <Sub title={t("isle.book.c5.bankTitle")}>
          <div className="harbor-rules">
            {(
              [
                ["4 : 1", "bank"],
                ["3 : 1", "generic"],
                ["2 : 1", "special"],
              ] as const
            ).map(([rate, kind]) => (
              <div key={kind}>
                <Anchor />
                <b>{rate}</b>
                <strong>{t(`isle.book.c5.${kind}`)}</strong>
                <p>{t(`isle.book.c5.${kind}Text`)}</p>
              </div>
            ))}
          </div>
          <p>{t("isle.book.c5.harbor")}</p>
        </Sub>
        <Example>{t("isle.book.c5.example")}</Example>
        <Note>{t("isle.book.c5.note")}</Note>
      </>
    );
  if (page === 6)
    return (
      <>
        <Sub title={t("isle.book.c6.sevenTitle")}>
          <ol className="book-steps">
            <li>{r("isle.book.c6.seven1")}</li>
            <li>{r("isle.book.c6.seven2")}</li>
            <li>{r("isle.book.c6.seven3")}</li>
            <li>{r("isle.book.c6.seven4")}</li>
          </ol>
        </Sub>
        <div className="discard-examples">
          {[7, 8, 9, 11].map((cards) => (
            <span key={cards}>
              {cards > 7
                ? r("isle.book.c6.discard", { cards, count: Math.floor(cards / 2) })
                : r("isle.book.c6.keep", { cards })}
            </span>
          ))}
        </div>
        <Sub title={t("isle.book.c6.blockedTitle")}>
          <p>{t("isle.book.c6.blocked")}</p>
        </Sub>
        <Sub title={t("isle.book.c6.nobodyTitle")}>
          <p>{t("isle.book.c6.nobody")}</p>
        </Sub>
        <Example>{t("isle.book.c6.example")}</Example>
        <Note>{r("isle.book.c6.note")}</Note>
      </>
    );
  if (page === 7)
    return (
      <>
        <div className="book-deck-heading">
          <BookOpen size={27} />
          <div>
            <strong>{t("isle.book.c7.deck")}</strong>
            <p>{t("isle.book.c7.deckCounts")}</p>
          </div>
        </div>
        <p>{t("isle.book.c7.extension")}</p>
        <Sub title={t("isle.book.c7.rulesTitle")}>
          <ol>
            <li>{t("isle.book.c7.rule1")}</li>
            <li>{t("isle.book.c7.rule2")}</li>
            <li>{t("isle.book.c7.rule3")}</li>
            <li>{t("isle.book.c7.rule4")}</li>
          </ol>
        </Sub>
        <div className="book-card-index">
          {DEVELOPMENT_ORDER.map((kind) => {
            const card = developmentCard(kind, lang);
            return (
              <section key={kind} className="book-card-entry">
                <DevelopmentCard
                  kind={kind}
                  compact
                  status={t("isle.book.c7.status", { count: card.count })}
                />
                <div>
                  <h3>{t("isle.book.c7.howTo", { name: card.name })}</h3>
                  <p className="book-timing">{card.timing}</p>
                  <ol>
                    {card.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                  <Example>{card.example}</Example>
                  <p className="card-fine-print">{card.note}</p>
                </div>
              </section>
            );
          })}
        </div>
        <Note>{t("isle.book.c7.note")}</Note>
      </>
    );
  if (page === 8)
    return (
      <>
        <Sub title={t("isle.book.c8.roadTitle")}>
          <p>{t("isle.book.c8.road1")}</p>
          <p>{t("isle.book.c8.road2")}</p>
          <p>{t("isle.book.c8.road3")}</p>
        </Sub>
        <Sub title={t("isle.book.c8.armyTitle")}>
          <p>{r("isle.book.c8.army")}</p>
        </Sub>
        <Sub title={t("isle.book.c8.winTitle")}>
          <p>{t("isle.book.c8.win1")}</p>
          <p>{t("isle.book.c8.win2")}</p>
        </Sub>
        <Example>{t("isle.book.c8.example")}</Example>
      </>
    );
  return (
    <>
      <Sub title={t("isle.book.c9.inviteTitle")}>
        <p>{t("isle.book.c9.invite")}</p>
      </Sub>
      <Sub title={t("isle.book.c9.againTitle")}>
        <p>{t("isle.book.c9.again")}</p>
      </Sub>
      <Sub title={t("isle.book.c9.offlineTitle")}>
        <p>{t("isle.book.c9.offline")}</p>
        <Note>{t("isle.book.c9.offlineNote")}</Note>
      </Sub>
      <Sub title={t("isle.book.c9.clockTitle")}>
        <p>{t("isle.book.c9.clock1")}</p>
        <p>{t("isle.book.c9.clock2")}</p>
        <p>{t("isle.book.c9.clock3")}</p>
      </Sub>
      <Sub title={t("isle.book.c9.fairTitle")}>
        <p>{t("isle.book.c9.fair1")}</p>
        <p>{t("isle.book.c9.fair2")}</p>
      </Sub>
      <Sub title={t("isle.book.c9.privacyTitle")}>
        <p>{t("isle.book.c9.privacy")}</p>
      </Sub>
      <Sub title={t("isle.book.c9.zoomTitle")}>
        <p>{t("isle.book.c9.zoom")}</p>
      </Sub>
      <Sub title={t("isle.book.c9.soundTitle")}>
        <p>{t("isle.book.c9.sound")}</p>
      </Sub>
      <Sub title={t("isle.book.c9.sourcesTitle")}>
        <p>{t("isle.book.c9.sources1")}</p>
        <p>{t("isle.book.c9.sources2")}</p>
        <div className="book-sources">
          <a
            href="https://www.catan.com/understand-catan/game-rules"
            target="_blank"
            rel="noreferrer"
          >
            {t("isle.book.c9.linkRules")}
          </a>
          <a
            href="https://www.catan.com/sites/default/files/2021-06/catan_base_rules_2020_200707.pdf"
            target="_blank"
            rel="noreferrer"
          >
            {t("isle.book.c9.linkBase")}
          </a>
          <a href="https://www.catan.com/faq/basegame" target="_blank" rel="noreferrer">
            {t("isle.book.c9.linkFaq")}
          </a>
        </div>
      </Sub>
    </>
  );
}

export default function Rules() {
  const [page, setPage] = useState(0),
    [query, setQuery] = useState("");
  const { lang } = useLang(),
    t = useT(isleBook);
  const content = useRef<HTMLDivElement>(null);
  function navigate(n: number) {
    setPage(n);
    content.current?.scrollTo({ top: 0, behavior: "instant" });
  }
  // Chinese matches the title and keywords run together, as before; English ignores case.
  const q = lang === "zh" ? query.trim() : query.trim().toLowerCase();
  const matches = (c: (typeof CHAPTERS)[number]) =>
    (lang === "zh"
      ? t(c.title) + t(c.keywords)
      : `${t(c.title)} ${t(c.keywords)}`.toLowerCase()
    ).includes(q);
  return (
    <div className="rulebook">
      <nav className="book-nav" aria-label={t("isle.book.nav")}>
        <div className="book-nav-title">
          <BookOpen size={19} />
          {t("isle.book.contents")}
          <small>{t("isle.book.subtitle")}</small>
        </div>
        <label className="book-search">
          <Search size={14} />
          <input
            aria-label={t("isle.book.searchLabel")}
            placeholder={t("isle.book.searchPlaceholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="book-chapters">
          {CHAPTERS.map(
            (c, i) =>
              matches(c) && (
                <button
                  key={c.title}
                  aria-current={page === i ? "page" : undefined}
                  onClick={() => navigate(i)}
                >
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {t(c.title)}
                </button>
              ),
          )}
          {!CHAPTERS.some(matches) && <p>{t("isle.book.noMatch")}</p>}
        </div>
      </nav>
      <div className="book-reading">
        <div
          className="rulebook-page"
          ref={content}
          tabIndex={0}
          aria-label={t("isle.book.pageLabel", { title: t(CHAPTERS[page].title) })}
        >
          <header className="book-chapter-title">
            <span>{t("isle.book.kicker", { n: String(page + 1).padStart(2, "0") })}</span>
            <h2>{t(CHAPTERS[page].title)}</h2>
            <div />
          </header>
          <Chapter page={page} />
        </div>
        <footer className="book-pagination">
          <button disabled={page === 0} onClick={() => navigate(page - 1)}>
            <ArrowLeft size={15} />
            {t("isle.book.prev")}
          </button>
          <span aria-live="polite">
            {page + 1} / {CHAPTERS.length}
          </span>
          <button disabled={page === CHAPTERS.length - 1} onClick={() => navigate(page + 1)}>
            {t("isle.book.next")}
            <ArrowRight size={15} />
          </button>
        </footer>
      </div>
    </div>
  );
}

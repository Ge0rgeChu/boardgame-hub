"use client";
import { useReducer, useState } from "react";
import { ENABLED_GENERALS, GENERAL_SKILLS, type GeneralId } from "@/lib/sanguosha/skills";
import { ArrowLeft, BookOpen, RotateCcw, Search, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  CARDS,
  GENERALS,
  ROLES,
  EDITION,
  cardById,
  type CardDefinition,
  type General,
} from "@/lib/sanguosha/catalog";
import { createPreview, previewReducer, expectedCard, canConfirm } from "@/lib/sanguosha/preview";
import { useLang, useT } from "@/lib/i18n/react";
import { sgsUi, type SgsUiKey } from "@/lib/sanguosha/ui";
import { sgsNames, factionKey, kindKey, type SgsNameKey } from "@/lib/sanguosha/names";

/** Names and labels for the catalog in the current language. */
function useNames() {
  const tn = useT(sgsNames);
  return {
    general: (g: General) => tn(`sgs.general.${g.id}` as SgsNameKey),
    card: (c: CardDefinition) => tn(`sgs.card.${c.id}` as SgsNameKey),
    cardText: (c: CardDefinition) => tn(`sgs.cardText.${c.id}` as SgsNameKey),
    skills: (g: General) =>
      g.skills.map((_, i) => tn(`sgs.skill.${GENERAL_SKILLS[g.id as GeneralId][i]}` as SgsNameKey)),
    faction: (f: string) => tn(factionKey(f)),
    kind: (k: string) => tn(kindKey(k)),
    role: (id: string) => tn(`sgs.role.${id}` as SgsNameKey),
    goal: (id: string) => tn(`sgs.roleGoal.${id}` as SgsNameKey),
    edition: tn("sgs.edition"),
  };
}
// The walkthrough log is stored as Chinese text; show each known line in the current language.
const LOG_KEYS: Record<string, SgsUiKey> = Object.fromEntries(
  (["start", "attack", "respond", "heal"] as const).map((k) => [
    sgsUi.zh[`sgs.ui.preview.log.${k}`],
    `sgs.ui.preview.log.${k}` as SgsUiKey,
  ]),
);

function CardArt({ card }: { card: CardDefinition }) {
  const t = useT(sgsUi),
    n = useNames();
  return (
    <svg
      className="sgs-card-art"
      viewBox={`${card.column * 136} ${card.row * 191} 136 190`}
      role="img"
      aria-label={t("sgs.ui.preview.cardArt", { name: n.card(card) })}
    >
      <image href="/sanguosha/cards.webp" width="2046" height="2015" />
    </svg>
  );
}
function Health({ hp, max }: { hp: number; max: number }) {
  const t = useT(sgsUi);
  return (
    <span className="sgs-health" aria-label={t("sgs.ui.health", { hp, max })}>
      <span aria-hidden="true">
        {Array.from({ length: max }, (_, i) => (
          <i key={i} className={i < hp ? "" : "empty"} />
        ))}
      </span>
      <small>
        {hp} / {max}
      </small>
    </span>
  );
}
export default function Preview() {
  const [state, dispatch] = useReducer(previewReducer, undefined, createPreview);
  const [tab, setTab] = useState("table");
  const [query, setQuery] = useState("");
  const [faction, setFaction] = useState("全部");
  const [kind, setKind] = useState("全部");
  const [detail, setDetail] = useState<General | CardDefinition | null>(null);
  const current = expectedCard(state);
  const { lang } = useLang(),
    t = useT(sgsUi),
    n = useNames();
  // Search matches the Chinese text and, in English, the English names too.
  const q = query.trim(),
    found = (...texts: string[]) =>
      texts.some((x) =>
        (lang === "zh" ? x : x.toLowerCase()).includes(lang === "zh" ? q : q.toLowerCase()),
      );
  const generalList = GENERALS.filter(
    (g) =>
      (faction === "全部" || g.faction === faction) &&
      found(g.name + g.skills.join(""), ...(lang === "zh" ? [] : [n.general(g), ...n.skills(g)])),
  );
  const cardList = CARDS.filter(
    (c) =>
      (kind === "全部" || c.kind === kind) &&
      found(c.name + c.summary, ...(lang === "zh" ? [] : [n.card(c), n.cardText(c)])),
  );
  const cardName = (id: string) => n.card(cardById(id));
  const seatLabel = (i: number) =>
    i === 3 ? t("sgs.ui.preview.neighbor") : t("sgs.ui.preview.demoSeat", { n: i + 1 });
  return (
    <main className="sgs-shell">
      <header className="sgs-top">
        <a href="/">
          <ArrowLeft size={16} />
          {t("sgs.ui.preview.hall")}
        </a>
        <span>{t("sgs.ui.preview.tagline")}</span>
        <b>{t("sgs.ui.preview.devPreview")}</b>
      </header>
      <section className="sgs-heading">
        <div>
          <p className="sgs-eyebrow">{lang === "zh" ? EDITION : n.edition}</p>
          <h1>
            {t("sgs.ui.title")}
            <span>{t("sgs.ui.preview.slogan")}</span>
          </h1>
        </div>
        <p>
          {t("sgs.ui.preview.subtitle")}
          <br />
          <small>
            <a href="/sanguosha">
              {t("sgs.ui.preview.onlineLink", { count: ENABLED_GENERALS.length })}
            </a>{" "}
            · {t("sgs.ui.preview.standalone")}
          </small>
        </p>
      </section>
      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(v);
          setQuery("");
        }}
        className="sgs-tabs"
      >
        <TabsList className="sgs-tab-list">
          <TabsTrigger value="table">{t("sgs.ui.preview.tab.table")}</TabsTrigger>
          <TabsTrigger value="generals">{t("sgs.ui.preview.tab.generals")}</TabsTrigger>
          <TabsTrigger value="cards">{t("sgs.ui.preview.tab.cards")}</TabsTrigger>
          <TabsTrigger value="roles">{t("sgs.ui.preview.tab.roles")}</TabsTrigger>
        </TabsList>
        <TabsContent value="table">
          <div className="sgs-table-heading">
            <p>
              <b>{t("sgs.ui.preview.tableTitle")}</b>
              <span>{t("sgs.ui.preview.tableNote")}</span>
            </p>
            <button className="sgs-text-button" onClick={() => dispatch({ type: "reset" })}>
              <RotateCcw size={16} />
              {t("sgs.ui.preview.reset")}
            </button>
          </div>
          <section className="sgs-table" aria-label={t("sgs.ui.preview.tableAria")}>
            <div className="sgs-opponents">
              {[15, 7, 24, 1].map((index, i) => {
                const g = GENERALS[index];
                return (
                  <button
                    key={g.id}
                    className={`sgs-seat ${state.target === "neighbor" && i === 3 ? "selected" : ""}`}
                    aria-label={
                      lang === "zh"
                        ? `${i === 3 ? "右邻" : "演示席 " + (i + 1)} ${g.name}${i === 3 ? "，选择出牌目标" : "，查看武将"}`
                        : t(i === 3 ? "sgs.ui.preview.seatTarget" : "sgs.ui.preview.seatView", {
                            seat: seatLabel(i),
                            name: n.general(g),
                          })
                    }
                    aria-pressed={i === 3 ? state.target === "neighbor" : undefined}
                    onClick={() =>
                      i === 3 && state.phase === "attack" && state.selected
                        ? dispatch({ type: "target", target: "neighbor" })
                        : setDetail(g)
                    }
                  >
                    <img src={g.image} alt={n.general(g)} width={574} height={761} />
                    <div>
                      <small>{i === 3 ? t("sgs.ui.preview.neighborDistance") : seatLabel(i)}</small>
                      <strong>{n.general(g)}</strong>
                      <Health hp={g.hp} max={g.hp} />
                      <span className="sgs-hidden">{t("sgs.ui.roleHidden")}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="sgs-table-center">
              <span className="sgs-seal" aria-hidden="true">
                {t("sgs.ui.preview.sealTop")}
                <br />
                {t("sgs.ui.preview.sealBottom")}
              </span>
              <div>
                <p className="sgs-eyebrow">
                  {state.phase === "respond"
                    ? t("sgs.ui.preview.phase.respond")
                    : state.phase === "complete"
                      ? t("sgs.ui.preview.phase.complete")
                      : t("sgs.ui.preview.phase.play")}
                </p>
                <h2>{t(`sgs.ui.preview.headline.${state.phase}`)}</h2>
                <p role="status" aria-live="polite">
                  {t(`sgs.ui.preview.prompt.${state.phase}`)}
                </p>
              </div>
              <div className="sgs-discard">
                <small>{t("sgs.ui.preview.usedCards", { count: state.discarded.length })}</small>
                {state.discarded.length > 0 ? (
                  <CardArt card={cardById(state.discarded.at(-1)!)} />
                ) : (
                  <span>
                    {t("sgs.ui.preview.usedPlaceholder1")}
                    <br />
                    {t("sgs.ui.preview.usedPlaceholder2")}
                  </span>
                )}
              </div>
            </div>
            <div className="sgs-player">
              <div className="sgs-player-info">
                <span className="sgs-player-stamp">{t("sgs.ui.preview.you")}</span>
                <div>
                  <strong>{t("sgs.ui.preview.practiceSeat")}</strong>
                  <small>{t("sgs.ui.preview.noAbilities")}</small>
                  <Health hp={state.hp} max={4} />
                </div>
              </div>
              <div className="sgs-hand" aria-label={t("sgs.ui.preview.handAria")}>
                {state.hand.map((id) => (
                  <button
                    key={id}
                    className={`sgs-hand-card ${state.selected === id ? "selected" : ""}`}
                    aria-pressed={state.selected === id}
                    disabled={id !== current}
                    onClick={() => dispatch({ type: "card", card: id })}
                    aria-label={t("sgs.ui.preview.selectCard", { name: cardName(id) })}
                  >
                    <CardArt card={cardById(id)} />
                    <span>
                      {cardName(id)}
                      {state.selected === id ? t("sgs.ui.preview.selected") : ""}
                    </span>
                  </button>
                ))}
                {state.phase === "complete" && (
                  <p>
                    {t("sgs.ui.preview.allUsed")}
                    <br />
                    <button className="sgs-text-button" onClick={() => setTab("cards")}>
                      {t("sgs.ui.preview.openGallery")}
                    </button>
                  </p>
                )}
              </div>
            </div>
          </section>
          <div className="sgs-action-bar">
            <p>
              {state.selected
                ? t("sgs.ui.preview.selectedCard", { name: cardName(state.selected) }) +
                  (state.target ? t("sgs.ui.preview.targetNeighbor") : "")
                : state.phase === "complete"
                  ? t("sgs.ui.preview.done")
                  : t("sgs.ui.preview.start")}
              <small>
                {state.phase === "attack"
                  ? t("sgs.ui.preview.tipAttack")
                  : t("sgs.ui.preview.tipFollow")}
              </small>
            </p>
            <div>
              <button
                className="sgs-secondary"
                disabled={!state.selected}
                onClick={() => dispatch({ type: "cancel" })}
              >
                <X size={16} />
                {t("sgs.ui.cancel")}
              </button>
              <button
                className="sgs-primary"
                disabled={!canConfirm(state)}
                onClick={() => dispatch({ type: "confirm" })}
              >
                {state.phase === "respond"
                  ? t("sgs.ui.preview.confirmRespond")
                  : t("sgs.ui.preview.confirmPlay")}
              </button>
            </div>
          </div>
          <details className="sgs-log">
            <summary>{t("sgs.ui.preview.logSummary", { count: state.log.length })}</summary>
            <ol>
              {state.log.map((line, i) => (
                <li key={i}>{LOG_KEYS[line] ? t(LOG_KEYS[line]) : line}</li>
              ))}
            </ol>
          </details>
        </TabsContent>
        <TabsContent value="generals">
          <div className="sgs-catalog-heading">
            <div>
              <h2>{t("sgs.ui.preview.generalsTitle")}</h2>
              <p>{t("sgs.ui.preview.generalsNote")}</p>
            </div>
            <label className="sgs-search">
              <Search size={18} />
              <input
                aria-label={t("sgs.ui.preview.searchGenerals")}
                placeholder={t("sgs.ui.preview.searchGeneralsShort")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <div className="sgs-filters" aria-label={t("sgs.ui.preview.filterFaction")}>
            {["全部", "蜀", "魏", "吴", "群"].map((f) => (
              <button key={f} aria-pressed={faction === f} onClick={() => setFaction(f)}>
                {f === "全部" ? t("sgs.ui.preview.all") : n.faction(f)}
              </button>
            ))}
            <small>{t("sgs.ui.preview.generalCount", { count: generalList.length })}</small>
          </div>
          <div className="sgs-generals">
            {generalList.map((g) => (
              <button className="sgs-general" key={g.id} onClick={() => setDetail(g)}>
                <div>
                  <img src={g.image} alt={n.general(g)} width={574} height={761} loading="lazy" />
                  <span>{n.faction(g.faction)}</span>
                </div>
                <h3>{n.general(g)}</h3>
                <p>{n.skills(g).join(" · ")}</p>
                <Health hp={g.hp} max={g.hp} />
              </button>
            ))}
          </div>
          {!generalList.length && <p className="sgs-empty">{t("sgs.ui.preview.noGenerals")}</p>}
        </TabsContent>
        <TabsContent value="cards">
          <div className="sgs-catalog-heading">
            <div>
              <h2>{t("sgs.ui.preview.cardsTitle")}</h2>
              <p>{t("sgs.ui.preview.cardsNote")}</p>
            </div>
            <label className="sgs-search">
              <Search size={18} />
              <input
                aria-label={t("sgs.ui.preview.searchCards")}
                placeholder={t("sgs.ui.preview.searchCardsShort")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <div className="sgs-filters" aria-label={t("sgs.ui.preview.filterKind")}>
            {["全部", "基本牌", "锦囊牌", "装备牌"].map((k) => (
              <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>
                {k === "全部" ? t("sgs.ui.preview.all") : n.kind(k)}
              </button>
            ))}
            <small>{t("sgs.ui.preview.cardCount", { count: cardList.length })}</small>
          </div>
          <div className="sgs-cards">
            {cardList.map((c) => (
              <button className="sgs-catalog-card" key={c.id} onClick={() => setDetail(c)}>
                <CardArt card={c} />
                <h3>{n.card(c)}</h3>
                <small>
                  {n.kind(c.kind)}
                  {c.ex ? " · EX" : ""}
                </small>
              </button>
            ))}
          </div>
          {!cardList.length && <p className="sgs-empty">{t("sgs.ui.preview.noCards")}</p>}
        </TabsContent>
        <TabsContent value="roles">
          <div className="sgs-catalog-heading">
            <div>
              <h2>{t("sgs.ui.preview.rolesTitle")}</h2>
              <p>{t("sgs.ui.preview.rolesNote")}</p>
            </div>
          </div>
          <div className="sgs-roles">
            {ROLES.map((role) => (
              <article key={role.id}>
                <svg
                  viewBox={`${role.x} 0 133 195`}
                  role="img"
                  aria-label={t("sgs.ui.preview.roleArt", { name: n.role(role.id) })}
                >
                  <image href="/sanguosha/roles.webp" width="891" height="329" />
                </svg>
                <h3>{n.role(role.id)}</h3>
                <p>{n.goal(role.id)}</p>
              </article>
            ))}
          </div>
          <p className="sgs-note">{t("sgs.ui.preview.rolesFive")}</p>
        </TabsContent>
      </Tabs>
      <footer className="sgs-footer">
        <BookOpen size={16} />
        <span>{t("sgs.ui.preview.footer")}</span>
      </footer>
      <Dialog
        open={Boolean(detail)}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <DialogContent className="sgs-detail">
          <DialogHeader>
            <DialogTitle>
              {detail && ("faction" in detail ? n.general(detail) : n.card(detail))}
            </DialogTitle>
            <DialogDescription>
              {detail &&
                ("faction" in detail
                  ? t("sgs.ui.preview.factionGeneral", { faction: n.faction(detail.faction) })
                  : `${n.kind(detail.kind)}${detail.ex ? " · EX" : ""}`)}
            </DialogDescription>
          </DialogHeader>
          {detail &&
            ("faction" in detail ? (
              <div className="sgs-general-detail">
                <img src={detail.image} alt={n.general(detail)} width={574} height={761} />
                <div>
                  <Health hp={detail.hp} max={detail.hp} />
                  <h3>{t("sgs.ui.preview.classicAbilities")}</h3>
                  <p>{n.skills(detail).join(" · ")}</p>
                  <small>{t("sgs.ui.preview.generalNote")}</small>
                </div>
              </div>
            ) : (
              <div className="sgs-card-detail">
                <CardArt card={detail} />
                <div>
                  <p>{n.cardText(detail)}</p>
                  <small>{t("sgs.ui.preview.cardNote")}</small>
                </div>
              </div>
            ))}
        </DialogContent>
      </Dialog>
    </main>
  );
}
